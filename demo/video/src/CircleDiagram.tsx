import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';

import { C, ease, FONT, Lock, MONO, scramble, useIn } from './lib';

export type Member = { name: string; color: string };

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/**
 * A savings circle: members on a ring, coins flying into the pot, the pot paid to one member.
 * All times are frames within the scene.
 */
export const CircleDiagram: React.FC<{
  cx: number;
  cy: number;
  r: number;
  members: Member[];
  dark?: boolean;
  appearAt: number;
  coinsAt?: number; // members pay in, one after another
  encryptAt?: number; // amounts turn into ciphertext
  shortIndex?: number; // this member's coin is an encrypted zero (looks the same)
  shortAt?: number; // show the "only you know" badge
  potToAt?: number;
  potTo?: number;
  amount?: string;
}> = ({ cx, cy, r, members, dark, appearAt, coinsAt, encryptAt, shortIndex, shortAt, potToAt, potTo = 0, amount = '100' }) => {
  const frame = useCurrentFrame();
  const draw = interpolate(frame, [appearAt, appearAt + 40], [0, 1], { ...clamp, easing: ease });
  const enc = encryptAt === undefined ? 0 : interpolate(frame, [encryptAt, encryptAt + 12], [0, 1], clamp);
  const pos = (i: number) => {
    const a = -Math.PI / 2 + (i / members.length) * Math.PI * 2;
    return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
  };
  const stagger = 8;
  const flight = 26;
  const arrived = coinsAt === undefined ? 0 : members.filter((_, i) => frame >= coinsAt + i * stagger + flight).length;
  const potMove = potToAt === undefined ? 0 : interpolate(frame, [potToAt, potToAt + 36], [0, 1], { ...clamp, easing: ease });
  const target = pos(potTo);
  const potX = cx + (target.x - cx) * potMove;
  const potY = cy + (target.y - cy) * potMove;
  const potScale = arrived === 0 ? 0 : 0.7 + 0.3 * (arrived / members.length);
  const potIn = useIn(coinsAt === undefined ? 1e9 : coinsAt + flight, 12);
  const shortBadge = useIn(shortAt ?? 1e9);
  const ink = dark ? '#fff' : C.ink;

  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke={dark ? 'rgba(94,234,212,0.5)' : 'rgba(15,118,110,0.35)'}
          strokeWidth={5}
          strokeDasharray={`${2 * Math.PI * r}`}
          strokeDashoffset={(1 - draw) * 2 * Math.PI * r}
          strokeLinecap="round"
          transform={`rotate(-90 ${cx} ${cy})`}
        />
      </svg>

      {/* Coins in flight */}
      {coinsAt !== undefined &&
        members.map((m, i) => {
          const start = coinsAt + i * stagger;
          const t = interpolate(frame, [start, start + flight], [0, 1], { ...clamp, easing: ease });
          if (frame < start || t >= 1) return null;
          const p = pos(i);
          const x = p.x + (cx - p.x) * t;
          const y = p.y + (cy - p.y) * t;
          return <Coin key={m.name} x={x} y={y} enc={enc} amount={amount} seed={`coin-${i}`} />;
        })}

      {/* The pot */}
      {arrived > 0 ? (
        <div
          style={{
            position: 'absolute',
            left: potX - 95,
            top: potY - 95,
            width: 190,
            height: 190,
            borderRadius: 999,
            background: enc > 0.5 ? (dark ? 'rgba(15,118,110,0.9)' : C.accent) : C.gold,
            boxShadow: `0 0 ${40 + 30 * potMove}px ${enc > 0.5 ? 'rgba(94,234,212,0.55)' : 'rgba(245,196,81,0.6)'}`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            scale: String(potScale * Math.min(potIn, 1) * (1 - 0.25 * potMove)),
            fontFamily: FONT,
            color: enc > 0.5 ? '#fff' : '#4a3605',
          }}
        >
          {enc > 0.5 ? <Lock size={58} color="#fff" /> : null}
          <div style={{ fontWeight: 800, fontSize: enc > 0.5 ? 30 : 46 }}>{enc > 0.5 ? 'POT' : `${Number(amount) * arrived}`}</div>
          {enc > 0.5 ? <div style={{ fontFamily: MONO, fontSize: 18, opacity: 0.85 }}>{scramble('pot', frame, 8)}</div> : null}
        </div>
      ) : null}

      {/* Members */}
      {members.map((m, i) => {
        const p = pos(i);
        const appear = interpolate(frame, [appearAt + 10 + i * 4, appearAt + 30 + i * 4], [0, 1], { ...clamp, easing: ease });
        const receiving = potToAt !== undefined && i === potTo && frame >= potToAt + 30;
        return (
          <div
            key={m.name}
            style={{
              position: 'absolute',
              left: p.x - 64,
              top: p.y - 64,
              width: 128,
              height: 128,
              opacity: appear,
              scale: String(0.6 + 0.4 * appear),
            }}
          >
            <div
              style={{
                width: 128,
                height: 128,
                borderRadius: 999,
                background: m.color,
                border: `6px solid ${receiving ? C.gold : dark ? C.night : C.bg}`,
                boxShadow: receiving ? '0 0 50px rgba(245,196,81,0.9)' : '0 10px 30px rgba(0,0,0,0.25)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: FONT,
                fontWeight: 800,
                fontSize: 50,
                color: '#fff',
              }}
            >
              {m.name[0]}
            </div>
            <div
              style={{
                position: 'absolute',
                top: 136,
                left: -60,
                width: 248,
                textAlign: 'center',
                fontFamily: FONT,
                fontWeight: 700,
                fontSize: 28,
                color: ink,
              }}
            >
              {m.name}
            </div>
            {shortIndex === i && shortAt !== undefined ? (
              <div
                style={{
                  position: 'absolute',
                  bottom: 140,
                  left: '50%',
                  translate: '-50% 0px',
                  opacity: shortBadge,
                  scale: String(0.8 + 0.2 * shortBadge),
                  padding: '10px 18px',
                  borderRadius: 14,
                  background: dark ? '#fff' : C.night,
                  color: dark ? C.ink : '#fff',
                  fontFamily: FONT,
                  fontWeight: 700,
                  fontSize: 26,
                  whiteSpace: 'nowrap',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <Lock size={24} color={dark ? C.accent : C.glow} /> Paid short: only {m.name} can see this
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
};

const Coin: React.FC<{ x: number; y: number; enc: number; amount: string; seed: string }> = ({ x, y, enc, amount, seed }) => {
  const frame = useCurrentFrame();
  const locked = enc > 0.5;
  return (
    <div
      style={{
        position: 'absolute',
        left: x - 52,
        top: y - 52,
        width: 104,
        height: 104,
        borderRadius: 999,
        background: locked ? C.accent : C.gold,
        border: `4px solid ${locked ? C.glow : '#fde68a'}`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: FONT,
        fontWeight: 800,
        fontSize: 32,
        color: locked ? '#fff' : '#4a3605',
        boxShadow: '0 10px 24px rgba(0,0,0,0.25)',
      }}
    >
      {locked ? (
        <>
          <Lock size={34} color="#fff" />
          <div style={{ fontFamily: MONO, fontSize: 13 }}>{scramble(seed, frame, 5)}</div>
        </>
      ) : (
        amount
      )}
    </div>
  );
};
