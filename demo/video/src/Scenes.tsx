import React from 'react';
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from 'remotion';

import { CircleDiagram, type Member } from './CircleDiagram';
import {
  Appear,
  Between,
  BrowserWindow,
  C,
  Callout,
  Check,
  CipherChip,
  DayBackground,
  Eye,
  FONT,
  H1,
  Lock,
  MONO,
  NightBackground,
  P,
  Pill,
  type Rect,
  Reveal,
  shotOn,
  Spot,
  useAt,
  useIn,
  WIDE,
} from './lib';
import { RECTS } from './rects';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

const FRIENDS: Member[] = [
  { name: 'Ada', color: '#0f766e' },
  { name: 'Tunde', color: '#b45309' },
  { name: 'Kemi', color: '#7c3aed' },
  { name: 'Chidi', color: '#2563eb' },
  { name: 'Ngozi', color: '#be185d' },
];

/** The right end of a secret row, where the app shows "encrypted  Decrypt". */
const valueBox = (r: Rect): Rect => [r[0] + r[2] - 330, r[1] + 8, 318, 56];

/** Says plainly how the app screens were made. */
const Source: React.FC<{ children?: string }> = ({ children }) => (
  <div style={{ position: 'absolute', right: 48, top: 16, fontFamily: FONT, fontWeight: 500, fontSize: 21, color: C.muted }}>
    {children ?? 'Recorded on a local copy of BNB testnet. Decrypted values are animated.'}
  </div>
);

// ---------------------------------------------------------------------------
// 1. Hook: the lender's view, then the title
// ---------------------------------------------------------------------------
const Struck: React.FC<{ at: number; children: React.ReactNode }> = ({ at, children }) => {
  const frame = useCurrentFrame();
  const s = interpolate(frame, [at + 6, at + 18], [0, 1], clamp);
  return (
    <Appear at={at} from="scale">
      <div style={{ position: 'relative' }}>
        <Pill size={30} color={C.muted}>
          {children}
        </Pill>
        <div style={{ position: 'absolute', left: 10, right: 10, top: '50%', height: 6, borderRadius: 3, background: C.bad, scale: `${s} 1`, transformOrigin: 'left' }} />
      </div>
    </Appear>
  );
};

export const Hook: React.FC = () => {
  const at = useAt();
  const r = RECTS.lender;
  const title = at('QuietCircle');
  return (
    <AbsoluteFill>
      <DayBackground />
      <Between from={0} to={title - 6}>
        <BrowserWindow src="lender.png" shots={[{ at: 0, ...WIDE }, shotOn(10, r.card, 1.5)]}>
          <Spot rect={r.proof} at={at('one thing')} pad={4} />
          <Reveal box={valueBox(r.proof)} at={at('yes')} value="yes" />
        </BrowserWindow>
        <Callout at={4} x={250} y={170} size={38}>
          <Eye size={40} color={C.accent} /> What a lender sees
        </Callout>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 872, display: 'flex', justifyContent: 'center', gap: 24 }}>
          <Struck at={at('how much')}>how much I save</Struck>
          <Struck at={at('who with')}>who with</Struck>
          <Struck at={at('what I earn')}>what I earn</Struck>
        </div>
        <Source />
      </Between>
      <Between from={title}>
        <NightBackground />
        <div style={{ position: 'absolute', left: 130, top: 270, width: 860 }}>
          <Appear at={title}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 28 }}>
              <div style={{ width: 92, height: 92, borderRadius: 99, border: `12px solid ${C.glow}` }} />
              <H1 size={118}>QuietCircle</H1>
            </div>
          </Appear>
          <Appear at={at('private savings')} style={{ marginTop: 40 }}>
            <H1 size={64} style={{ letterSpacing: -1 }}>
              Private savings circles
              <br />
              on <span style={{ color: C.gold }}>BNB Chain</span>
            </H1>
          </Appear>
          <Appear at={at('credit record')} style={{ marginTop: 40 }} from="scale">
            <Pill dark size={36}>
              <Lock size={34} color={C.glow} /> and a credit record only you can read
            </Pill>
          </Appear>
        </div>
        <CircleDiagram
          cx={1410}
          cy={470}
          r={280}
          members={FRIENDS}
          dark
          appearAt={title}
          coinsAt={at('savings circles')}
          encryptAt={at('savings circles') + 20}
          potToAt={at('credit record')}
          potTo={0}
        />
      </Between>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// 2. The problem
