// The no-wallet demo on the website is a simulation. This plays the same story on the real contracts
// and compares every private value after every step.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { network } from 'hardhat';

import {
  DEMO_CONTRIBUTION,
  DEMO_MAX_MISSES,
  DEMO_MEMBERS,
  DEMO_START,
  DEMO_STEPS,
  demoState,
} from '../web/src/lib/demoModel.js';

const USD = 1_000_000n;

void describe('Website demo', async function () {
  const { fhevm, viem } = await network.create();
  const [amina, bola, chidi, lender] = await viem.getWalletClients();
  const wallets = { Amina: amina, Bola: bola, Chidi: chidi };

  void it('matches the contracts at every step', async function () {
    const token = await viem.deployContract('DemoUSD');
    const circle = await viem.deployContract('QuietCircle', [token.address]);
    for (const m of DEMO_MEMBERS) {
      await token.write.faucet([BigInt(DEMO_START[m]) * USD], { account: wallets[m].account });
      await token.write.setOperator([circle.address, 2 ** 47], { account: wallets[m].account });
    }
    const enc = await fhevm.helpers.encryptUint64({
      value: BigInt(DEMO_CONTRIBUTION) * USD,
      contractAddress: circle.address,
      userAddress: amina.account.address,
    });
    await circle.write.createCircle(['demo', enc.externalEuint64, enc.inputProof, 86_400, 2 ** 32 - 1, 0], {
      account: amina.account,
    });
    await circle.write.join([1n], { account: chidi.account });
    await circle.write.join([1n], { account: bola.account });

    for (const [i, action] of DEMO_STEPS.entries()) {
      if (action === 'start') await circle.write.start([1n], { account: amina.account });
      if (action === 'pay') {
        for (const m of DEMO_MEMBERS) await circle.write.contribute([1n], { account: wallets[m].account });
      }
      if (action === 'payout') await circle.write.closeRound([1n]);
      if (action === 'passport') {
        for (const m of DEMO_MEMBERS) {
          await circle.write.sharePassport([lender.account.address, DEMO_MAX_MISSES], { account: wallets[m].account });
        }
      }

      const expected = demoState(i + 1);
      const info = await circle.read.getCircle([1n]);
      assert.equal(info[5], expected.round);
      assert.equal(info[6], expected.paidThisRound ? DEMO_MEMBERS.length : 0);
      assert.deepEqual(
        info[8].map((a) => a.toLowerCase()),
        DEMO_MEMBERS.map((m) => wallets[m].account.address.toLowerCase()),
      );
      for (const m of DEMO_MEMBERS) {
        const user = wallets[m].account.address;
        const where = `${m} after step ${String(i + 1)} (${action})`;
        const balance = await fhevm.helpers.decryptUint64({
          euint64: await token.read.confidentialBalanceOf([user]),
          contractAddress: token.address,
          userAddress: user,
        });
        assert.equal(balance, BigInt(expected.balance[m]) * USD, `balance of ${where}`);
        if (expected.lastInFull[m] !== null) {
          const inFull = await fhevm.helpers.decryptBool({
            ebool: await circle.read.lastPaidInFull([1n, user]),
            contractAddress: circle.address,
            userAddress: user,
          });
          assert.equal(inFull, expected.lastInFull[m], `last payment of ${where}`);
          const onTime = await fhevm.helpers.decryptUint32({
            euint32: await circle.read.onTimeCount([user]),
            contractAddress: circle.address,
            userAddress: user,
          });
          assert.equal(onTime, expected.onTime[m], `on-time count of ${where}`);
        }
        if (expected.passport) {
          const proof = await fhevm.helpers.decryptBool({
            ebool: await circle.read.passportProof([user, lender.account.address]),
            contractAddress: circle.address,
            userAddress: lender.account.address,
          });
          assert.equal(proof, expected.passport[m], `Passport of ${where}`);
        }
      }
    }
  });
});
