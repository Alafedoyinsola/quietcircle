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
  Reveal,
  shotOn,
  Spot,
  useAt,
  useIn,
  WIDE,
} from './lib';
import { RECTS } from './rects';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

// Real values read from BNB Smart Chain testnet (circle #1's contribution handle).
const CONTRIBUTION_HANDLE = '0x3c5b511a77d9aa81d9d8b4d208fc4e331ac528db360000000000000000610500';

const FRIENDS: Member[] = [
  { name: 'Ada', color: '#0f766e' },
  { name: 'Tunde', color: '#b45309' },
  { name: 'Kemi', color: '#7c3aed' },
  { name: 'Chidi', color: '#2563eb' },
  { name: 'Ngozi', color: '#be185d' },
];

// ---------------------------------------------------------------------------
// 1. Hook
// ---------------------------------------------------------------------------
export const Hook: React.FC = () => {
  const at = useAt();
  return (
    <AbsoluteFill>
      <NightBackground />
      <div style={{ position: 'absolute', left: 130, top: 250, width: 760 }}>
        <Appear at={at('QuietCircle')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 28 }}>
            <div style={{ width: 92, height: 92, borderRadius: 99, border: `12px solid ${C.glow}` }} />
            <H1 size={118}>QuietCircle</H1>
          </div>
        </Appear>
        <Appear at={at('savings circle')} style={{ marginTop: 40 }}>
          <H1 size={64} color="#fff" style={{ letterSpacing: -1 }}>
            Private savings circles
            <br />
            on <span style={{ color: C.gold }}>BNB Chain</span>
          </H1>
        </Appear>
        <Appear at={at('nobody')} style={{ marginTop: 34 }}>
          <P size={44}>Nobody can see who paid what.</P>
        </Appear>
        <div style={{ display: 'flex', gap: 18, marginTop: 44 }}>
          <Appear at={at('encrypted')} from="scale">
            <Pill dark>
              <Lock size={30} color={C.glow} /> Every amount encrypted
            </Pill>
          </Appear>
          <Appear at={at('smart contract')} from="scale">
            <Pill dark>Zama FHE</Pill>
          </Appear>
        </div>
      </div>
      <CircleDiagram
        cx={1390}
        cy={500}
        r={290}
        members={FRIENDS}
        dark
        appearAt={at('savings')}
        coinsAt={at('pool')}
        potToAt={at('takes the pot')}
        potTo={0}
        encryptAt={at('encrypted')}
      />
      <Appear at={at('checks')} style={{ position: 'absolute', left: 1390 - 260, top: 860, width: 520, textAlign: 'center' }}>
        <Pill dark style={{ fontSize: 28 }}>
          Smart contract: checks <Check size={28} /> moves <Check size={28} /> never sees
        </Pill>
      </Appear>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// 2. Problem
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
  return (
    <AbsoluteFill>
      <NightBackground />
      <Between from={0} to={at('But') - 6}>
        <div style={{ position: 'absolute', left: 130, top: 150 }}>
          <Appear at={0}>
            <H1 size={88}>
              <span style={{ color: C.glow }}>Hundreds of millions</span> of people
              <br />
              already save this way
            </H1>
          </Appear>
          <div style={{ display: 'flex', gap: 34, marginTop: 70 }}>
            <Region at={at('ajo')} name="Ajo · Esusu" where="West Africa" />
            <Region at={at('tandas')} name="Tandas" where="Latin America" />
            <Region at={at('chit funds')} name="Chit funds" where="India" />
          </div>
          <Appear at={at('save this way')} style={{ marginTop: 56 }}>
            <P size={40}>Everyone pays in each round. One member takes the whole pot.</P>
          </Appear>
        </div>
      </Between>

      <Between from={at('But')} to={at('A normal') - 6}>
        <div style={{ position: 'absolute', left: 130, top: 170 }}>
          <Appear at={at('But')}>
            <H1 size={96}>
              But they run on <span style={{ color: C.gold }}>trust</span>.
            </H1>
          </Appear>
          <div style={{ display: 'flex', gap: 40, marginTop: 80 }}>
            <Appear at={at('Organizers')} from="scale">
              <div style={{ width: 760, padding: 44, borderRadius: 30, background: 'rgba(180,35,24,0.18)', border: '2px solid rgba(248,113,113,0.5)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 26 }}>
                  <div
                    style={{
                      width: 110,
                      height: 110,
                      borderRadius: 99,
                      background: '#b45309',
                      opacity: 0.25 + 0.75 * vanish,
                      scale: String(0.6 + 0.4 * vanish),
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontFamily: FONT,
                      fontWeight: 800,
                      fontSize: 46,
                      color: '#fff',
                    }}
                  >
                    O
                  </div>
                  <H1 size={50}>The organizer vanishes with the pot</H1>
                </div>
              </div>
            </Appear>
            <Appear at={at('years')} from="scale">
              <div style={{ width: 760, padding: 44, borderRadius: 30, background: 'rgba(255,255,255,0.06)', border: '2px solid rgba(94,234,212,0.3)' }}>
                <H1 size={50}>Years of on-time payments</H1>
                <P size={36} style={{ marginTop: 14 }}>
                  …leave no record you can take to a lender, landlord or new group.
                </P>
              </div>
            </Appear>
          </div>
        </div>
      </Between>

      <Between from={at('A normal')}>
        <div style={{ position: 'absolute', left: 130, top: 130, width: 1660 }}>
          <Appear at={at('A normal')}>
            <H1 size={78}>
              A normal blockchain fixes trust…
              <br />
              <span style={{ color: '#fca5a5' }}>but the whole world can read it.</span>
            </H1>
          </Appear>
          <Appear at={at('whole world')} style={{ marginTop: 50, display: 'flex', alignItems: 'center', gap: 16 }}>
            <Eye size={44} color="#fca5a5" />
            <P size={34} color="#fca5a5">
              Public ledger: anyone, forever
            </P>
          </Appear>
          <div style={{ display: 'grid', gap: 18, marginTop: 24 }}>
            <LedgerRow at={at('whole world')} hot={at('income')} who="0x1299…C292" what="paid in · salary day" amount="100 USD" />
            <LedgerRow at={at('whole world') + 6} hot={at('shortfalls')} who="0x548c…6F89" what="paid in · SHORT" amount="60 USD" />
            <LedgerRow at={at('whole world') + 12} hot={at('payout')} who="0x7a3f…19B0" what="received the pot" amount="500 USD" />
          </div>
        </div>
      </Between>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// 3. The idea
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

export const Idea: React.FC = () => {
  const at = useAt();
  const stamp = useIn(at('without'), 12);
  return (
    <AbsoluteFill>
      <NightBackground />
      <div style={{ position: 'absolute', left: 130, top: 140, width: 1660 }}>
        <div style={{ display: 'flex', gap: 40 }}>
          <Appear at={at('rules')} from="scale">
            <div style={{ width: 800, padding: 44, borderRadius: 30, background: 'rgba(255,255,255,0.06)', border: '2px solid rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', gap: 30 }}>
              <Eye size={84} color="#fff" />
              <div>
                <H1 size={64}>Rules: public</H1>
                <P size={32}>Who is in, the order, the deadlines</P>
              </div>
            </div>
          </Appear>
          <Appear at={at('numbers')} from="scale">
            <div style={{ width: 800, padding: 44, borderRadius: 30, background: 'rgba(15,118,110,0.35)', border: `2px solid ${C.glow}`, display: 'flex', alignItems: 'center', gap: 30 }}>
              <Lock size={84} color={C.glow} />
              <div>
                <H1 size={64}>Numbers: private</H1>
                <P size={32}>Contributions, pot, payouts, records</P>
              </div>
            </div>
          </Appear>
        </div>
        <Appear at={at("Zama's")} style={{ marginTop: 70 }}>
          <H1 size={56}>
            <span style={{ color: C.glow }}>Zama FHE</span>: the contract computes on encrypted numbers
          </H1>
        </Appear>
        <div style={{ display: 'flex', gap: 30, marginTop: 44 }}>
          <Op
            at={at('compare')}
            title="Compare"
            left={
              <>
                <CipherChip seed="c1" dark fontSize={22} />
                <span style={{ color: '#fff', fontFamily: FONT, fontSize: 34, fontWeight: 800 }}>=</span>
                <CipherChip seed="c2" dark fontSize={22} />
              </>
            }
            result={<CipherChip seed="c3" dark fontSize={26} />}
          />
          <Op
            at={at('add')}
            title="Add"
            left={
              <>
                <CipherChip seed="a1" dark fontSize={22} />
                <span style={{ color: '#fff', fontFamily: FONT, fontSize: 34, fontWeight: 800 }}>+</span>
                <CipherChip seed="a2" dark fontSize={22} />
              </>
            }
            result={<CipherChip seed="a3" dark fontSize={26} />}
          />
          <Op at={at('transfer')} title="Transfer" left={<CipherChip seed="t1" dark fontSize={26} />} result={<Pill dark size={28}>next member</Pill>} />
        </div>
      </div>
      <div
        style={{
          position: 'absolute',
          left: 960,
          translate: '-50% 0px',
          top: 850,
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
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// 4. Wallet and creating a circle (live app)
// ---------------------------------------------------------------------------
export const CreateCircle: React.FC = () => {
  const at = useAt();
  const home = RECTS['02-home-connected'];
  const create = RECTS['03-create-form'];
  const detail = RECTS['04-demo-ajo-detail'];
  const toCreate = at('start a circle');
  const toDetail = at('Only members');
  const explorer = at('On the block');
  const browserCard = useIn(at('encrypted in my browser'));
  return (
    <AbsoluteFill>
      <DayBackground />
      <Between from={0} to={toCreate - 6}>
        <BrowserWindow
          src="02-home-connected.png"
          shots={[
            { at: 0, ...WIDE },
            shotOn(at('test'), [1230, 242, 510, 440], 2.0),
            shotOn(at('allow'), [1230, 480, 510, 200], 2.0),
          ]}
        >
          <Spot rect={home.faucet as unknown as [number, number, number, number]} at={at('test')} out={at('My balance')} label="Free test dUSD" labelSide="bottom" />
          <Spot rect={[1270, 377, 432, 52]} pad={6} at={at('My balance')} out={at('allow')} />
          <Reveal box={[1270, 375, 432, 56]} at={at('decrypt')} value="900 dUSD" />
          <Spot rect={home.operator as unknown as [number, number, number, number]} at={at('allow')} label="QuietCircle may collect" labelSide="bottom" />
        </BrowserWindow>
        <Callout at={at('confidential')} out={at('allow')} x={250} y={770} size={34}>
          <Lock size={34} /> ERC-7984 confidential stablecoin
        </Callout>
        <Callout at={at('only I can decrypt')} out={at('allow')} x={250} y={862} size={30}>
          Only the owner can decrypt a balance
        </Callout>
      </Between>

      <Between from={toCreate} to={toDetail - 6}>
        <BrowserWindow
          src="03-create-form.png"
          shots={[
            { at: toCreate, ...WIDE },
            shotOn(at('one hundred'), [180, 560, 1020, 340], 1.6),
          ]}
          enterAt={toCreate}
        >
          <Spot rect={create.contribution as unknown as [number, number, number, number]} at={at('one hundred')} out={explorer} label="100 dUSD per round" />
        </BrowserWindow>
        <Appear at={at('encrypted in my browser')} out={explorer} from="right" style={{ position: 'absolute', right: 230, top: 560 }}>
          <div style={{ padding: 34, borderRadius: 28, background: C.night, boxShadow: '0 30px 80px rgba(0,0,0,0.35)', width: 640 }}>
            <P size={30} color={C.glow} style={{ fontWeight: 700, letterSpacing: 2, textTransform: 'uppercase' }}>
              In your browser, before sending
            </P>
            <div style={{ display: 'flex', alignItems: 'center', gap: 18, marginTop: 20 }}>
              <Pill size={34} style={{ opacity: 1 - 0.6 * browserCard }}>100</Pill>
              <span style={{ fontFamily: FONT, fontSize: 44, color: '#fff', fontWeight: 800 }}>→</span>
              <CipherChip seed="contrib" dark fontSize={34} />
            </div>
          </div>
        </Appear>
        <Between from={explorer} to={toDetail - 6}>
          <AbsoluteFill style={{ background: 'rgba(6,20,18,0.72)', justifyContent: 'center', alignItems: 'center' }}>
            <Appear at={explorer} from="scale">
              <div style={{ width: 1400, padding: 56, borderRadius: 34, background: C.night, border: `2px solid ${C.glow}` }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
                  <Eye size={46} color={C.glow} />
                  <P size={36} color={C.glow} style={{ fontWeight: 700 }}>
                    What the block explorer shows for the contribution
                  </P>
                </div>
                <div style={{ marginTop: 30, fontFamily: MONO, fontSize: 40, color: '#fff', wordBreak: 'break-all', lineHeight: 1.35 }}>{CONTRIBUTION_HANDLE}</div>
                <H1 size={54} style={{ marginTop: 34 }}>
                  Just a handle. <span style={{ color: C.gold }}>No amount.</span>
                </H1>
              </div>
            </Appear>
          </AbsoluteFill>
        </Between>
      </Between>

      <Between from={toDetail}>
        <BrowserWindow src="04-demo-ajo-detail.png" shots={[{ at: toDetail, ...WIDE }, shotOn(toDetail + 10, [180, 360, 1020, 300], 1.6)]} enterAt={toDetail}>
          <Spot rect={detail.contribution as unknown as [number, number, number, number]} at={toDetail + 12} label="Members only" />
          <Reveal box={[860, 470, 300, 56]} at={at('decrypt', 1)} value="100 dUSD" />
        </BrowserWindow>
      </Between>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// 5. Paying in and paying out
// ---------------------------------------------------------------------------
const Step: React.FC<{ at: number; n: number; children: React.ReactNode }> = ({ at, n, children }) => (
  <Appear at={at} from="left" style={{ display: 'flex', alignItems: 'flex-start', gap: 22, marginTop: 30 }}>
    <div
      style={{
        flex: 'none',
        width: 56,
        height: 56,
        borderRadius: 99,
        background: C.accent,
        color: '#fff',
        fontFamily: FONT,
        fontWeight: 800,
        fontSize: 30,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {n}
    </div>
    <P size={38} color={C.ink} style={{ fontWeight: 600 }}>
      {children}
    </P>
  </Appear>
);

export const PayInPayOut: React.FC = () => {
  const at = useAt();
  const detail = RECTS['04-demo-ajo-detail'];
  const toDiagram = at('pulls');
  return (
    <AbsoluteFill>
      <DayBackground />
      <Between from={0} to={toDiagram - 6}>
        <BrowserWindow src="04-demo-ajo-detail.png" shots={[shotOn(0, [180, 700, 1020, 380], 1.45)]}>
          <Spot rect={[212, 838, 957, 150]} at={at('second member')} out={at('Each member')} label="Members, in payout order" />
          <Spot rect={detail.contribute as unknown as [number, number, number, number]} at={at('presses')} label="Contribute" />
        </BrowserWindow>
        <Callout at={at('organizer starts')} out={at('Each member')} x={1180} y={170}>
          <Check size={34} /> Organizer starts the circle
        </Callout>
      </Between>

      <Between from={toDiagram}>
        <div style={{ position: 'absolute', left: 110, top: 150, width: 820 }}>
          <Appear at={toDiagram}>
            <H1 size={66} color={C.ink}>
              Paying in, privately
            </H1>
          </Appear>
          <Step at={toDiagram} n={1}>
            The contract pulls <b>exactly</b> the encrypted amount.
          </Step>
          <Step at={at('If someone')} n={2}>
            Short balance? An <b>encrypted zero</b> moves instead. Nobody else can tell.
          </Step>
          <Step at={at('Once everyone')} n={3}>
            Everyone paid, or the deadline passed: <b>anyone</b> can pay out.
          </Step>
          <Step at={at('The encrypted pot')} n={4}>
            The encrypted pot goes to the <b>next member in line</b>.
          </Step>
        </div>
        <CircleDiagram
          cx={1390}
          cy={470}
          r={250}
          members={FRIENDS.slice(0, 4)}
          appearAt={toDiagram - 4}
          coinsAt={toDiagram + 6}
          encryptAt={at('encrypted')}
          shortIndex={2}
          shortAt={at('only the payer')}
          potToAt={at('The encrypted pot')}
          potTo={0}
        />
        <Appear at={at('Once everyone')} out={at('The encrypted pot')} from="scale" style={{ position: 'absolute', left: 1470, top: 780 }}>
          <Pill size={30}>
            <Check size={32} /> 4/4 paid · or deadline
          </Pill>
        </Appear>
        <Appear at={at('six hundred')} from="scale" style={{ position: 'absolute', left: 110, top: 790 }}>
          <div style={{ padding: '26px 34px', borderRadius: 26, background: C.card, boxShadow: '0 24px 60px rgba(20,40,36,0.25)', border: `2px solid ${C.line}` }}>
            <P size={26} color={C.muted} style={{ fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase' }}>
              Recipient decrypts their balance
            </P>
            <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginTop: 14 }}>
              <CipherChip seed="payout" value="600 dUSD" revealAt={at('six hundred')} fontSize={40} />
              <P size={28} color={C.muted}>
                500 − 100 paid in
                <br />+ 200 pot
              </P>
            </div>
          </div>
        </Appear>
      </Between>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// 6. Credit Passport
// ---------------------------------------------------------------------------
const Receiver: React.FC<{ at: number; yesAt: number; label: string; y: number }> = ({ at, yesAt, label, y }) => {
  const frame = useCurrentFrame();
  const line = interpolate(frame, [at, at + 20], [0, 1], clamp);
  const yes = useIn(yesAt);
  return (
    <>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        <line x1={1250} y1={505} x2={1250 + (1390 - 1250) * line} y2={505 + (y + 32 - 505) * line} stroke={C.accent} strokeWidth={5} strokeDasharray="14 10" />
      </svg>
      <Appear at={at} from="right" style={{ position: 'absolute', left: 1400, top: y }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <Pill size={36}>{label}</Pill>
          <div style={{ opacity: yes, scale: String(0.6 + 0.4 * yes) }}>
            <Pill size={36} color={C.ok} style={{ background: '#e8f5ec', borderColor: C.ok }}>
              <Check size={34} /> yes
            </Pill>
          </div>
        </div>
      </Appear>
    </>
  );
};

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

export const Passport: React.FC = () => {
  const at = useAt();
  const passport = RECTS['06-passport'];
  const toDiagram = at('You can prove');
  const toRequire = at('Organizers');
  const toProof = at('before approving');
  return (
    <AbsoluteFill>
      <DayBackground />
      <Between from={0} to={toDiagram - 6}>
        <BrowserWindow src="06-passport.png" shots={[{ at: 0, ...WIDE }, shotOn(8, passport.passportCard as unknown as [number, number, number, number], 1.55)]}>
          <Spot rect={passport.onTime as unknown as [number, number, number, number]} at={at('on-time')} label="+1 for every full, on-time payment" />
          <Reveal box={[860, 535, 300, 56]} at={at('only you can read')} value="1 of 1" />
        </BrowserWindow>
        <Callout at={at('Credit Passport')} x={1240} y={170} size={40}>
          <Lock size={40} /> Your Credit Passport
        </Callout>
      </Between>

      <Between from={toDiagram} to={toRequire - 6}>
        <Appear at={toDiagram} style={{ position: 'absolute', left: 120, top: 120 }}>
          <H1 size={64} color={C.ink}>
            Prove one fact. Reveal nothing else.
          </H1>
        </Appear>
        <Appear at={toDiagram} from="left" style={{ position: 'absolute', left: 120, top: 330 }}>
          <div style={{ width: 560, padding: 40, borderRadius: 30, background: C.night, boxShadow: '0 30px 80px rgba(0,0,0,0.3)' }}>
            <P size={30} color={C.glow} style={{ fontWeight: 700, letterSpacing: 2, textTransform: 'uppercase' }}>
              Credit Passport
            </P>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 20 }}>
              <P size={34} color="#fff">
                On-time rounds
              </P>
              <CipherChip seed="ontime" dark fontSize={28} />
            </div>
          </div>
        </Appear>
        <Appear at={at('never missed')} from="scale" style={{ position: 'absolute', left: 720, top: 470 }}>
          <Pill size={34} style={{ background: C.accentSoft, borderColor: C.accent }}>
            “I never missed a round”
          </Pill>
        </Appear>
        <Receiver at={at('lender')} yesAt={at('single yes')} label="Lender" y={300} />
        <Receiver at={at('landlord')} yesAt={at('single yes') + 4} label="Landlord" y={470} />
        <Receiver at={at('new circle')} yesAt={at('single yes') + 8} label="New circle" y={640} />
        <div style={{ position: 'absolute', left: 120, top: 640, display: 'flex', gap: 20 }}>
          <Struck at={at('Never your count')}>your count</Struck>
          <Struck at={at('never your amounts')}>your amounts</Struck>
        </div>
      </Between>

      <Between from={toRequire} to={toProof - 6}>
        <BrowserWindow
          src="03b-create-passport.png"
          shots={[{ at: toRequire, ...WIDE }, shotOn(toRequire + 6, [180, 600, 1020, 300], 1.6)]}
          enterAt={toRequire}
        >
          <Spot rect={RECTS['03b-create-passport'].passportCheck as unknown as [number, number, number, number]} at={toRequire + 10} label="Circles can require it" />
        </BrowserWindow>
      </Between>

      <Between from={toProof}>
        <BrowserWindow src="06b-passport-check.png" shots={[shotOn(toProof, [180, 700, 1020, 260], 1.6)]} enterAt={toProof}>
          <Reveal box={[860, 790, 300, 56]} at={at('yes', 1)} value="yes" />
        </BrowserWindow>
        <Callout at={toProof + 8} x={1100} y={170} size={34}>
          <Lock size={34} /> One encrypted bit: yes or no
        </Callout>
      </Between>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// 7. What stays private, what stays public
// ---------------------------------------------------------------------------
const Item: React.FC<{ at: number; icon: React.ReactNode; title: string; who: string }> = ({ at, icon, title, who }) => (
  <Appear at={at} from="left" style={{ display: 'flex', alignItems: 'center', gap: 22, marginTop: 26 }}>
    {icon}
    <P size={42} color="#fff" style={{ fontWeight: 700 }}>
      {title}
    </P>
    <P size={32} color="rgba(255,255,255,0.6)">
      {who}
    </P>
  </Appear>
);

export const PrivacyModel: React.FC = () => {
  const at = useAt();
  return (
    <AbsoluteFill>
      <NightBackground />
      <div style={{ position: 'absolute', left: 130, top: 150, display: 'flex', gap: 60 }}>
        <div style={{ width: 900, padding: 50, borderRadius: 34, background: 'rgba(15,118,110,0.25)', border: `2px solid ${C.glow}` }}>
          <Appear at={0}>
            <H1 size={60} color={C.glow}>
              Private
            </H1>
          </Appear>
          <Item at={at('contribution')} icon={<Lock size={44} color={C.glow} />} title="Contribution amount" who="members only" />
          <Item at={at('payout')} icon={<Lock size={44} color={C.glow} />} title="Your payout" who="you only" />
          <Item at={at('shortfalls')} icon={<Lock size={44} color={C.glow} />} title="Your shortfalls" who="you only" />
          <Item at={at('record')} icon={<Lock size={44} color={C.glow} />} title="Your on-time record" who="you only" />
        </div>
        <div style={{ width: 700, padding: 50, borderRadius: 34, background: 'rgba(255,255,255,0.05)', border: '2px solid rgba(255,255,255,0.2)' }}>
          <Appear at={at('Public')}>
            <H1 size={60}>Public</H1>
            <P size={28} style={{ marginTop: 6 }}>
              only what trust needs
            </P>
          </Appear>
          <Item at={at('who is in')} icon={<Eye size={44} color="#fff" />} title="Who is in" who="" />
          <Item at={at('payout order')} icon={<Eye size={44} color="#fff" />} title="Payout order" who="" />
          <Item at={at('deadlines')} icon={<Eye size={44} color="#fff" />} title="Deadlines" who="" />
          <Item at={at('who pressed')} icon={<Eye size={44} color="#fff" />} title="Who pressed Contribute" who="" />
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// 8. Built with, and close
// ---------------------------------------------------------------------------
export const Close: React.FC = () => {
  const at = useAt();
  const end = at('QuietCircle');
  const card = useIn(end);
  return (
    <AbsoluteFill>
      <NightBackground />
      <Between from={0} to={end - 6}>
        <div style={{ position: 'absolute', left: 130, top: 140, width: 820 }}>
          <Appear at={0}>
            <H1 size={64}>Built with</H1>
          </Appear>
          <div style={{ display: 'grid', gap: 20, marginTop: 34, justifyItems: 'start' }}>
            <Appear at={at("Zama's")} from="left">
              <Pill dark size={38}>
                <Lock size={36} color={C.glow} /> Zama FHEVM
              </Pill>
            </Appear>
            <Appear at={at('OpenZeppelin')} from="left">
              <Pill dark size={38}>OpenZeppelin Confidential Contracts · ERC-7984</Pill>
            </Appear>
            <Appear at={at('BNB')} from="left">
              <Pill dark size={38} color={C.gold}>
                BNB Smart Chain testnet
              </Pill>
            </Appear>
          </div>
          <div style={{ display: 'grid', gap: 18, marginTop: 60 }}>
            {[
              ['Tested', 'Tested end to end with real wallets'],
              ['open source', 'Open source on GitHub'],
              ['live today', 'Live today · no backend, no API keys'],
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
        <Appear at={at('open source')} from="right" style={{ position: 'absolute', left: 1110, top: 330 }}>
          <div style={{ width: 720, borderRadius: 18, overflow: 'hidden', boxShadow: '0 40px 90px rgba(0,0,0,0.45)', rotate: '-2deg', border: '2px solid rgba(255,255,255,0.2)' }}>
            <Img src={staticFile('shots/08-github.png')} style={{ width: 720, display: 'block' }} />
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