// ---------------------------------------------------------------------------
const Region: React.FC<{ at: number; name: string; where: string }> = ({ at, name, where }) => (
  <Appear at={at} from="scale">
    <div
      style={{
        width: 470,
        padding: '34px 36px',
        borderRadius: 28,
        background: 'rgba(255,255,255,0.06)',
        border: '2px solid rgba(94,234,212,0.3)',
      }}
    >
      <H1 size={62} color={C.gold}>
        {name}
      </H1>
      <P size={36} style={{ marginTop: 10 }}>
        {where}
      </P>
    </div>
  </Appear>
);

const LedgerRow: React.FC<{ who: string; what: string; amount: string; at: number; hot: number }> = ({ who, what, amount, at, hot }) => {
  const h = useIn(hot);
  return (
    <Appear at={at} from="left">
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 30,
          padding: '22px 30px',
          borderRadius: 18,
          background: `rgba(180,35,24,${0.08 + 0.32 * h})`,
          border: `2px solid rgba(248,113,113,${0.2 + 0.6 * h})`,
          fontFamily: FONT,
          fontSize: 38,
          color: '#fff',
        }}
      >
        <span style={{ fontFamily: MONO, fontSize: 30, opacity: 0.8, width: 230 }}>{who}</span>
        <span style={{ flex: 1, fontWeight: 600 }}>{what}</span>
        <span style={{ fontWeight: 800, color: '#fecaca' }}>{amount}</span>
      </div>
    </Appear>
  );
};

export const Problem: React.FC = () => {
  const at = useAt();
  const frame = useCurrentFrame();
  const vanish = interpolate(frame, [at('vanish'), at('vanish') + 20], [1, 0], clamp);
  const chain = at('Put it on');
  return (
    <AbsoluteFill>
      <NightBackground />
      <Between from={0} to={at('But') - 6}>
        <div style={{ position: 'absolute', left: 130, top: 150 }}>
          <Appear at={0}>
            <H1 size={88}>
              <span style={{ color: C.glow }}>Hundreds of millions</span> of people
              <br />
              save in circles
            </H1>
          </Appear>
          <div style={{ display: 'flex', gap: 34, marginTop: 70 }}>
            <Region at={at('ajo')} name="Ajo · Esusu" where="West Africa" />
            <Region at={at('tandas')} name="Tandas" where="Latin America" />
            <Region at={at('chit funds')} name="Chit funds" where="India" />
          </div>
          <Appear at={at('Everyone pays')} style={{ marginTop: 56 }}>
            <P size={40}>Everyone pays in each round. One member takes the whole pot.</P>
          </Appear>
        </div>
      </Between>

      <Between from={at('But')} to={chain - 6}>
        <div style={{ position: 'absolute', left: 130, top: 170 }}>
          <Appear at={at('But')}>
            <H1 size={96}>
              But they run on <span style={{ color: C.gold }}>trust</span>.
            </H1>
          </Appear>
          <div style={{ display: 'flex', gap: 40, marginTop: 80 }}>
            <Appear at={at('early pot')} from="scale">
              <div style={{ width: 760, padding: 44, borderRadius: 30, background: 'rgba(180,35,24,0.18)', border: '2px solid rgba(248,113,113,0.5)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 26 }}>
                  <div
                    style={{
                      flex: 'none',
                      width: 110,
                      height: 110,
                      borderRadius: 99,
                      background: C.gold,
                      opacity: 0.2 + 0.8 * vanish,
                      scale: String(0.6 + 0.4 * vanish),
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontFamily: FONT,
                      fontWeight: 800,
                      fontSize: 34,
                      color: '#4a3605',
                    }}
                  >
                    POT
                  </div>
                  <H1 size={50}>Someone takes an early pot and vanishes</H1>
                </div>
              </div>
            </Appear>
            <Appear at={at('years')} from="scale">
              <div style={{ width: 760, padding: 44, borderRadius: 30, background: 'rgba(255,255,255,0.06)', border: '2px solid rgba(94,234,212,0.3)' }}>
                <H1 size={50}>Years of paying on time</H1>
                <P size={36} style={{ marginTop: 14 }}>
                  …leave no record to show a lender, a landlord or a new group.
                </P>
              </div>
            </Appear>
          </div>
        </div>
      </Between>

      <Between from={chain}>
        <div style={{ position: 'absolute', left: 130, top: 130, width: 1660 }}>
          <Appear at={chain}>
            <H1 size={78}>
              On a normal blockchain,
              <br />
              <span style={{ color: '#fca5a5' }}>the whole world sees your money.</span>
            </H1>
          </Appear>
          <div style={{ display: 'grid', gap: 18, marginTop: 70 }}>
            <LedgerRow at={at('normal')} hot={at('whole world')} who="Member 1" what="paid in" amount="100 USD" />
            <LedgerRow at={at('normal') + 6} hot={at('whole world') + 8} who="Member 2" what="paid in · SHORT" amount="0 USD" />
            <LedgerRow at={at('normal') + 12} hot={at('whole world') + 16} who="Member 3" what="received the pot" amount="500 USD" />
          </div>
        </div>
      </Between>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// 3. The demo on the front page: no wallet needed
// ---------------------------------------------------------------------------
const Op: React.FC<{ at: number; left: React.ReactNode; result: React.ReactNode; title: string }> = ({ at, left, result, title }) => (
  <Appear at={at} from="up">
    <div style={{ width: 540, height: 300, padding: 32, borderRadius: 28, background: 'rgba(255,255,255,0.06)', border: '2px solid rgba(94,234,212,0.3)' }}>
      <P size={30} color={C.glow} style={{ fontWeight: 700, letterSpacing: 2, textTransform: 'uppercase' }}>
        {title}
      </P>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 24 }}>{left}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 18 }}>
        <span style={{ fontFamily: FONT, fontSize: 40, color: '#fff', fontWeight: 800 }}>→</span>
        {result}
      </div>
    </div>
  </Appear>
);

