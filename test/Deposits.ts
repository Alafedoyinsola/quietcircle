// Deposits: they cover skipped and short payments, and nobody can take them out early.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { network } from 'hardhat';

const USD = 1_000_000n;
const NO_CHECK = 2 ** 32 - 1;
const DAY = 86_400;

void describe('Deposits', async function () {
  const { fhevm, viem } = await network.create();
  const wallets = await viem.getWalletClients();
  const [alice, bob, carol, dave] = wallets;
  const testClient = await viem.getTestClient();
  const publicClient = await viem.getPublicClient();
  type Wallet = typeof alice;

  async function deploy() {
    const token = await viem.deployContract('DemoUSD');
    const circle = await viem.deployContract('QuietCircle', [token.address]);
    return { token, circle };
  }
  type Deployed = Awaited<ReturnType<typeof deploy>>;

  async function fund(d: Deployed, who: Wallet, amount: bigint) {
    await d.token.write.faucet([amount * USD], { account: who.account });
    await d.token.write.setOperator([d.circle.address, 2 ** 47], { account: who.account });
  }
  async function create(d: Deployed, organizer: Wallet, deposit: number, maxMisses = NO_CHECK) {
    const enc = await fhevm.helpers.encryptUint64({
      value: 100n * USD,
      contractAddress: d.circle.address,
      userAddress: organizer.account.address,
    });
    await d.circle.write.createCircle(['deposit', enc.externalEuint64, enc.inputProof, DAY, maxMisses, deposit], {
      account: organizer.account,
    });
    return await d.circle.read.circleCount();
  }
  /** Organizer and members in, circle started. Payout order: members as given, then the organizer. */
  async function started(d: Deployed, organizer: Wallet, members: Wallet[], deposit: number) {
    const id = await create(d, organizer, deposit);
    for (const m of members) await d.circle.write.join([id], { account: m.account });
    await d.circle.write.start([id], { account: organizer.account });
    return id;
  }
  const pay = async (d: Deployed, id: bigint, who: Wallet[]) => {
    for (const w of who) await d.circle.write.contribute([id], { account: w.account });
  };
  const close = async (d: Deployed, id: bigint) => {
    const deadline = await d.circle.read.roundDeadline([id]);
    const now = (await publicClient.getBlock()).timestamp;
    const [, , , , , , paid, , members] = await d.circle.read.getCircle([id]);
    if (paid < members.length && deadline > now) {
      await testClient.increaseTime({ seconds: Number(deadline - now) });
      await testClient.mine({ blocks: 1 });
    }
    await d.circle.write.closeRound([id]);
  };
  const withdraw = async (d: Deployed, id: bigint, who: Wallet[]) => {
    for (const w of who) await d.circle.write.withdrawDeposit([id], { account: w.account });
  };
  const dUSD = async (d: Deployed, who: Wallet) =>
    (await fhevm.helpers.decryptUint64({
      euint64: await d.token.read.confidentialBalanceOf([who.account.address]),
      contractAddress: d.token.address,
      userAddress: who.account.address,
    })) / USD;
  const depositOf = async (d: Deployed, id: bigint, who: Wallet) =>
    (await fhevm.helpers.decryptUint64({
      euint64: await d.circle.read.depositOf([id, who.account.address]),
      contractAddress: d.circle.address,
      userAddress: who.account.address,
    })) / USD;
  const bit = async (d: Deployed, who: Wallet, ebool: `0x${string}`) =>
    fhevm.helpers.decryptBool({ ebool, contractAddress: d.circle.address, userAddress: who.account.address });

  void it('taking the first pot and leaving gains nothing, and everyone else is whole', async function () {
    const d = await deploy();
    for (const w of [alice, bob, carol]) await fund(d, w, 1_000n);
    const id = await started(d, alice, [bob, carol], 2);
    assert.equal(await dUSD(d, bob), 800n);
    await pay(d, id, [alice, bob, carol]);
    await close(d, id);
    assert.equal(await dUSD(d, bob), 1_000n); // -200 deposit, -100 paid, +300 pot, then bob is gone
    for (let r = 0; r < 2; r++) {
      await pay(d, id, [alice, carol]);
      await close(d, id);
    }
    await withdraw(d, id, [alice, bob, carol]);
    for (const w of [alice, bob, carol]) assert.equal(await dUSD(d, w), 1_000n);
  });

  void it('covers a short payment in secret, and the Passport still counts it as missed', async function () {
    const d = await deploy();
    await fund(d, alice, 1_000n);
    await fund(d, bob, 1_000n);
    await fund(d, carol, 150n); // 100 deposit, then 50 left: every payment is short until carol's pot
    const id = await started(d, alice, [bob, carol], 1);
    await pay(d, id, [alice, bob, carol]);
    assert.equal(await depositOf(d, id, carol), 0n);
    assert.equal(await depositOf(d, id, bob), 100n);
    assert.equal(await bit(d, carol, await d.circle.read.lastPaidInFull([id, carol.account.address])), false);
    await assert.rejects(
      fhevm.helpers.decryptUint64({
        euint64: await d.circle.read.depositOf([id, carol.account.address]),
        contractAddress: d.circle.address,
        userAddress: alice.account.address, // the organizer cannot see that carol's deposit was used
      }),
    );
    await close(d, id);
    assert.equal(await dUSD(d, bob), 1_100n); // the full 300 pot, not 200

    await d.token.write.faucet([500n * USD], { account: carol.account });
    await pay(d, id, [alice, bob, carol]);
    await close(d, id);
    assert.equal(await dUSD(d, carol), 750n); // the covered round did not cost carol the pot
    await pay(d, id, [alice, bob, carol]);
    await close(d, id);
    await withdraw(d, id, [alice, bob, carol]);
    assert.equal(await dUSD(d, alice), 1_000n);
    assert.equal(await dUSD(d, bob), 1_000n);
    assert.equal(await dUSD(d, carol), 650n);
    const onTime = await fhevm.helpers.decryptUint32({
      euint32: await d.circle.read.onTimeCount([carol.account.address]),
      contractAddress: d.circle.address,
      userAddress: carol.account.address,
    });
    assert.equal(onTime, 2);
  });

  void it('once the deposit is used up, another miss forfeits the pot', async function () {
    const d = await deploy();
    for (const w of [alice, bob, carol]) await fund(d, w, 1_000n);
    const id = await started(d, alice, [bob, carol], 1); // order: bob, carol, alice
    for (let r = 0; r < 2; r++) {
      await pay(d, id, [alice, bob]); // carol skips twice: covered once
      await close(d, id);
    }
    assert.equal(await dUSD(d, bob), 1_100n); // 900 - 100 + 300, and the round 2 payment came back
    assert.equal(await dUSD(d, alice), 800n);
    await pay(d, id, [alice, bob]);
    await close(d, id);
    await withdraw(d, id, [alice, bob, carol]);
    assert.equal(await dUSD(d, carol), 900n);
    assert.equal((await dUSD(d, alice)) + (await dUSD(d, bob)), 2_100n);
  });

  void it('a deposit that did not arrive in full can never win a pot', async function () {
    const d = await deploy();
    for (const w of [alice, bob]) await fund(d, w, 1_000n);
    await fund(d, dave, 150n); // the deposit is 200, so nothing moves
    const id = await started(d, alice, [dave, bob], 2);
    assert.equal(await bit(d, dave, await d.circle.read.depositInFull([id, dave.account.address])), false);
    assert.equal(await bit(d, bob, await d.circle.read.depositInFull([id, bob.account.address])), true);
    await pay(d, id, [alice, bob, dave]);
    await close(d, id);
    assert.equal(await dUSD(d, dave), 150n);
    assert.equal(await dUSD(d, alice), 800n);
    assert.equal(await dUSD(d, bob), 800n);
  });

  void it('a forfeited pot puts drawn deposits back, never into the wallet', async function () {
    const d = await deploy();
    for (const w of [alice, bob, carol, dave]) await fund(d, w, 1_000n);
    const id = await started(d, alice, [bob, carol, dave], 1); // order: bob, carol, dave, alice
    await pay(d, id, [alice, bob, dave]); // carol skips: covered, deposit now empty
    await close(d, id);
    const before = await dUSD(d, bob);
    await pay(d, id, [alice, dave]); // bob skips after his pot; carol skips again and forfeits
    await close(d, id);
    assert.equal(await dUSD(d, bob), before);
    assert.equal(await depositOf(d, id, bob), 100n); // still there to cover the next round
    await pay(d, id, [alice, carol, dave]);
    await close(d, id);
    assert.equal(await depositOf(d, id, bob), 0n);
    assert.equal(await dUSD(d, dave), 1_100n); // 900 - 100 - 100 + 400
  });

  void it('members and applicants can leave with their deposit before the start', async function () {
    const d = await deploy();
    for (const w of [alice, bob, carol]) await fund(d, w, 1_000n);
    const id = await create(d, alice, 2);
    await d.circle.write.join([id], { account: bob.account });
    await d.circle.write.join([id], { account: carol.account });
    await d.circle.write.leave([id], { account: bob.account });
    assert.equal(await dUSD(d, bob), 1_000n);
    await assert.rejects(d.circle.write.leave([id], { account: bob.account }), /NotMember/);
    await d.circle.write.join([id], { account: bob.account }); // and may come back, at the end
    assert.deepEqual(
      (await d.circle.read.getCircle([id]))[8].map((a) => a.toLowerCase()),
      [alice, carol, bob].map((w) => w.account.address.toLowerCase()),
    );
    await d.circle.write.start([id], { account: alice.account });
    await assert.rejects(d.circle.write.leave([id], { account: bob.account }), /AlreadyStarted/);

    const checked = await create(d, alice, 1, 0);
    await d.circle.write.requestToJoin([checked], { account: bob.account });
    await d.circle.write.requestToJoin([checked], { account: carol.account });
    await d.circle.write.approve([checked, carol.account.address], { account: alice.account });
    await d.circle.write.start([checked], { account: alice.account });
    assert.equal(await dUSD(d, bob), 700n);
    await assert.rejects(d.circle.write.withdrawDeposit([checked], { account: bob.account }), /DepositInUse/);
    await d.circle.write.leave([checked], { account: bob.account }); // never approved
    assert.equal(await dUSD(d, bob), 800n);
    await assert.rejects(d.circle.write.leave([checked], { account: bob.account }), /NotMember/);
    await assert.rejects(d.circle.write.leave([checked], { account: carol.account }), /AlreadyStarted/);
  });

  void it('if the organizer leaves, the circle is cancelled and everyone gets their deposit back', async function () {
    const d = await deploy();
    for (const w of [alice, bob]) await fund(d, w, 1_000n);
    const id = await create(d, alice, 1);
    await d.circle.write.join([id], { account: bob.account });
    await d.circle.write.leave([id], { account: alice.account });
    await assert.rejects(d.circle.write.join([id], { account: carol.account }), /CircleIsFinished/);
    await assert.rejects(d.circle.write.start([id], { account: alice.account }), /CircleIsFinished/);
    await d.circle.write.leave([id], { account: bob.account });
    assert.equal(await dUSD(d, alice), 1_000n);
    assert.equal(await dUSD(d, bob), 1_000n);
  });

  void it('a deposit is withdrawn once, by its owner, after the end', async function () {
    const d = await deploy();
    for (const w of [alice, bob]) await fund(d, w, 1_000n);
    const id = await started(d, alice, [bob], 1);
    await assert.rejects(d.circle.write.withdrawDeposit([id], { account: bob.account }), /DepositInUse/);
    await assert.rejects(d.circle.write.withdrawDeposit([id], { account: dave.account }), /NoDeposit/);
    await close(d, id); // nobody paid: the deposits make the pot
    assert.equal(await dUSD(d, bob), 1_100n);
    await assert.rejects(d.circle.write.withdrawDeposit([id], { account: bob.account }), /DepositInUse/);
    await pay(d, id, [alice, bob]);
    await close(d, id);
    await withdraw(d, id, [alice, bob]);
    await assert.rejects(d.circle.write.withdrawDeposit([id], { account: bob.account }), /NoDeposit/);
    assert.equal(await dUSD(d, alice), 1_000n);
    assert.equal(await dUSD(d, bob), 1_000n);
    await assert.rejects(create(d, alice, 12), /InvalidDeposit/);
  });

  // Zama allows 20M units of encrypted work per transaction; the local chain enforces the same limit.
  for (const payers of [0, 6, 11, 12]) {
    void it(`closes a round of 12 members when ${String(payers)} paid`, async function () {
      const d = await deploy();
      const all = wallets.slice(0, 12);
      for (const w of all) await fund(d, w, 1_000n);
      const id = await started(d, all[0], all.slice(1), 1);
      await pay(d, id, all.slice(12 - payers));
      const deadline = await d.circle.read.roundDeadline([id]);
      if (payers < 12) {
        await testClient.setNextBlockTimestamp({ timestamp: deadline });
        await testClient.mine({ blocks: 1 });
      }
      const receipt = await publicClient.waitForTransactionReceipt({ hash: await d.circle.write.closeRound([id]) });
      console.log(`      ${String(payers)} of 12 paid: ${String(receipt.gasUsed)} gas`);
      assert.ok(receipt.gasUsed < 16_000_000n);
      assert.equal(await dUSD(d, all[1]), payers >= 11 ? 2_000n : 2_100n);
    });
  }
});
