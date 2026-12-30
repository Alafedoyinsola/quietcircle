// One person, one wallet, a whole circle: the practice members play everyone else.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { network } from 'hardhat';

const USD = 1_000_000n;
const NO_CHECK = 2 ** 32 - 1;
const DAY = 86_400;

void describe('PracticeMembers', async function () {
  const connection = await network.create();
  const { fhevm, viem } = connection;
  const [judge, stranger] = await viem.getWalletClients();
  const testClient = await viem.getTestClient();
  const publicClient = await viem.getPublicClient();

  async function deploy() {
    const token = await viem.deployContract('DemoUSD');
    const circle = await viem.deployContract('QuietCircle', [token.address]);
    const practice = await viem.deployContract('PracticeMembers', [circle.address]);
    await token.write.faucet([1_000n * USD], { account: judge.account });
    await token.write.setOperator([circle.address, 2 ** 47], { account: judge.account });
    return { token, circle, practice };
  }
  type Deployed = Awaited<ReturnType<typeof deploy>>;

  async function balanceOf(d: Deployed) {
    return fhevm.helpers.decryptUint64({
      euint64: await d.token.read.confidentialBalanceOf([judge.account.address]),
      contractAddress: d.token.address,
      userAddress: judge.account.address,
    });
  }
  async function createCircle(d: Deployed, amount: bigint, maxMisses = NO_CHECK, deposit = 0) {
    const enc = await fhevm.helpers.encryptUint64({
      value: amount,
      contractAddress: d.circle.address,
      userAddress: judge.account.address,
    });
    await d.circle.write.createCircle(['solo', enc.externalEuint64, enc.inputProof, DAY, maxMisses, deposit], {
      account: judge.account,
    });
    return await d.circle.read.circleCount();
  }

  for (const count of [1, 2, 3]) {
    void it(`one wallet plays a whole circle with ${String(count)} practice member(s)`, async function () {
      const d = await deploy();
      const id = await createCircle(d, 100n * USD);
      await d.practice.write.addTo([id, count], { account: judge.account });
      await d.circle.write.start([id], { account: judge.account });
      const size = count + 1;

      for (let round = 0; round < size; round++) {
        await d.circle.write.contribute([id], { account: judge.account });
        const hash = await d.practice.write.payRound([id], { account: judge.account });
        const receipt = await publicClient.getTransactionReceipt({ hash });
        assert.ok(receipt.gasUsed < 6_000_000n, `payRound used ${String(receipt.gasUsed)} gas`);
        assert.equal((await d.circle.read.getCircle([id]))[6], size); // everyone paid: no waiting
        await d.circle.write.closeRound([id], { account: judge.account });
        // the judge is the organizer, so only the last round pays them
        const paidSoFar = BigInt(round + 1) * 100n * USD;
        const pot = round === size - 1 ? BigInt(size) * 100n * USD : 0n;
        assert.equal(await balanceOf(d), 1_000n * USD - paidSoFar + pot);
      }

      assert.equal((await d.circle.read.getCircle([id]))[7], true); // finished
      const onTime = await fhevm.helpers.decryptUint32({
        euint32: await d.circle.read.onTimeCount([judge.account.address]),
        contractAddress: d.circle.address,
        userAddress: judge.account.address,
      });
      assert.equal(onTime, size); // a real Credit Passport record
    });
  }

  void it('practice members lock a deposit when the circle asks for one', async function () {
    const d = await deploy();
    const id = await createCircle(d, 100n * USD, NO_CHECK, 2);
    await d.practice.write.addTo([id, 3], { account: judge.account });
    await d.circle.write.start([id], { account: judge.account });
    for (let round = 0; round < 4; round++) {
      await d.circle.write.contribute([id], { account: judge.account });
      const hash = await d.practice.write.payRound([id]);
      const { gasUsed } = await publicClient.getTransactionReceipt({ hash });
      assert.ok(gasUsed < 9_000_000n, `payRound used ${String(gasUsed)} gas`);
      await d.circle.write.closeRound([id]);
    }
    assert.equal(await balanceOf(d), 800n * USD);
    await d.circle.write.withdrawDeposit([id], { account: judge.account });
    assert.equal(await balanceOf(d), 1_000n * USD);
  });

  void it('only the organizer can add practice members, and only 1 to 3', async function () {
    const d = await deploy();
    const id = await createCircle(d, 100n * USD);
    await assert.rejects(d.practice.write.addTo([id, 2], { account: stranger.account }), /NotOrganizer/);
    await assert.rejects(d.practice.write.addTo([id, 0], { account: judge.account }), /InvalidCount/);
    await assert.rejects(d.practice.write.addTo([id, 4], { account: judge.account }), /InvalidCount/);
  });

  void it('practice members cannot be added to a circle that checks the Passport', async function () {
    const d = await deploy();
    const id = await createCircle(d, 100n * USD, 0);
    await assert.rejects(d.practice.write.addTo([id, 1], { account: judge.account }), /PassportRequired/);
  });

  void it('practice members pay once per round, and not after the deadline', async function () {
    const d = await deploy();
    const id = await createCircle(d, 100n * USD);
    await d.practice.write.addTo([id, 2], { account: judge.account });
    await d.circle.write.start([id], { account: judge.account });
    await d.practice.write.payRound([id]);
    await assert.rejects(d.practice.write.payRound([id]), /NothingToPay/);

    await testClient.increaseTime({ seconds: DAY });
    await testClient.mine({ blocks: 1 });
    await d.circle.write.closeRound([id]);
    await testClient.increaseTime({ seconds: DAY });
    await testClient.mine({ blocks: 1 });
    await assert.rejects(d.practice.write.payRound([id]), /RoundOver/);
  });

  void it('a practice member can only be driven by the hub', async function () {
    const d = await deploy();
    const id = await createCircle(d, 100n * USD);
    const [first] = await d.practice.read.members();
    const member = await viem.getContractAt('PracticeMember', first);
    await assert.rejects(member.write.join([id], { account: judge.account }), /NotHub/);
    await assert.rejects(member.write.pay([id], { account: judge.account }), /NotHub/);
  });

  void it('the same practice members can be in two circles at once', async function () {
    const d = await deploy();
    const a = await createCircle(d, 100n * USD);
    const b = await createCircle(d, 200n * USD);
    for (const id of [a, b]) {
      await d.practice.write.addTo([id, 1], { account: judge.account });
      await d.circle.write.start([id], { account: judge.account });
    }
    await d.practice.write.payRound([a]);
    assert.equal((await d.circle.read.getCircle([a]))[6], 1);
    assert.equal((await d.circle.read.getCircle([b]))[6], 0); // paying in one leaves the other alone
    await d.practice.write.payRound([b]);
    assert.equal((await d.circle.read.getCircle([b]))[6], 1);
  });
});