export const TryIt: React.FC = () => {
  const at = useAt();
  const r = RECTS['demo-everyone'];
  const bola = at('Only Bola');
  const zama = at("Zama's");
  const stamp = useIn(at('without ever'), 12);
  const people = [r.chidi[0], r.chidi[1], r.chidi[2], r.amina[1] + r.amina[3] - r.chidi[1]] as const;
  return (
    <AbsoluteFill>
      <DayBackground />
      <Between from={0} to={bola - 8}>
        <BrowserWindow
          src="demo-everyone.png"
          shots={[
            { at: 0, ...WIDE },
            shotOn(at('someone'), [180, 40, 1020, 580], 1.35),
            shotOn(at('Everyone sees'), [180, 300, 1020, 690], 1.35),
          ]}
        >
          <Spot rect={r.story} at={at('someone')} out={at('Everyone sees')} pad={6} />
          <Spot rect={people} at={at('Everyone sees')} label="Everyone sees: contributed. Amounts stay locked." pad={6} />
        </BrowserWindow>
        <Callout at={at('right now')} out={at('someone')} x={1180} y={180} size={40}>
          <Check size={40} /> No wallet needed
        </Callout>
        <Source>The front-page demo: a simulation with made-up people</Source>
      </Between>
      <Between from={bola} to={zama - 6}>
        <BrowserWindow src="demo-bola.png" shots={[shotOn(bola, [180, 300, 1020, 690], 1.35), shotOn(bola + 8, r.bola, 1.7)]}>
          <Spot rect={r.bola} at={bola + 10} label="Looking as Bola: paid short" pad={6} />
        </BrowserWindow>
        <Source>The front-page demo: a simulation with made-up people</Source>
      </Between>
      <Between from={zama}>
        <NightBackground />
        <div style={{ position: 'absolute', left: 130, top: 170, width: 1660 }}>
          <Appear at={zama}>
            <H1 size={72}>
              <span style={{ color: C.glow }}>Zama FHE</span>: the contract computes
              <br />
              on encrypted numbers
            </H1>
          </Appear>
          <div style={{ display: 'flex', gap: 30, marginTop: 70 }}>
            <Op
              at={at('checks')}
              title="Check"
              left={
                <>
                  <CipherChip seed="c1" dark fontSize={19} />
                  <span style={{ color: '#fff', fontFamily: FONT, fontSize: 34, fontWeight: 800 }}>=</span>
                  <CipherChip seed="c2" dark fontSize={19} />
                </>
              }
              result={<CipherChip seed="c3" dark fontSize={26} />}
            />
            <Op
              at={at('checks') + 8}
              title="Add"
              left={
                <>
                  <CipherChip seed="a1" dark fontSize={19} />
                  <span style={{ color: '#fff', fontFamily: FONT, fontSize: 34, fontWeight: 800 }}>+</span>
                  <CipherChip seed="a2" dark fontSize={19} />
                </>
              }
              result={<CipherChip seed="a3" dark fontSize={26} />}
            />
            <Op
              at={at('moves')}
              title="Move"
              left={<CipherChip seed="t1" dark fontSize={26} />}
              result={
                <Pill dark size={28}>
                  next member
                </Pill>
              }
            />
          </div>
        </div>
        <div
          style={{
            position: 'absolute',
            left: 960,
            translate: '-50% 0px',
            top: 815,
            rotate: `${-8 + 4 * (1 - stamp)}deg`,
            scale: String(1.6 - 0.6 * Math.min(stamp, 1)),
            opacity: Math.min(stamp, 1),
            padding: '18px 34px',
            border: `6px solid ${C.gold}`,
            borderRadius: 18,
            fontFamily: FONT,
            fontWeight: 800,
            fontSize: 54,
            color: C.gold,
            letterSpacing: 3,
            textTransform: 'uppercase',
            background: 'rgba(10,31,29,0.85)',
          }}
        >
          Never decrypted
        </div>
      </Between>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// 4. A real circle, with a deposit and practice members
// ---------------------------------------------------------------------------
export const RealCircle: React.FC = () => {
  const at = useAt();
  const form = RECTS.create;
  const ready = RECTS['circle-ready'];
  const toReady = at('A circle needs');
  const practice = [ready.members[0], ready.members[1], ready.members[2], Math.round((ready.members[3] * 2) / 3)] as const;
  return (
    <AbsoluteFill>
      <DayBackground />
      <Between from={0} to={toReady - 6}>
        <BrowserWindow
          src="create.png"
          shots={[{ at: 0, ...WIDE }, shotOn(at('contribution'), form.contribution, 1.6), shotOn(at('I ask'), form.deposit, 1.6)]}
        >
          <Spot rect={form.contribution} at={at('contribution')} out={at('I ask')} label="100 dUSD per round" pad={6} />
          <Spot rect={form.deposit} at={at('I ask')} label="New: a deposit from everyone" pad={6} />
        </BrowserWindow>
        <Appear at={at('encrypted in my browser')} out={at('I ask')} from="right" style={{ position: 'absolute', right: 230, top: 690 }}>
          <div style={{ padding: 30, borderRadius: 28, background: C.night, boxShadow: '0 30px 80px rgba(0,0,0,0.35)' }}>
            <P size={28} color={C.glow} style={{ fontWeight: 700, letterSpacing: 2, textTransform: 'uppercase' }}>
              In your browser, before sending
            </P>
            <div style={{ display: 'flex', alignItems: 'center', gap: 18, marginTop: 16 }}>
              <Pill size={32}>100</Pill>
              <span style={{ fontFamily: FONT, fontSize: 44, color: '#fff', fontWeight: 800 }}>→</span>
              <CipherChip seed="contrib" dark fontSize={32} />
            </div>
          </div>
        </Appear>
        <Callout at={at('stays encrypted')} x={1130} y={770} size={34}>
          <Lock size={34} /> The amount stays encrypted
        </Callout>
        <Source />
      </Between>
      <Between from={toReady}>
        <BrowserWindow
          src="circle-ready.png"
          shots={[{ at: toReady, ...WIDE }, shotOn(at('practice'), ready.members, 1.4)]}
          enterAt={toReady}
        >
          <Spot rect={practice} at={at('practice')} label="Practice members: simulated, for testing" pad={6} />
        </BrowserWindow>
        <Source />
      </Between>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// 5. Someone misses a payment
// ---------------------------------------------------------------------------
const Fact: React.FC<{ at: number; icon: React.ReactNode; title: string; text: string }> = ({ at, icon, title, text }) => (
  <Appear at={at} from="left">
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 32,
        width: 1500,
        padding: '34px 42px',
        borderRadius: 28,
        background: C.card,
        border: `2px solid ${C.line}`,
        boxShadow: '0 18px 50px rgba(20,40,36,0.12)',
      }}
    >
      <div style={{ flex: 'none' }}>{icon}</div>
      <div>
        <H1 size={50} color={C.ink} style={{ letterSpacing: -1 }}>
          {title}
        </H1>
        <P size={34} color={C.muted} style={{ marginTop: 8 }}>
          {text}
        </P>
      </div>
    </div>
  </Appear>
);

const Sum: React.FC<{ at: number; label: string; value: string; color?: string }> = ({ at, label, value, color = '#fff' }) => (
  <Appear at={at} from="left" style={{ display: 'flex', justifyContent: 'space-between', width: 1100, padding: '14px 0' }}>
    <P size={46}>{label}</P>
    <H1 size={54} color={color}>
      {value}
    </H1>
  </Appear>
);

export const Missed: React.FC = () => {
  const at = useAt();
  const low = RECTS['missed-low'];
  const covered = RECTS.covered;
  const fills = at('my deposit');
  const facts = at('If I had');
  const run = at('Ask for');
  return (
    <AbsoluteFill>
      <DayBackground />
      <Between from={0} to={fills - 6}>
        <BrowserWindow src="missed-low.png" shots={[{ at: 0, ...WIDE }, shotOn(8, [180, 20, 1020, 480], 1.45)]}>
          <Spot rect={low.me} at={at('miss')} out={at('deadline')} label="I have not paid" labelSide="bottom" pad={4} />
          <Spot rect={low.deadline} at={at('deadline')} label="Deadline passed" labelSide="bottom" pad={4} />
        </BrowserWindow>
        <Source />
      </Between>
      <Between from={fills} to={facts - 6}>
        <BrowserWindow src="covered.png" shots={[{ at: fills, ...WIDE }, shotOn(fills + 4, covered.deposit, 1.5)]} enterAt={fills - 10}>
          <Spot rect={covered.deposit} at={fills + 6} label="My deposit paid for me" pad={4} />
          <Reveal box={valueBox(covered.deposit)} at={at('fills')} value="0 dUSD left" />
        </BrowserWindow>
        <Callout at={at('full pot')} x={1080} y={790} size={38}>
          <Check size={40} /> The next person gets a full pot
        </Callout>
        <Source />
      </Between>
      <Between from={facts} to={run - 6}>
        <div style={{ position: 'absolute', left: 210, top: 150, display: 'grid', gap: 34 }}>
          <Fact at={facts} icon={<Lock size={84} />} title="Paid short? Nobody else can tell" text="The same encrypted steps run either way." />
          <Fact
            at={at('my record')}
            icon={<Lock size={84} color={C.gold} />}
            title="Still a miss on my record"
            text="The deposit protects the group. It does not buy a clean record."
          />
          <Fact
            at={at('deposit runs out')}
            icon={
              <div
                style={{
                  width: 84,
                  height: 84,
                  borderRadius: 99,
                  background: C.bad,
                  color: '#fff',
                  fontFamily: FONT,
                  fontWeight: 800,
                  fontSize: 50,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                !
              </div>
            }
            title="Deposit used up? Miss again, lose your pot"
            text="That round's payments go back to the people who paid."
          />
        </div>
      </Between>
      <Between from={run}>
        <NightBackground />
        <div style={{ position: 'absolute', left: 130, top: 130 }}>
          <Appear at={run}>
            <H1 size={76}>
              Take the first pot and run?
              <br />
              <span style={{ color: C.gold }}>You gain nothing.</span>
            </H1>
            <P size={34} style={{ marginTop: 18 }}>
              3 members, 100 dUSD a round, a deposit for both later rounds
            </P>
          </Appear>
          <div style={{ marginTop: 40 }}>
            <Sum at={at('every later')} label="Deposit locked" value="−200" color="#fca5a5" />
            <Sum at={at('every later') + 10} label="First payment" value="−100" color="#fca5a5" />
            <Sum at={at('first pot')} label="First pot" value="+300" color={C.glow} />
            <div style={{ height: 3, width: 1100, background: 'rgba(255,255,255,0.3)', margin: '12px 0' }} />
            <Sum at={at('gains nothing')} label="Gain from running away" value="0" color={C.gold} />
          </div>
        </div>
      </Between>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// 6. Credit Passport
// ---------------------------------------------------------------------------
export const Passport: React.FC = () => {
  const at = useAt();
  const p = RECTS.passport;
  const share = at('I choose');
  const require = at('A new circle');
  const close = at('That is');
  return (
    <AbsoluteFill>
      <DayBackground />
      <Between from={0} to={share - 6}>
        <BrowserWindow src="passport.png" shots={[{ at: 0, ...WIDE }, shotOn(8, p.card, 1.45)]}>
          <Spot rect={p.onTime} at={at('adds one')} label="+1 for every full, on-time payment" labelSide="bottom" pad={4} />
          <Reveal box={valueBox(p.onTime)} at={at('only I can read')} value="3 of 3" />
        </BrowserWindow>
        <Source />
      </Between>
      <Between from={share} to={require - 6}>
        <BrowserWindow src="share.png" shots={[{ at: share, ...WIDE }, shotOn(share + 6, RECTS.share.card, 1.45)]} enterAt={share - 10}>
          <Spot rect={RECTS.share.card} at={share + 8} pad={2} />
        </BrowserWindow>
        <Callout at={at('single yes')} x={1090} y={780} size={42}>
          <Lock size={42} /> One answer: yes or no
        </Callout>
        <Source />
      </Between>
      <Between from={require} to={close - 6}>
        <BrowserWindow
          src="create-passport.png"
          shots={[{ at: require, ...WIDE }, shotOn(require + 6, RECTS['create-passport'].check, 1.5)]}
          enterAt={require - 10}
        >
          <Spot rect={RECTS['create-passport'].check} at={require + 8} label="A circle can require it" pad={6} />
        </BrowserWindow>
        <Source />
      </Between>
      <Between from={close}>
        <NightBackground />
        <div style={{ position: 'absolute', left: 130, top: 320, width: 1600 }}>
          <Appear at={close}>
            <H1 size={104}>
              Your good name <span style={{ color: C.glow }}>travels</span>.
            </H1>
          </Appear>
          <Appear at={at('without your history')} style={{ marginTop: 30 }}>
            <H1 size={104}>
              Your history <span style={{ color: C.gold }}>does not</span>.
            </H1>
          </Appear>
        </div>
      </Between>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// 7. Built with, and close
// ---------------------------------------------------------------------------
export const Close: React.FC = () => {
  const at = useAt();
  const end = at('QuietCircle');
  const card = useIn(end);
  return (
    <AbsoluteFill>
      <NightBackground />
      <Between from={0} to={end - 6}>
        <div style={{ position: 'absolute', left: 130, top: 140, width: 900 }}>
          <Appear at={0}>
            <H1 size={64}>Built with</H1>
          </Appear>
          <div style={{ display: 'grid', gap: 20, marginTop: 34, justifyItems: 'start' }}>
            <Appear at={at("Zama's")} from="left">
              <Pill dark size={36}>
                <Lock size={36} color={C.glow} /> Zama FHEVM
              </Pill>
            </Appear>
            <Appear at={at('OpenZeppelin')} from="left">
              <Pill dark size={36}>
                OpenZeppelin Confidential Contracts · ERC-7984
              </Pill>
            </Appear>
            <Appear at={at('OpenZeppelin') + 12} from="left">
              <Pill dark size={36} color={C.gold}>
                BNB Smart Chain testnet
              </Pill>
            </Appear>
          </div>
          <div style={{ display: 'grid', gap: 18, marginTop: 60 }}>
            {[
              ['thirty-two', '32 contract tests passing'],
              ['no backend', 'No backend, no API keys'],
              ['open source', 'Open source on GitHub'],
              ['live on', 'Live on BNB testnet today'],
            ].map(([w, text]) => (
              <Appear key={w} at={at(w)} from="left" style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
                <Check size={44} />
                <P size={38} color="#fff" style={{ fontWeight: 600 }}>
                  {text}
                </P>
              </Appear>
            ))}
          </div>
        </div>
        <Appear at={at('thirty-two')} from="right" style={{ position: 'absolute', left: 1090, top: 330 }}>
          <div style={{ width: 740, borderRadius: 18, overflow: 'hidden', boxShadow: '0 40px 90px rgba(0,0,0,0.45)', rotate: '-2deg', border: '2px solid rgba(255,255,255,0.2)' }}>
            <Img src={staticFile('shots/github.png')} style={{ width: 740, display: 'block' }} />
          </div>
        </Appear>
      </Between>
      <Between from={end}>
        <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', flexDirection: 'column', gap: 30 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 34, scale: String(0.85 + 0.15 * Math.min(card, 1)) }}>
            <div style={{ width: 130, height: 130, borderRadius: 99, border: `16px solid ${C.glow}` }} />
            <H1 size={150}>QuietCircle</H1>
          </div>
          <Appear at={at('Save')}>
            <H1 size={70} color={C.gold} style={{ textAlign: 'center' }}>
              Save together. Stay private.
            </H1>
          </Appear>
          <Appear at={at('Save') + 10} style={{ marginTop: 30, textAlign: 'center' }}>
            <P size={36} color="#fff" style={{ fontFamily: MONO }}>
              alafedoyinsola.github.io/quietcircle
            </P>
            <P size={36} color="rgba(255,255,255,0.7)" style={{ fontFamily: MONO, marginTop: 8 }}>
              github.com/Alafedoyinsola/quietcircle
            </P>
          </Appear>
        </AbsoluteFill>
      </Between>
    </AbsoluteFill>
  );
};
