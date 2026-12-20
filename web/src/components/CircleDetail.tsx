import { useEffect, useRef, useState } from 'react';
import type { Address } from 'viem';
import { useBlock, useReadContract, useReadContracts, useWriteContract } from 'wagmi';

import { quietCircleAbi } from '../contracts/QuietCircle';
import { duration, fromUnits, short } from '../lib/format';
import { useReveal } from '../lib/useReveal';
import { useTx } from '../lib/useTx';
import { NO_CHECK } from './Circles';
import { Card, Secret, TxStatus } from './ui';

/**
 * Current time on the chain, ticking every second. Round deadlines are checked against block
 * time, and a computer's clock can be far off, so the local clock only measures elapsed time
 * since the latest block was seen.
 */
function useChainNow() {
  const block = useBlock({ query: { refetchInterval: 15_000 } });
  const offset = useRef(0);
  const localNow = () => Math.floor(Date.now() / 1000);
  if (block.data) offset.current = Number(block.data.timestamp) - localNow();
  const [now, setNow] = useState(() => localNow() + offset.current);
  useEffect(() => {
    const t = setInterval(() => setNow(localNow() + offset.current), 1000);
    return () => clearInterval(t);
  }, []);
  return { now, ready: block.data !== undefined };
}

function countdown(seconds: number) {
  if (seconds <= 0) return 'deadline passed';
  const d = Math.floor(seconds / 86_400);
  const h = Math.floor((seconds % 86_400) / 3_600);
  const m = Math.floor((seconds % 3_600) / 60);
  const s = seconds % 60;
  return d > 0 ? `${d}d ${h}h left` : h > 0 ? `${h}h ${m}m left` : `${m}m ${s}s left`;
}

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

