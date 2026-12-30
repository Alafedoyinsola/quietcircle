import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { network } from 'hardhat';

const USD = 1_000_000n; // 6 decimals
const NO_CHECK = 2 ** 32 - 1;
const DAY = 86_400;

void describe('QuietCircle', async function () {
  const connection = await network.create();
  const { fhevm, viem } = connection;
  const [alice, bob, carol, dave, erin] = await viem.getWalletClients();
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
    const until = 2 ** 47; // far future, fits uint48
    await d.token.write.setOperator([d.circle.address, until], { account: who.account });
  }

  async function balanceOf(d: Deployed, who: Wallet) {
    return fhevm.helpers.decryptUint64({
      euint64: await d.token.read.confidentialBalanceOf([who.account.address]),
      contractAddress: d.token.address,
      userAddress: who.account.address,
    });
  }

  async function createCircle(d: Deployed, organizer: Wallet, amount: bigint, maxMisses: number) {
    const enc = await fhevm.helpers.encryptUint64({
      value: amount,
      contractAddress: d.circle.address,
      userAddress: organizer.account.address,
    });
    await d.circle.write.createCircle(['Lagos Market Ajo', enc.externalEuint64, enc.inputProof, DAY, maxMisses, 0], {
      account: organizer.account,
    });
    return await d.circle.read.circleCount();
  }

  async function paidInFull(d: Deployed, id: bigint, who: Wallet) {
    return fhevm.helpers.decryptBool({
      ebool: await d.circle.read.lastPaidInFull([id, who.account.address]),
      contractAddress: d.circle.address,
      userAddress: who.account.address,
    });
  }

  async function onTime(d: Deployed, who: Wallet) {
    return fhevm.helpers.decryptUint32({
      euint32: await d.circle.read.onTimeCount([who.account.address]),
      contractAddress: d.circle.address,
      userAddress: who.account.address,
    });
  }

  void it('runs a full 3-member circle: everyone pays in, each takes the pot once', async function () {
    const d = await deploy();
    for (const w of [alice, bob, carol]) await fund(d, w, 1_000n * USD);

    const id = await createCircle(d, alice, 100n * USD, NO_CHECK);
    await d.circle.write.join([id], { account: bob.account });
    await d.circle.write.join([id], { account: carol.account });

    // members can read the contribution amount
    const seen = await fhevm.helpers.decryptUint64({
      euint64: await d.circle.read.contributionOf([id]),
      contractAddress: d.circle.address,
      userAddress: carol.account.address,
    });
    assert.equal(seen, 100n * USD);

    await d.circle.write.start([id], { account: alice.account });

    // payout order: members in join order, the organizer (alice) last
    const order = [bob, carol, alice];
    assert.deepEqual(
      (await d.circle.read.getCircle([id]))[8].map((a) => a.toLowerCase()),
      order.map((w) => w.account.address.toLowerCase()),
    );
    for (let round = 0; round < 3; round++) {
      for (const w of order) await d.circle.write.contribute([id], { account: w.account });
      await d.circle.write.closeRound([id], { account: erin.account }); // anyone can close
      // recipient of this round has received 300 total, paid 100 per round so far
      const recipient = order[round];
      const expected = 1_000n * USD - BigInt(round + 1) * 100n * USD + 300n * USD;
      assert.equal(await balanceOf(d, recipient), expected);
    }

    for (const w of order) {
      assert.equal(await balanceOf(d, w), 1_000n * USD);
      assert.equal(await paidInFull(d, id, w), true);
      assert.equal(await onTime(d, w), 3);
      assert.equal(await d.circle.read.roundsDue([w.account.address]), 3);
    }
    const info = await d.circle.read.getCircle([id]);
    assert.equal(info[7], true); // finished
  });

  void it('hides a short payment: only the payer learns it was short', async function () {
    const d = await deploy();
    await fund(d, alice, 1_000n * USD);
    await fund(d, bob, 50n * USD); // cannot cover 100

    const id = await createCircle(d, alice, 100n * USD, NO_CHECK);
    await d.circle.write.join([id], { account: bob.account });
    await d.circle.write.start([id], { account: alice.account });

    await d.circle.write.contribute([id], { account: alice.account });
    await d.circle.write.contribute([id], { account: bob.account }); // does not revert
    await d.circle.write.closeRound([id]); // bob is first in the payout order, but paid short

    assert.equal(await paidInFull(d, id, bob), false);
    assert.equal(await paidInFull(d, id, alice), true);
    assert.equal(await onTime(d, bob), 0);
    assert.equal(await balanceOf(d, bob), 50n * USD); // nothing taken, and no pot for a short payer
    assert.equal(await balanceOf(d, alice), 1_000n * USD); // alice's 100 came back to her

    // alice cannot decrypt bob's payment status
    await assert.rejects(
      fhevm.helpers.decryptBool({
        ebool: await d.circle.read.lastPaidInFull([id, bob.account.address]),
        contractAddress: d.circle.address,
        userAddress: alice.account.address,
      }),
    );
  });

  void it('closes a round after the deadline even if someone never paid', async function () {
    const d = await deploy();
    await fund(d, alice, 1_000n * USD);
    await fund(d, bob, 1_000n * USD);

    const id = await createCircle(d, alice, 100n * USD, NO_CHECK);
    await d.circle.write.join([id], { account: bob.account });
    await d.circle.write.start([id], { account: alice.account });
    await d.circle.write.contribute([id], { account: alice.account });

    await assert.rejects(d.circle.write.closeRound([id]));
    await testClient.increaseTime({ seconds: DAY });
    await testClient.mine({ blocks: 1 });
    await assert.rejects(d.circle.write.contribute([id], { account: bob.account }));
    await d.circle.write.closeRound([id]);

    assert.equal(await d.circle.read.roundsDue([bob.account.address]), 1);
    assert.equal(await onTime(d, bob).catch(() => 0), 0);
  });

  void it('Credit Passport: organizer learns one bit, nothing more', async function () {
    const d = await deploy();
    for (const w of [alice, bob, carol]) await fund(d, w, 1_000n * USD);
    await fund(d, dave, 50n * USD);

    // history: a 3-round circle with carol, where bob always pays in full and dave (50 dUSD,
    // contribution 100) is short every round
    const first = await createCircle(d, carol, 100n * USD, NO_CHECK);
    await d.circle.write.join([first], { account: bob.account });
    await d.circle.write.join([first], { account: dave.account });
    await d.circle.write.start([first], { account: carol.account });
    for (let round = 0; round < 3; round++) {
      for (const w of [carol, bob, dave]) await d.circle.write.contribute([first], { account: w.account });
      await d.circle.write.closeRound([first]);
    }

    // new circle that allows at most 0 missed rounds
    const second = await createCircle(d, alice, 100n * USD, 0);
    await assert.rejects(d.circle.write.join([second], { account: bob.account }));
    await d.circle.write.requestToJoin([second], { account: bob.account });
    await d.circle.write.requestToJoin([second], { account: dave.account });
    assert.deepEqual(
      (await d.circle.read.getApplicants([second])).map((a) => a.toLowerCase()),
      [bob.account.address, dave.account.address].map((a) => a.toLowerCase()),
    );

    const check = async (who: Wallet, reader: Wallet) =>
      fhevm.helpers.decryptBool({
        ebool: await d.circle.read.joinCheck([second, who.account.address]),
        contractAddress: d.circle.address,
        userAddress: reader.account.address,
      });

    assert.equal(await check(bob, alice), true);
    assert.equal(await check(dave, alice), false); // on time 0 of 3

    // the organizer cannot read the underlying count
    await assert.rejects(
      fhevm.helpers.decryptUint32({
        euint32: await d.circle.read.onTimeCount([bob.account.address]),
        contractAddress: d.circle.address,
        userAddress: alice.account.address,
      }),
    );
    // and a third party cannot read the bit
    await assert.rejects(check(bob, erin));

    await d.circle.write.approve([second, bob.account.address], { account: alice.account });
    assert.equal(await d.circle.read.isMember([second, bob.account.address]), true);
    await assert.rejects(d.circle.write.approve([second, bob.account.address], { account: bob.account }));

    // sharing a Passport bit with any viewer, e.g. a lender
    await d.circle.write.sharePassport([erin.account.address, 1], { account: dave.account });
    const lenderView = await fhevm.helpers.decryptBool({
      ebool: await d.circle.read.passportProof([dave.account.address, erin.account.address]),
      contractAddress: d.circle.address,
      userAddress: erin.account.address,
    });
    assert.equal(lenderView, false); // missed 3 of 3, more than 1
    await d.circle.write.sharePassport([erin.account.address, 3], { account: dave.account });
    const lenient = await fhevm.helpers.decryptBool({
      ebool: await d.circle.read.passportProof([dave.account.address, erin.account.address]),
      contractAddress: d.circle.address,
      userAddress: erin.account.address,
    });
    assert.equal(lenient, false); // within 3 misses, but never paid a round in full
    assert.equal(await d.circle.read.passportLimit([dave.account.address, erin.account.address]), 3);
  });

  void it('enforces membership and round rules', async function () {
    const d = await deploy();
    await fund(d, alice, 1_000n * USD);
    await fund(d, bob, 1_000n * USD);
    const id = await createCircle(d, alice, 100n * USD, NO_CHECK);

    await assert.rejects(d.circle.write.start([id], { account: alice.account })); // only 1 member
    await d.circle.write.join([id], { account: bob.account });
    await assert.rejects(d.circle.write.join([id], { account: bob.account })); // twice
    await assert.rejects(d.circle.write.start([id], { account: bob.account })); // not organizer
    await assert.rejects(d.circle.write.contribute([id], { account: alice.account })); // not started
    await d.circle.write.start([id], { account: alice.account });
    await assert.rejects(d.circle.write.join([id], { account: carol.account })); // already started
    await assert.rejects(d.circle.write.contribute([id], { account: carol.account })); // not member
    await d.circle.write.contribute([id], { account: alice.account });
    await assert.rejects(d.circle.write.contribute([id], { account: alice.account })); // twice
  });
});
