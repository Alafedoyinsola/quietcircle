// Regression tests for the issues found in the December 2026 security review.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { network } from 'hardhat';

const USD = 1_000_000n;
const NO_CHECK = 2 ** 32 - 1;
const DAY = 86_400;

void describe('Security review fixes', async function () {
  const connection = await network.create();
  const { fhevm, viem } = connection;
  const [alice, bob, carol, mallory, sybil] = await viem.getWalletClients();
  const testClient = await viem.getTestClient();

  async function deploy() {
    const token = await viem.deployContract('DemoUSD');
    const circle = await viem.deployContract('QuietCircle', [token.address]);
    return { token, circle };
  }
  type Deployed = Awaited<ReturnType<typeof deploy>>;
  type Wallet = typeof alice;

  async function fund(d: Deployed, who: Wallet, amount: bigint) {
    await d.token.write.faucet([amount], { account: who.account });
    await d.token.write.setOperator([d.circle.address, 2 ** 47], { account: who.account });
  }
  async function balanceOf(d: Deployed, who: Wallet) {
    return fhevm.helpers.decryptUint64({
      euint64: await d.token.read.confidentialBalanceOf([who.account.address]),
      contractAddress: d.token.address,
      userAddress: who.account.address,
    });
  }
  async function createCircle(d: Deployed, organizer: Wallet, amount: bigint, maxMisses: number, duration = DAY) {
    const enc = await fhevm.helpers.encryptUint64({
      value: amount,
      contractAddress: d.circle.address,
      userAddress: organizer.account.address,
    });
    await d.circle.write.createCircle(['probe', enc.externalEuint64, enc.inputProof, duration, maxMisses, 0], {
      account: organizer.account,
    });
    return await d.circle.read.circleCount();
  }
  async function joinBit(d: Deployed, id: bigint, organizer: Wallet, applicant: Wallet) {
    return fhevm.helpers.decryptBool({
      ebool: await d.circle.read.joinCheck([id, applicant.account.address]),
      contractAddress: d.circle.address,
      userAddress: organizer.account.address,
    });
  }
  const toDeadline = async (d: Deployed, id: bigint) => {
    const deadline = await d.circle.read.roundDeadline([id]);
    const now = (await (await viem.getPublicClient()).getBlock()).timestamp;
    if (deadline > now) await later(Number(deadline - now));
  };
  const later = async (seconds: number) => {
    await testClient.increaseTime({ seconds });
    await testClient.mine({ blocks: 1 });
  };

  void it('a brand-new wallet with no history fails a Passport check', async function () {
    const d = await deploy();
    await fund(d, alice, 1_000n * USD);
    const id = await createCircle(d, alice, 100n * USD, 0);
    await d.circle.write.requestToJoin([id], { account: sybil.account });
    assert.equal(await joinBit(d, id, alice, sybil), false);
    await d.circle.write.sharePassport([alice.account.address, 5], { account: sybil.account });
    const shared = await fhevm.helpers.decryptBool({
      ebool: await d.circle.read.passportProof([sybil.account.address, alice.account.address]),
      contractAddress: d.circle.address,
      userAddress: alice.account.address,
    });
    assert.equal(shared, false);
  });

  void it('a 0 dUSD circle between two own wallets builds no Passport record', async function () {
    const d = await deploy();
    await fund(d, mallory, 0n);
    await fund(d, sybil, 0n);
    const id = await createCircle(d, mallory, 0n, NO_CHECK, 3600);
    await d.circle.write.join([id], { account: sybil.account });
    await d.circle.write.start([id], { account: mallory.account });
    for (let r = 0; r < 2; r++) {
      await d.circle.write.contribute([id], { account: mallory.account });
      await d.circle.write.contribute([id], { account: sybil.account });
      await d.circle.write.closeRound([id]);
    }
    const onTime = await fhevm.helpers.decryptUint32({
      euint32: await d.circle.read.onTimeCount([mallory.account.address]),
      contractAddress: d.circle.address,
      userAddress: mallory.account.address,
    });
    assert.equal(onTime, 0);
  });

  void it('the organizer is paid last, and a member who skipped a round forfeits their pot', async function () {
    const d = await deploy();
    for (const w of [mallory, bob, carol]) await fund(d, w, 1_000n * USD);
    const id = await createCircle(d, mallory, 100n * USD, NO_CHECK);
    await d.circle.write.join([id], { account: bob.account });
    await d.circle.write.join([id], { account: carol.account });
    await d.circle.write.start([id], { account: mallory.account });

    const recipients = [];
    for (let r = 0; r < 3; r++) {
      for (const w of [bob, carol]) await d.circle.write.contribute([id], { account: w.account });
      if (r === 0) await d.circle.write.contribute([id], { account: mallory.account }); // pays once, then stops
      await toDeadline(d, id);
      await d.circle.write.closeRound([id]);
      recipients.push((await d.circle.read.getCircle([id]))[8][r].toLowerCase());
    }
    assert.deepEqual(
      recipients,
      [bob, carol, mallory].map((w) => w.account.address.toLowerCase()),
    );
    // mallory skipped round 2, so her pot went back to bob and carol: she cannot leave ahead,
    // and nobody who paid every round lost money
    assert.equal(await balanceOf(d, mallory), 900n * USD);
    assert.equal(await balanceOf(d, bob), 1_100n * USD);
    assert.equal(await balanceOf(d, carol), 1_000n * USD);
  });

  void it('a round closed late still gives the next round its full length', async function () {
    const d = await deploy();
    for (const w of [alice, bob]) await fund(d, w, 1_000n * USD);
    const id = await createCircle(d, alice, 100n * USD, NO_CHECK);
    await d.circle.write.join([id], { account: bob.account });
    await d.circle.write.start([id], { account: alice.account });
    await d.circle.write.contribute([id], { account: alice.account });
    await d.circle.write.contribute([id], { account: bob.account });

    await later(2 * DAY + 60); // nobody pressed "pay out" for two days
    await d.circle.write.closeRound([id]);
    await later(DAY - 60);
    await d.circle.write.contribute([id], { account: bob.account }); // round 2 is still open
    await later(120);
    await assert.rejects(d.circle.write.contribute([id], { account: alice.account }), /RoundOver/);
  });

  void it('a member who paid short earlier forfeits their pot; payers are refunded', async function () {
    const d = await deploy();
    await fund(d, alice, 1_000n * USD);
    await fund(d, bob, 1_000n * USD);
    await fund(d, carol, 50n * USD); // short in round 1
    const id = await createCircle(d, alice, 100n * USD, NO_CHECK);
    await d.circle.write.join([id], { account: carol.account });
    await d.circle.write.join([id], { account: bob.account });
    await d.circle.write.start([id], { account: alice.account }); // order: carol, bob, alice

    // round 1: carol (short) is the recipient
    for (const w of [alice, bob, carol]) await d.circle.write.contribute([id], { account: w.account });
    await d.circle.write.closeRound([id]);
    assert.equal(await balanceOf(d, carol), 50n * USD);
    assert.equal(await balanceOf(d, alice), 1_000n * USD);
    assert.equal(await balanceOf(d, bob), 1_000n * USD);

    // round 2: bob paid in full every round and gets the pot as usual
    for (const w of [alice, bob, carol]) await d.circle.write.contribute([id], { account: w.account });
    await d.circle.write.closeRound([id]);
    assert.equal(await balanceOf(d, bob), 1_100n * USD); // paid 100 twice, got alice's and his own
    assert.equal(await balanceOf(d, alice), 900n * USD);
  });
});