export function CircleDetail({
  circle,
  account,
  id,
  onBack,
}: {
  circle: Address;
  account: Address;
  id: bigint;
  onBack: () => void;
}) {
  const { now, ready: clockReady } = useChainNow();
  const tx = useTx();
  const { writeContractAsync } = useWriteContract();
  const contribution = useReveal<bigint>();

  const info = useReadContract({ address: circle, abi: quietCircleAbi, functionName: 'getCircle', args: [id] });
  const deadline = useReadContract({ address: circle, abi: quietCircleAbi, functionName: 'roundDeadline', args: [id] });
  const applicants = useReadContract({ address: circle, abi: quietCircleAbi, functionName: 'getApplicants', args: [id] });
  const contributionHandle = useReadContract({
    address: circle,
    abi: quietCircleAbi,
    functionName: 'contributionOf',
    args: [id],
  });
  const paidHandle = useReadContract({
    address: circle,
    abi: quietCircleAbi,
    functionName: 'lastPaidInFull',
    args: [id, account],
  });
  const paidInFull = useReveal<boolean>(paidHandle.data);

  const members = info.data?.[8] ?? [];
  const round = info.data?.[5] ?? 0;
  const paidThisRound = useReadContracts({
    contracts: members.map((m) => ({
      address: circle,
      abi: quietCircleAbi,
      functionName: 'hasContributed' as const,
      args: [id, round, m] as const,
    })),
  });
  // For each closed round, whether anyone paid in. Who pressed Contribute is public; a round nobody
  // paid into can only have had an empty pot. (A short payment stays indistinguishable from a full one.)
  const closedRounds = info.data?.[7] ? members.length : round;
  const paidInClosedRound = useReadContracts({
    contracts: Array.from({ length: closedRounds }, (_, r) =>
      members.map((m) => ({
        address: circle,
        abi: quietCircleAbi,
        functionName: 'hasContributed' as const,
        args: [id, r, m] as const,
      })),
    ).flat(),
  });
  const nobodyPaidIn = (r: number) => {
    const results = paidInClosedRound.data?.slice(r * members.length, (r + 1) * members.length);
    return results !== undefined && results.length === members.length && results.every((x) => x.result === false);
  };
  // The recipient of round i skipped one of rounds 0..i (public), so that pot went back to the payers.
  const skippedBeforeTurn = (i: number) =>
    Array.from({ length: i + 1 }, (_, r) => paidInClosedRound.data?.[r * members.length + i]?.result).some(
      (paid) => paid === false,
    );

  if (!info.data) {
    return (
      <Card title={`Circle #${String(id)}`}>
        <p className="muted">{info.isError ? 'Could not load this circle.' : 'Loading…'}</p>
      </Card>
    );
  }

  const [name, organizer, roundDuration, maxMisses, startTime, , contributedThisRound, finished] = info.data;
  const isMember = members.some((m) => same(m, account));
  const isOrganizer = same(organizer, account);
  const started = startTime > 0n;
  // The contract moves the organizer to the end of the payout order when the circle starts.
  const payoutOrder = started || members.length === 0 ? members : [...members.slice(1), members[0]];
  const running = started && !finished;
  const secondsLeft = Number(deadline.data ?? 0n) - now;
  const iPaid = members.findIndex((m) => same(m, account));
  const iContributed = iPaid >= 0 && paidThisRound.data?.[iPaid]?.result === true;
  const canClose = running && (contributedThisRound === members.length || (clockReady && secondsLeft <= 0));
  const pending = (applicants.data ?? []).filter((a) => !members.some((m) => same(m, a)));
  const alreadyRequested = (applicants.data ?? []).some((a) => same(a, account));

  const write = (label: string, functionName: 'join' | 'requestToJoin' | 'start' | 'contribute' | 'closeRound') =>
    tx.run(label, () => writeContractAsync({ address: circle, abi: quietCircleAbi, functionName, args: [id] }));

  return (
    <>
      <button className="link back" onClick={onBack}>
        ← All circles
      </button>
      <Card
        title={name}
        aside={
          <span className="pill">
            {finished ? 'Finished' : running ? `Round ${round + 1} of ${members.length}` : 'Open to join'}
          </span>
        }
      >
        <p className="muted small">
          Circle #{String(id)} · organizer {short(organizer)} · every {duration(roundDuration)} ·{' '}
          {maxMisses === NO_CHECK ? 'anyone can join' : `Credit Passport required: ≤ ${maxMisses} missed rounds`}
        </p>

        {isMember && (
          <div className="secrets">
            <Secret
              label="Contribution per round"
              reveal={contribution.reveal}
              onDecrypt={() => contribution.decrypt(contributionHandle.data, circle)}
              render={(v) => <strong>{fromUnits(v)} dUSD</strong>}
              hint="Visible to members only."
            />
            {started && (
              <Secret
                label="Your last payment"
                reveal={paidInFull.reveal}
                onDecrypt={() => paidInFull.decrypt(paidHandle.data, circle)}
                render={(v) => (v ? <strong className="ok-text">paid in full</strong> : <strong className="error-text">short</strong>)}
                hint="Only you can see this. A short payment looks the same as a full one to everyone else."
              />
            )}
          </div>
        )}

        {running && (
          <p className="deadline">
            Round {round + 1}: pot goes to <strong>{short(members[round])}</strong>
            {same(members[round], account) && ' (you)'} · {contributedThisRound}/{members.length} paid ·{' '}
            {clockReady ? countdown(secondsLeft) : "…"}
          </p>
        )}

        <h3>Members (payout order)</h3>
        <ol className="members">
          {payoutOrder.map((m, i) => (
            <li key={m} className={running && i === round ? 'current' : ''}>
              <span>
                {short(m)} {same(m, account) && <span className="pill">you</span>}
                {same(m, organizer) && <span className="pill">organizer</span>}
              </span>
              <span className="muted small">
                {i < round || finished
                  ? nobodyPaidIn(i)
                    ? 'no one paid · empty pot'
                    : skippedBeforeTurn(i)
                      ? 'missed a payment · pot returned to payers'
                      : 'had their turn'
                  : running && i === round
                    ? 'receives this round'
                    : ''}
                {running && (paidThisRound.data?.[i]?.result ? ' · ✓ contributed' : ' · not yet')}
              </span>
            </li>
          ))}
        </ol>

        <div className="row">
          {!started && !isMember && maxMisses === NO_CHECK && (
            <button onClick={() => write('Joining circle', 'join')} disabled={tx.busy}>
              Join circle
            </button>
          )}
          {!started && !isMember && maxMisses !== NO_CHECK && !alreadyRequested && (
            <button onClick={() => write('Requesting to join', 'requestToJoin')} disabled={tx.busy}>
              Ask to join (shares one Passport bit with the organizer)
            </button>
          )}
          {!started && !isMember && alreadyRequested && <span className="pill">Request sent, waiting for the organizer</span>}
          {!started && isOrganizer && (
            <button onClick={() => write('Starting circle', 'start')} disabled={tx.busy || members.length < 2}>
              Start circle{members.length < 2 ? ' (needs 2+ members)' : ''}
            </button>
          )}
          {running && isMember && !iContributed && (
            <button onClick={() => write('Contributing', 'contribute')} disabled={tx.busy || secondsLeft <= 0}>
              Contribute this round
            </button>
          )}
          {running && isMember && iContributed && <span className="pill ok">✓ You contributed this round</span>}
          {canClose && (
            <button onClick={() => write('Paying out the pot', 'closeRound')} disabled={tx.busy}>
              Pay out round {round + 1}
            </button>
          )}
        </div>
        {running && isMember && !iContributed && (
          <p className="muted small">
            Make sure you allowed QuietCircle to collect contributions in Your wallet. If your balance is short, the
            payment goes through as zero and only you can tell.
          </p>
        )}
        <TxStatus state={tx.state} />
      </Card>

      {isOrganizer && !started && maxMisses !== NO_CHECK && (
        <Card title="Join requests">
          {pending.length === 0 && <p className="muted">No pending requests.</p>}
          <ul className="applicants">
            {pending.map((a) => (
              <Applicant key={a} circle={circle} id={id} applicant={a} maxMisses={maxMisses} />
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}

function Applicant({ circle, id, applicant, maxMisses }: { circle: Address; id: bigint; applicant: Address; maxMisses: number }) {
  const tx = useTx();
  const { writeContractAsync } = useWriteContract();
  const check = useReveal<boolean>();
  const handle = useReadContract({ address: circle, abi: quietCircleAbi, functionName: 'joinCheck', args: [id, applicant] });

  return (
    <li>
      <span>{short(applicant)}</span>
      <Secret
        label={`Paid a round in full, missed ≤ ${maxMisses}?`}
        reveal={check.reveal}
        onDecrypt={() => check.decrypt(handle.data, circle)}
        render={(v) => (v ? <strong className="ok-text">yes</strong> : <strong className="error-text">no</strong>)}
      />
      <button
        onClick={() =>
          tx.run('Approving member', () =>
            writeContractAsync({ address: circle, abi: quietCircleAbi, functionName: 'approve', args: [id, applicant] }),
          )
        }
        disabled={tx.busy}
      >
        Approve
      </button>
      <TxStatus state={tx.state} />
    </li>
  );
}
