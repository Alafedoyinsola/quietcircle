import type { Address } from 'viem';
import { useReadContract, useWriteContract } from 'wagmi';

import { demoUSDAbi } from '../contracts/DemoUSD';
import { fromUnits, toUnits } from '../lib/format';
import { useReveal } from '../lib/useReveal';
import { useTx } from '../lib/useTx';
import { Card, Secret, TxStatus } from './ui';

const OPERATOR_DAYS = 90;

export function Wallet({ account, token, circle }: { account: Address; token: Address; circle: Address }) {
  const tx = useTx();
  const { writeContractAsync } = useWriteContract();
  const handle = useReadContract({
    address: token,
    abi: demoUSDAbi,
    functionName: 'confidentialBalanceOf',
    args: [account],
  });
  const balance = useReveal<bigint>(handle.data);
  const isOperator = useReadContract({
    address: token,
    abi: demoUSDAbi,
    functionName: 'isOperator',
    args: [account, circle],
  });

  async function faucet() {
    const ok = await tx.run('Getting 500 test dUSD', () =>
      writeContractAsync({ address: token, abi: demoUSDAbi, functionName: 'faucet', args: [toUnits('500')] }),
    );
    if (ok) balance.reset();
  }

  async function allowCircle() {
    const until = Math.floor(Date.now() / 1000) + OPERATOR_DAYS * 86_400;
    await tx.run('Allowing QuietCircle to collect contributions', () =>
      writeContractAsync({ address: token, abi: demoUSDAbi, functionName: 'setOperator', args: [circle, until] }),
    );
  }

  return (
    <Card title="Your wallet">
      <Secret
        label="Confidential dUSD balance"
        reveal={balance.reveal}
        onDecrypt={() => balance.decrypt(handle.data, token)}
        render={(v) => <strong>{fromUnits(v)} dUSD</strong>}
        hint="Only you can decrypt this. On the explorer it is just a handle."
      />
      <div className="row">
        <button onClick={faucet} disabled={tx.busy}>
          Get 500 test dUSD
        </button>
        {isOperator.data ? (
          <span className="pill ok">✓ QuietCircle can collect your contributions</span>
        ) : (
          <button onClick={allowCircle} disabled={tx.busy}>
            Allow QuietCircle to collect contributions
          </button>
        )}
      </div>
      <p className="muted small">
        dUSD is a test-only confidential stablecoin. Allowing QuietCircle lets it pull exactly each circle&apos;s
        deposit when you join and its contribution when you press Contribute, for {OPERATOR_DAYS} days.
      </p>
      <TxStatus state={tx.state} />
    </Card>
  );
}
