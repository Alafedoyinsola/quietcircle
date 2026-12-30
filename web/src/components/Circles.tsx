import { useZamaSDK } from '@zama-fhe/react-sdk';
import { type FormEvent, useState } from 'react';
import type { Address } from 'viem';
import { useReadContract, useReadContracts, useWriteContract } from 'wagmi';

import { quietCircleAbi } from '../contracts/QuietCircle';
import { duration, toUnits } from '../lib/format';
import { useIsOperator } from '../lib/useIsOperator';
import { useTx } from '../lib/useTx';
import { Card, TxStatus } from './ui';

export const NO_CHECK = 4_294_967_295;
/** Gas limit for one member's encrypted transaction; see the note in CircleDetail. */
export const MEMBER_GAS = 3_500_000n;

const DEPOSITS = [
  { label: 'No deposit', rounds: 0 },
  { label: '1 round', rounds: 1 },
  { label: '2 rounds (covers a whole 3-member circle)', rounds: 2 },
  { label: '3 rounds', rounds: 3 },
  { label: '5 rounds', rounds: 5 },
  { label: '11 rounds (covers any circle)', rounds: 11 },
];

const DURATIONS = [
  { label: '10 minutes (demo)', seconds: 600 },
  { label: '1 hour', seconds: 3_600 },
  { label: '1 day', seconds: 86_400 },
  { label: '1 week', seconds: 604_800 },
  { label: '1 month (30 days)', seconds: 2_592_000 },
];

export function CircleList({
  circle,
  account,
  onOpen,
}: {
  circle: Address;
  account: Address;
  onOpen: (id: bigint) => void;
}) {
  const count = useReadContract({ address: circle, abi: quietCircleAbi, functionName: 'circleCount' });
  const total = Number(count.data ?? 0n);
  const ids = Array.from({ length: total }, (_, i) => BigInt(total - i)); // newest first
  const circles = useReadContracts({
    contracts: ids.map((id) => ({
      address: circle,
      abi: quietCircleAbi,
      functionName: 'getCircle' as const,
      args: [id] as const,
    })),
  });

  return (
    <Card title="Circles">
      {total === 0 && <p className="muted">No circles yet. Create the first one below.</p>}
      <ul className="circle-list">
        {ids.map((id, i) => {
          const result = circles.data?.[i];
          if (!result || result.status !== 'success') return <li key={String(id)}>Circle #{String(id)}…</li>;
          const [name, organizer, roundDuration, maxMisses, startTime, currentRound, , finished, members] =
            result.result;
          const mine = members.some((m) => m.toLowerCase() === account.toLowerCase());
          const state = finished ? 'Finished' : startTime > 0n ? `Round ${currentRound + 1} of ${members.length}` : 'Open to join';
          return (
            <li key={String(id)}>
              <button className="circle-row" onClick={() => onOpen(id)}>
                <span className="circle-name">
                  {name} {mine && <span className="pill">member</span>}
                  {organizer.toLowerCase() === account.toLowerCase() && <span className="pill">organizer</span>}
                </span>
                <span className="muted small">
                  {members.length} member{members.length === 1 ? '' : 's'} · every {duration(roundDuration)} ·{' '}
                  {maxMisses === NO_CHECK ? 'anyone can join' : `Passport: ≤ ${maxMisses} missed`} · {state}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

export function CreateCircle({
  circle,
  account,
  onCreated,
}: {
  circle: Address;
  account: Address;
  onCreated: () => void;
}) {
  const sdk = useZamaSDK();
  const tx = useTx();
  const { writeContractAsync } = useWriteContract();
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('100');
  const [roundSeconds, setRoundSeconds] = useState(600);
  const [usePassport, setUsePassport] = useState(false);
  const [maxMisses, setMaxMisses] = useState(0);
  const [deposit, setDeposit] = useState(1);
  const needsAllowance = !useIsOperator(account, circle) && deposit > 0;

  async function submit(e: FormEvent) {
    e.preventDefault();
    const ok = await tx.run('Encrypting and creating circle', async () => {
      const { encryptedValues, inputProof } = await sdk.encrypt({
        values: [{ value: toUnits(amount), type: 'euint64' }],
        contractAddress: circle,
        userAddress: account,
      });
      return writeContractAsync({
        address: circle,
        abi: quietCircleAbi,
        functionName: 'createCircle',
        args: [name.trim(), encryptedValues[0]!, inputProof, roundSeconds, usePassport ? maxMisses : NO_CHECK, deposit],
        gas: MEMBER_GAS,
      });
    });
    if (ok) {
      setName('');
      onCreated();
    }
  }

  return (
    <Card title="Start a circle">
      <form className="form" onSubmit={submit}>
        <label>
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Market traders ajo" required maxLength={60} />
        </label>
        <label>
          Contribution per round (dUSD)
          <input
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            inputMode="decimal"
            pattern="^\d+(\.\d{1,6})?$"
            required
          />
          <span className="muted small">Encrypted in your browser before it is sent. Only members can decrypt it.</span>
        </label>
        <label>
          Round length
          <select value={roundSeconds} onChange={(e) => setRoundSeconds(Number(e.target.value))}>
            {DURATIONS.map((d) => (
              <option key={d.seconds} value={d.seconds}>
                {d.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Deposit from each member
          <select value={deposit} onChange={(e) => setDeposit(Number(e.target.value))}>
            {DEPOSITS.map((d) => (
              <option key={d.rounds} value={d.rounds}>
                {d.label}
              </option>
            ))}
          </select>
          <span className="muted small">
            Locked when someone joins, you included. It covers payments they skip or pay short, and they take back
            what is left at the end. How much is left stays encrypted.
          </span>
        </label>
        <label className="check">
          <input type="checkbox" checked={usePassport} onChange={(e) => setUsePassport(e.target.checked)} />
          Check applicants&apos; Credit Passport
        </label>
        {usePassport && (
          <label>
            Most missed rounds allowed
            <input type="number" min={0} max={100} value={maxMisses} onChange={(e) => setMaxMisses(Number(e.target.value))} />
            <span className="muted small">You will see one encrypted yes/no per applicant, never their history.</span>
          </label>
        )}
        <button type="submit" disabled={tx.busy || needsAllowance}>
          Create circle
        </button>
        {needsAllowance && (
          <p className="muted small">First allow QuietCircle to collect contributions, in Your wallet.</p>
        )}
        <p className="muted small">
          As organizer you receive the last pot. Anyone who skips or short-pays a round their deposit cannot cover, up to
          their turn, gets no pot: that round&rsquo;s payments go back to the people who paid.
        </p>
      </form>
      <TxStatus state={tx.state} />
    </Card>
  );
}
