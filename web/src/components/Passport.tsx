import { type FormEvent, useState } from 'react';
import { type Address, getAddress, isAddress } from 'viem';
import { useReadContract, useWriteContract } from 'wagmi';

import { quietCircleAbi } from '../contracts/QuietCircle';
import { useReveal } from '../lib/useReveal';
import { useTx } from '../lib/useTx';
import { MEMBER_GAS } from './Circles';
import { Card, Secret, TxStatus } from './ui';

export function Passport({ circle, account }: { circle: Address; account: Address }) {
  const onTime = useReveal<bigint>();
  const due = useReadContract({ address: circle, abi: quietCircleAbi, functionName: 'roundsDue', args: [account] });
  const handle = useReadContract({ address: circle, abi: quietCircleAbi, functionName: 'onTimeCount', args: [account] });
  const roundsDue = Number(due.data ?? 0);

  return (
    <>
      <Card title="Your Credit Passport">
        <p className="muted small">
          Every full, on-time payment adds one to an encrypted counter that only you can read. You can prove a single
          fact about it, such as &ldquo;missed at most 1 round&rdquo;, to anyone you choose, without showing the count or
          any amounts. A proof only says yes once you have paid at least one round in full, so a brand-new wallet
          cannot pass.
        </p>
        <div className="secrets">
          <div className="secret">
            <span className="secret-label">Rounds you have been due</span>
            <span className="secret-value">
              <strong>{roundsDue}</strong> <span className="muted small">(public)</span>
            </span>
          </div>
          <Secret
            label="Paid in full and on time"
            reveal={onTime.reveal}
            onDecrypt={() => onTime.decrypt(handle.data, circle)}
            render={(v) => (
              <strong>
                {String(v)} of {roundsDue}
              </strong>
            )}
            hint="Only you can decrypt this."
          />
        </div>
      </Card>
      <SharePassport circle={circle} />
      <CheckPassport circle={circle} account={account} />
    </>
  );
}

function SharePassport({ circle }: { circle: Address }) {
  const tx = useTx();
  const { writeContractAsync } = useWriteContract();
  const [viewer, setViewer] = useState('');
  const [maxMisses, setMaxMisses] = useState(0);
  const valid = isAddress(viewer);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!valid) return;
    await tx.run('Sharing Passport proof', () =>
      writeContractAsync({
        address: circle,
        abi: quietCircleAbi,
        functionName: 'sharePassport',
        args: [getAddress(viewer), maxMisses],
        gas: MEMBER_GAS, // the wallet's own estimate can come out slightly short
      }),
    );
  }

  return (
    <Card title="Share a Passport proof">
      <form className="form" onSubmit={submit}>
        <label>
          Who can see it (wallet address)
          <input value={viewer} onChange={(e) => setViewer(e.target.value.trim())} placeholder="0x… a lender, landlord or circle organizer" required />
        </label>
        <label>
          Prove I missed at most
          <input type="number" min={0} max={1000} value={maxMisses} onChange={(e) => setMaxMisses(Number(e.target.value))} />
          <span className="muted small">rounds. They will be able to decrypt only yes or no.</span>
        </label>
        <button type="submit" disabled={tx.busy || !valid}>
          Share proof
        </button>
      </form>
      <TxStatus state={tx.state} />
    </Card>
  );
}

function CheckPassport({ circle, account }: { circle: Address; account: Address }) {
  const [member, setMember] = useState('');
  const proof = useReveal<boolean>();
  const valid = isAddress(member);
  const handle = useReadContract({
    address: circle,
    abi: quietCircleAbi,
    functionName: 'passportProof',
    args: valid ? [getAddress(member), account] : undefined,
    query: { enabled: valid },
  });
  const limit = useReadContract({
    address: circle,
    abi: quietCircleAbi,
    functionName: 'passportLimit',
    args: valid ? [getAddress(member), account] : undefined,
    query: { enabled: valid },
  });
  const shared = handle.data !== undefined && !/^0x0{64}$/.test(handle.data);

  return (
    <Card title="Check a proof someone shared with you">
      <label className="form">
        Their wallet address
        <input
          value={member}
          onChange={(e) => {
            setMember(e.target.value.trim());
            proof.reset();
          }}
          placeholder="0x…"
        />
      </label>
      {valid && handle.isSuccess && !shared && <p className="muted">They have not shared a proof with you yet.</p>}
      {valid && shared && (
        <Secret
          label={`Paid a round in full and missed at most ${limit.data ?? '…'} of their past rounds?`}
          reveal={proof.reveal}
          onDecrypt={() => proof.decrypt(handle.data, circle)}
          render={(v) => (v ? <strong className="ok-text">yes</strong> : <strong className="error-text">no</strong>)}
          hint="Shows the latest proof they shared with your address."
        />
      )}
    </Card>
  );
}
