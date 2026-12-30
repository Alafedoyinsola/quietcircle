import { useState } from 'react';
import { useReadContract } from 'wagmi';

import { quietCircleAbi } from '../contracts/QuietCircle';
import { CHAIN, EXPLORER } from '../lib/config';
import {
  DEMO_CONTRIBUTION,
  DEMO_MEMBERS,
  DEMO_ORGANIZER,
  DEMO_STEPS,
  type DemoMember,
  demoState,
} from '../lib/demoModel';
import { short } from '../lib/format';
import { Card } from './ui';

type Viewer = 'Everyone' | DemoMember | 'Lender';
const VIEWERS: Viewer[] = ['Everyone', ...DEMO_MEMBERS, 'Lender'];

const NEXT = [
  'Start the circle',
  'Round 1: everyone pays in',
  'Pay out round 1',
  'Round 2: everyone pays in',
  'Pay out round 2',
  'Round 3: everyone pays in',
  'Pay out round 3',
  'Show a lender the Credit Passport',
];

const STORY = [
  `Amina set up a circle and Chidi and Bola joined. Each round everyone pays in ${DEMO_CONTRIBUTION} dUSD and one member takes the pot.`,
  'The circle is running. Amina organizes it, so Amina is paid last and cannot take the first pot and leave.',
  'Everyone pressed Contribute. That part is public. The amounts are not.',
  "Chidi got the first pot. Look as Chidi to see the balance go up, then as Everyone: it's just a locked value.",
  'Everyone pressed Contribute again, but one of them did not have enough. Can you tell who? Look as each member.',
  "Bola had paid short, so Bola got no pot, and Amina's and Chidi's payments came back to them. They can see their own refund. Outsiders just see a round that closed.",
  'Last round. Bola is still short, and still the only one who can see it.',
  'Amina paid every round in full and got the last pot. The circle is finished, and each member has a private record.',
  'Amina and Bola each shared one answer with a lender: "have you missed 0 rounds?" Look as the Lender: a yes and a no. No amounts, no counts, no history.',
];

const Locked = () => <span className="lock">🔒 encrypted</span>;

