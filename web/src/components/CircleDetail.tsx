import { useEffect, useRef, useState } from 'react';
import type { Address } from 'viem';
import { useBlock, useReadContract, useReadContracts, useWriteContract } from 'wagmi';

import { practiceMembersAbi } from '../contracts/PracticeMembers';
import { quietCircleAbi } from '../contracts/QuietCircle';
import { PRACTICE } from '../lib/config';
import { duration, fromUnits, short } from '../lib/format';
import { useIsOperator } from '../lib/useIsOperator';
import { useReveal } from '../lib/useReveal';
import { useTx } from '../lib/useTx';
import { MEMBER_GAS, NO_CHECK } from './Circles';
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

/** Two practice members make a three-round circle: enough to see every step without a long wait. */
const PRACTICE_COUNT = 2;
const MAX_MEMBERS = 12;
/**
 * The gas an encrypted operation needs changes a little from block to block, so a node's estimate can
 * come out just short and the transaction reverts. Set generous limits instead: unused gas is not
 * charged. Highest use in the tests, with deposits: join 1.6M, contribute 2.1M, adding 3 practice
 * members 6.2M, paying for them 7.5M, closing a round 4.1M with 4 members and 10.7M with 12.
 */
const PRACTICE_GAS = 10_000_000n;
const closeRoundGas = (members: number) => 2_500_000n + 1_000_000n * BigInt(members);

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
  const depositRounds =
    useReadContract({ address: circle, abi: quietCircleAbi, functionName: 'depositRounds', args: [id] }).data ?? 0;
  const hasDeposit = useReadContract({
    address: circle,
    abi: quietCircleAbi,
    functionName: 'hasDeposit',
    args: [id, account],
  }).data;
  const depositHandle = useReadContract({
    address: circle,
    abi: quietCircleAbi,
    functionName: 'depositOf',
    args: [id, account],
  });
  const deposit = useReveal<bigint>(depositHandle.data);
  const needsAllowance = !useIsOperator(account, circle) && depositRounds > 0;
  const practiceMembers = useReadContract({
    address: PRACTICE,
    abi: practiceMembersAbi,
    functionName: 'members',
    query: { enabled: PRACTICE !== undefined, staleTime: Infinity },
  });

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
  // The recipient of round i skipped more of rounds 0..i than a deposit covers (public), so that pot went
  // back to the payers. With fewer skips, only the recipient knows whether they got it.
  const forfeited = (i: number) =>
    Array.from({ length: i + 1 }, (_, r) => paidInClosedRound.data?.[r * members.length + i]?.result).filter(
      (paid) => paid === false,
    ).length > depositRounds;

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
  const cancelled = finished && !started;
  const secondsLeft = Number(deadline.data ?? 0n) - now;
  const iPaid = members.findIndex((m) => same(m, account));
  const iContributed = iPaid >= 0 && paidThisRound.data?.[iPaid]?.result === true;
  const canClose = running && (contributedThisRound === members.length || (clockReady && secondsLeft <= 0));
  const pending = (applicants.data ?? []).filter((a) => !members.some((m) => same(m, a)));
  const alreadyRequested = (applicants.data ?? []).some((a) => same(a, account));

  const isPractice = (m: Address) => (practiceMembers.data ?? []).some((p) => same(p, m));
  const hasPractice = members.some(isPractice);
  const canAddPractice =
    practiceMembers.data !== undefined &&
    isOrganizer &&
    !started &&
    !finished &&
    maxMisses === NO_CHECK &&
    !hasPractice &&
    members.length + PRACTICE_COUNT <= MAX_MEMBERS;
  const practiceOwes =
    running && isMember && members.some((m, i) => isPractice(m) && paidThisRound.data?.[i]?.result === false);

  const addPractice = () =>
    tx.run('Adding practice members', () =>
      writeContractAsync({
        address: PRACTICE!,
        abi: practiceMembersAbi,
        functionName: 'addTo',
        args: [id, PRACTICE_COUNT],
        gas: PRACTICE_GAS,
      }),
    );
  const payPractice = () =>
    tx.run('Practice members paying in', () =>
      writeContractAsync({
        address: PRACTICE!,
        abi: practiceMembersAbi,
        functionName: 'payRound',
        args: [id],
        gas: PRACTICE_GAS,
      }),
    );

  const write = (label: string, functionName:
    'join' | 'requestToJoin' | 'leave' | 'start' | 'contribute' | 'closeRound' | 'withdrawDeposit') =>
    tx.run(label, () =>
      writeContractAsync({
        address: circle,
        abi: quietCircleAbi,
        functionName,
        args: [id],
        gas: functionName === 'closeRound' ? closeRoundGas(members.length) : functionName === 'start' ? undefined : MEMBER_GAS,
      }),
    );

  return (
    <>
      <button className="link back" onClick={onBack}>
        ← All circles
      </button>
      <Card
        title={name}
        aside={
          <span className="pill">
            {cancelled ? 'Cancelled' : finished ? 'Finished' : running ? `Round ${round + 1} of ${members.length}` : 'Open to join'}
          </span>
        }
      >
        <p className="muted small">
          Circle #{String(id)} · organizer {short(organizer)} · every {duration(roundDuration)} ·{' '}
          {maxMisses === NO_CHECK ? 'anyone can join' : `Credit Passport required: ≤ ${maxMisses} missed rounds`} ·{' '}
          {depositRounds === 0 ? 'no deposit' : `deposit: ${depositRounds} round${depositRounds === 1 ? '' : 's'}`}
        </p>

        {(isMember || hasDeposit) && (
          <div className="secrets">
            {isMember && (
              <Secret
                label="Contribution per round"
                reveal={contribution.reveal}
                onDecrypt={() => contribution.decrypt(contributionHandle.data, circle)}
                render={(v) => <strong>{fromUnits(v)} dUSD</strong>}
                hint="Visible to members only."
              />
            )}
            {hasDeposit && (
              <Secret
                label="Your deposit"
                reveal={deposit.reveal}
                onDecrypt={() => deposit.decrypt(depositHandle.data, circle)}
                render={(v) => <strong>{fromUnits(v)} dUSD left</strong>}
                hint={
                  started
                    ? 'Only you can see this. It covers rounds you skip or pay short.'
                    : 'Only you can see this. If it shows 0, your balance was too low and you cannot win a pot: leave, top up and join again.'
                }
              />
            )}
            {started && isMember && (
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
                {isPractice(m) && <span className="pill">practice</span>}
              </span>
              <span className="muted small">
                {i < round || finished
                  ? nobodyPaidIn(i)
                    ? depositRounds > 0
                      ? 'no one paid · deposits used'
                      : 'no one paid · empty pot'
                    : forfeited(i)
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
          {!started && !finished && !isMember && maxMisses === NO_CHECK && (
            <button onClick={() => write('Joining circle', 'join')} disabled={tx.busy || needsAllowance}>
              Join circle{depositRounds > 0 && ' and lock the deposit'}
            </button>
          )}
          {!started && !finished && !isMember && maxMisses !== NO_CHECK && !alreadyRequested && (
            <button onClick={() => write('Requesting to join', 'requestToJoin')} disabled={tx.busy || needsAllowance}>
              Ask to join (shares one Passport bit with the organizer)
            </button>
          )}
          {!started && !finished && !isMember && alreadyRequested && (
            <span className="pill">Request sent, waiting for the organizer</span>
          )}
          {canAddPractice && (
            <button onClick={addPractice} disabled={tx.busy}>
              Add {PRACTICE_COUNT} practice members
            </button>
          )}
          {!started && !finished && isOrganizer && (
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
          {practiceOwes && (
            <button onClick={payPractice} disabled={tx.busy || secondsLeft <= 0}>
              Practice members pay in
            </button>
          )}
          {canClose && (
            <button onClick={() => write('Paying out the pot', 'closeRound')} disabled={tx.busy}>
              Pay out round {round + 1}
            </button>
          )}
          {finished && started && isMember && hasDeposit && (
            <button onClick={() => write('Withdrawing your deposit', 'withdrawDeposit')} disabled={tx.busy}>
              Take back your deposit
            </button>
          )}
          {((!started && isMember) || (!isMember && alreadyRequested)) && (
            <button className="link" onClick={() => write('Leaving', 'leave')} disabled={tx.busy}>
              {isMember
                ? isOrganizer
                  ? 'Cancel this circle'
                  : 'Leave this circle'
                : 'Withdraw your request'}
              {hasDeposit && ' and take back the deposit'}
            </button>
          )}
        </div>
        {!started && !finished && !isMember && !alreadyRequested && needsAllowance && (
          <p className="muted small">
            Joining locks a deposit. First allow QuietCircle to collect contributions, in Your wallet.
          </p>
        )}
        {canAddPractice && (
          <p className="muted small">
            Trying it alone? Practice members are simulated: contracts on the testnet that join, pay in and take their turn,
            so you can finish a whole circle with one wallet. They pay in full up to 1,000 dUSD per round.
          </p>
        )}
        {running && isMember && !iContributed && (
          <p className="muted small">
            Make sure you allowed QuietCircle to collect contributions in Your wallet. If your balance is short, the
            payment goes through as zero{depositRounds > 0 && ', your deposit covers it if it can,'} and only you can tell.
          </p>
        )}
        <TxStatus state={tx.state} />
      </Card>

      {isOrganizer && !started && !finished && maxMisses !== NO_CHECK && (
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