/** A whole circle, played in the browser. The rules are checked against the contracts in test/DemoModel.ts. */
export function Demo() {
  const [step, setStep] = useState(0);
  const [viewer, setViewer] = useState<Viewer>('Everyone');
  const s = demoState(step);
  const started = step > 0;
  const finished = s.round === DEMO_MEMBERS.length;
  const isMember = (DEMO_MEMBERS as readonly string[]).includes(viewer);
  const status = !started ? 'Open to join' : finished ? 'Finished' : `Round ${s.round + 1} of ${DEMO_MEMBERS.length}`;

  return (
    <Card title="Try it: no wallet needed" aside={<span className="pill">{status}</span>}>
      <p className="muted small">
        This is a simulation in your browser with made-up people, using the same rules as a circle
        without deposits. The app on
        testnet does this with real encryption.
      </p>

      <p className="demo-story" aria-live="polite">
        {STORY[step]}
      </p>
      <div className="row">
        {step < DEMO_STEPS.length ? (
          <button onClick={() => setStep(step + 1)}>{NEXT[step]}</button>
        ) : (
          <button onClick={() => setStep(0)}>Start again</button>
        )}
        {step > 0 && (
          <button className="link" onClick={() => setStep(step - 1)}>
            ← Back
          </button>
        )}
        <span className="muted small">
          Step {step} of {DEMO_STEPS.length}
        </span>
      </div>

      <h3 id="demo-viewer">Who is looking?</h3>
      <div className="demo-viewers" role="group" aria-labelledby="demo-viewer">
        {VIEWERS.map((v) => (
          <button
            key={v}
            className={v === viewer ? 'active' : ''}
            aria-pressed={v === viewer}
            onClick={() => setViewer(v)}
          >
            {v}
          </button>
        ))}
      </div>

      <dl className="demo-facts">
        <div>
          <dt>Contribution per round</dt>
          <dd>{isMember ? <strong>{DEMO_CONTRIBUTION} dUSD</strong> : <Locked />}</dd>
        </div>
        <div>
          <dt>Pot right now</dt>
          <dd>{s.paidThisRound ? <Locked /> : <span className="muted">empty</span>}</dd>
        </div>
      </dl>

      <ol className="demo-members">
        {DEMO_MEMBERS.map((m, i) => {
          const mine = viewer === m;
          const paid = s.lastInFull[m];
          // Chidi keeps the record private; Amina and Bola chose to share one answer with the lender.
          const shared = s.passport !== null && m !== 'Chidi';
          return (
            <li key={m} className={started && !finished && i === s.round ? 'current' : ''}>
              <div className="demo-name">
                <strong>{m}</strong>
                {mine && <span className="pill">you</span>}
                {m === DEMO_ORGANIZER && <span className="pill">organizer</span>}
                <span className="muted small">
                  {[
                    started && i < s.round && 'had their turn',
                    started && i === s.round && 'receives this round',
                    started && !finished && (s.paidThisRound ? '✓ contributed' : 'not yet'),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </div>
              <dl className="demo-facts">
                <div>
                  <dt>Balance</dt>
                  <dd>{mine ? <strong>{s.balance[m]} dUSD</strong> : <Locked />}</dd>
                </div>
                <div>
                  <dt>Last payment</dt>
                  <dd>
                    {paid === null ? (
                      <span className="muted">none yet</span>
                    ) : !mine ? (
                      <Locked />
                    ) : paid ? (
                      <strong className="ok-text">paid in full</strong>
                    ) : (
                      <strong className="error-text">short</strong>
                    )}
                  </dd>
                </div>
                <div>
                  <dt>On-time rounds</dt>
                  <dd>{mine ? <strong>{s.onTime[m]}</strong> : <Locked />}</dd>
                </div>
                {shared && s.passport && (
                  <div>
                    <dt>Shared: missed 0 rounds?</dt>
                    <dd>
                      {!mine && viewer !== 'Lender' ? (
                        <Locked />
                      ) : s.passport[m] ? (
                        <strong className="ok-text">yes</strong>
                      ) : (
                        <strong className="error-text">no</strong>
                      )}
                    </dd>
                  </div>
                )}
              </dl>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}

/** A circle that was really played on testnet: finished, with a short payment nobody else can see. */
const REAL_CIRCLE = 1n;
/** The deployment it was played on: the one before deposits were added. */
const REAL_CONTRACT = '0xb146F808ADbc4E985D187DD312CD744C255621ED';

export function RealCircle() {
  const circle = REAL_CONTRACT;
  const info = useReadContract({
    address: circle,
    abi: quietCircleAbi,
    functionName: 'getCircle',
    args: [REAL_CIRCLE],
    chainId: CHAIN.id,
  });
  const contribution = useReadContract({
    address: circle,
    abi: quietCircleAbi,
    functionName: 'contributionOf',
    args: [REAL_CIRCLE],
    chainId: CHAIN.id,
  });
  const first = info.data?.[8][0];
  const lastPayment = useReadContract({
    address: circle,
    abi: quietCircleAbi,
    functionName: 'lastPaidInFull',
    args: first ? [REAL_CIRCLE, first] : undefined,
    chainId: CHAIN.id,
    query: { enabled: first !== undefined },
  });

  return (
    <Card title="A real circle, live from testnet">
      {!info.data ? (
        <p className="muted">{info.isError ? 'Could not reach the testnet. Try again in a moment.' : 'Loading…'}</p>
      ) : (
        <>
          <p className="muted small">
            Read from {CHAIN.name} just now, without a wallet. This is all anyone can see of a circle that was really
            played.
          </p>
          <dl className="demo-facts">
            <div>
              <dt>Name</dt>
              <dd>
                {info.data[0]} (circle #{String(REAL_CIRCLE)})
              </dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>{info.data[7] ? 'finished' : `round ${info.data[5] + 1} of ${info.data[8].length}`}</dd>
            </div>
            <div>
              <dt>Members</dt>
              <dd>{info.data[8].map(short).join(', ')}</dd>
            </div>
            <div>
              <dt>Contribution</dt>
              <dd className="handle">🔒 {contribution.data ? short(contribution.data) : '…'}</dd>
            </div>
            {first && (
              <div>
                <dt>Did {short(first)} pay in full?</dt>
                <dd className="handle">🔒 {lastPayment.data ? short(lastPayment.data) : '…'}</dd>
              </div>
            )}
          </dl>
          <p className="muted small">
            The 🔒 values are ciphertext references: the chain stores no readable amount.{' '}
            <a href={`${EXPLORER}/address/${circle}`} target="_blank" rel="noreferrer">
              Check on the explorer
            </a>
          </p>
        </>
      )}
    </Card>
  );
}
