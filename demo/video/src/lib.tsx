import { loadFont } from '@remotion/google-fonts/Inter';
import { loadFont as loadMono } from '@remotion/google-fonts/JetBrainsMono';
import React, { createContext, useContext } from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  random,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

import type { Word } from './timing';

export const { fontFamily: FONT } = loadFont('normal', { weights: ['400', '500', '600', '700', '800'], subsets: ['latin'] });
export const { fontFamily: MONO } = loadMono('normal', { weights: ['500'], subsets: ['latin'] });

// The app's own palette (web/src/styles.css), plus a deep teal for the dark story scenes.
export const C = {
  bg: '#f6f4ef',
  card: '#ffffff',
  ink: '#1d2321',
  muted: '#66706c',
  line: '#e4e0d6',
  accent: '#0f766e',
  accentSoft: '#e3f1ef',
  ok: '#15803d',
  bad: '#b42318',
  night: '#0a1f1d',
  night2: '#103230',
  glow: '#5eead4',
  gold: '#f5c451',
};

export const ease = Easing.bezier(0.16, 1, 0.3, 1);
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

// ---------------------------------------------------------------------------
// Word timing: animations are placed on the narrator's words.
// ---------------------------------------------------------------------------

// The voice reads some words phonetically; captions and lookups use the written form.
const WRITTEN: Record<string, string> = {
  'B-N-B': 'BNB',
  'D-U-S-D': 'dUSD',
  'F-H-E-V-M': 'FHEVM',
  'A-P-I': 'API',
  'ah-jaw': 'ajo',
  'eh-soo-soo': 'esusu',
  'tahn-dahs': 'tandas',
};

export type DWord = { text: string; start: number; end: number };

export const writtenWords = (words: Word[]): DWord[] => {
  const out: DWord[] = [];
  for (let i = 0; i < words.length; i++) {
    const [text, start, end] = words[i];
    if (text === 'E-R-C' && words[i + 2]?.[0] === 'eighty-four') {
      out.push({ text: 'ERC-7984', start, end: words[i + 2][2] });
      i += 2;
      continue;
    }
    out.push({ text: WRITTEN[text] ?? text, start, end });
  }
  return out;
};

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9-]/g, '');

type SceneCtx = { words: DWord[]; name: string };
const Ctx = createContext<SceneCtx>({ words: [], name: '' });
export const SceneProvider = Ctx.Provider;

/** Frame (within the scene) where `phrase` starts being spoken; `nth` picks a later occurrence. */
export const useAt = () => {
  const { words, name } = useContext(Ctx);
  const { fps } = useVideoConfig();
  return (phrase: string, nth = 0, offsetSeconds = 0) => {
    const want = phrase.split(/\s+/).map(norm);
    let seen = 0;
    for (let i = 0; i <= words.length - want.length; i++) {
      if (want.every((w, j) => norm(words[i + j].text) === w)) {
        if (seen++ === nth) return Math.round((words[i].start + offsetSeconds) * fps);
      }
    }
    throw new Error(`Scene "${name}": phrase "${phrase}" (#${nth}) is not in the narration`);
  };
};

// ---------------------------------------------------------------------------
// Motion helpers
// ---------------------------------------------------------------------------

export const useIn = (at: number, damping = 200, durationInFrames?: number) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - at, fps, config: { damping }, durationInFrames });
};

/** Fades and slides children in at frame `at`, and out at `out` if given. */
export const Appear: React.FC<{
  at: number;
  out?: number;
  from?: 'up' | 'down' | 'left' | 'right' | 'scale' | 'none';
  distance?: number;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ at, out, from = 'up', distance = 40, style, children }) => {
  const frame = useCurrentFrame();
  const p = useIn(at);
  const o = out === undefined ? 1 : interpolate(frame, [out, out + 10], [1, 0], clamp);
  const d = (1 - p) * distance;
  const translate =
    from === 'up' ? `0px ${d}px` : from === 'down' ? `0px ${-d}px` : from === 'left' ? `${-d}px 0px` : from === 'right' ? `${d}px 0px` : '0px 0px';
  return (
    <div
      style={{
        opacity: Math.min(p, o),
        translate,
        scale: from === 'scale' ? String(0.85 + 0.15 * p) : undefined,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/** Background used by the story scenes: deep teal with a slow drifting glow. */
export const NightBackground: React.FC = () => {
  const frame = useCurrentFrame();
  const x = 50 + 12 * Math.sin(frame / 90);
  const y = 40 + 10 * Math.cos(frame / 110);
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at ${x}% ${y}%, ${C.night2} 0%, ${C.night} 55%, #061412 100%)`,
      }}
    >
      <AbsoluteFill
        style={{
          backgroundImage: 'radial-gradient(rgba(94,234,212,0.08) 1.5px, transparent 1.5px)',
          backgroundSize: '44px 44px',
          translate: `0px ${(frame * 0.3) % 44}px`,
        }}
      />
    </AbsoluteFill>
  );
};

export const DayBackground: React.FC = () => (
  <AbsoluteFill style={{ background: `linear-gradient(160deg, ${C.bg} 0%, #ece8de 100%)` }} />
);

// ---------------------------------------------------------------------------
// Icons
// ---------------------------------------------------------------------------

export const Lock: React.FC<{ size?: number; color?: string; open?: number }> = ({ size = 40, color = C.accent, open = 0 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ display: 'block' }}>
    <path
      d="M7 11V8a5 5 0 0 1 10 0v3"
      stroke={color}
      strokeWidth={2.2}
      strokeLinecap="round"
      style={{ translate: `0px ${-3 * open}px`, rotate: `${-25 * open}deg`, transformOrigin: '17px 11px' }}
    />
    <rect x="4.5" y="11" width="15" height="10.5" rx="2.5" fill={color} />
    <circle cx="12" cy="16.2" r="1.6" fill="#fff" />
  </svg>
);

export const Eye: React.FC<{ size?: number; color?: string }> = ({ size = 40, color = C.muted }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ display: 'block' }}>
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" stroke={color} strokeWidth={2} />
    <circle cx="12" cy="12" r="3.2" fill={color} />
  </svg>
);

export const Check: React.FC<{ size?: number; color?: string }> = ({ size = 40, color = C.ok }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ display: 'block' }}>
    <circle cx="12" cy="12" r="11" fill={color} />
    <path d="m7 12.5 3.2 3.2L17 9" stroke="#fff" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// ---------------------------------------------------------------------------
// Ciphertext that scrambles, then reveals a value when decrypted.
// ---------------------------------------------------------------------------

const HEX = '0123456789abcdef';
export const scramble = (seed: string, frame: number, length = 16) => {
  let s = '0x';
  for (let i = 0; i < length; i++) s += HEX[Math.floor(random(`${seed}-${Math.floor(frame / 3)}-${i}`) * 16)];
  return s;
};

/** A locked cipher chip; from `revealAt` it unlocks and shows `value`. */
export const CipherChip: React.FC<{
  seed: string;
  value?: string;
  revealAt?: number;
  fontSize?: number;
  dark?: boolean;
  style?: React.CSSProperties;
}> = ({ seed, value, revealAt, fontSize = 34, dark, style }) => {
  const frame = useCurrentFrame();
  const r = useIn(revealAt ?? 1e9);
  const shown = r > 0.5 && value !== undefined;
  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: fontSize * 0.4,
        padding: `${fontSize * 0.35}px ${fontSize * 0.6}px`,
        borderRadius: fontSize * 0.5,
        background: shown ? (dark ? 'rgba(21,128,61,0.25)' : '#e8f5ec') : dark ? 'rgba(94,234,212,0.10)' : C.accentSoft,
        border: `2px solid ${shown ? C.ok : dark ? 'rgba(94,234,212,0.45)' : 'rgba(15,118,110,0.35)'}`,
        ...style,
      }}
    >
      <Lock size={fontSize * 0.95} color={shown ? C.ok : dark ? C.glow : C.accent} open={r} />
      <span
        style={{
          fontFamily: shown ? FONT : MONO,
          fontWeight: shown ? 800 : 500,
          fontSize: shown ? fontSize * 1.05 : fontSize * 0.82,
          color: shown ? (dark ? '#bbf7d0' : C.ok) : dark ? C.glow : C.accent,
          letterSpacing: shown ? 0 : 1,
          whiteSpace: 'nowrap',
        }}
      >
        {shown ? value : scramble(seed, frame, 12)}
      </span>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Browser window showing a real screenshot, with a moving camera and highlights.
// ---------------------------------------------------------------------------

export type Rect = readonly [number, number, number, number];
export type Shot = { at: number; cx: number; cy: number; zoom: number };

export const SCREEN = { x: 200, y: 92, w: 1520, h: 855 }; // window content area on the 1920x1080 canvas
const BAR = 46;

const cameraAt = (frame: number, shots: Shot[]) => {
  // The camera glides from the previous shot to the latest one that has started.
  let i = 0;
  while (i + 1 < shots.length && frame >= shots[i + 1].at) i++;
  const cur = shots[i];
  const prev = shots[Math.max(0, i - 1)];
  const t = i === 0 ? 1 : interpolate(frame, [cur.at, cur.at + 30], [0, 1], { ...clamp, easing: ease });
  return { cx: prev.cx + (cur.cx - prev.cx) * t, cy: prev.cy + (cur.cy - prev.cy) * t, zoom: prev.zoom + (cur.zoom - prev.zoom) * t };
};

/** Center of a rect, for camera targets. */
export const center = (r: Rect, zoom: number): Shot => ({ at: 0, cx: r[0] + r[2] / 2, cy: r[1] + r[3] / 2, zoom });
export const shotOn = (at: number, r: Rect, zoom: number): Shot => ({ ...center(r, zoom), at });
export const WIDE: Omit<Shot, 'at'> = { cx: 960, cy: 540, zoom: 1 };

/** Children are drawn in screenshot pixel coordinates (1920x1080), under the same camera. */
export const BrowserWindow: React.FC<{
  src: string;
  shots: Shot[];
  enterAt?: number;
  url?: string;
  children?: React.ReactNode;
}> = ({ src, shots, enterAt = 0, url = 'alafedoyinsola.github.io/quietcircle', children }) => {
  const frame = useCurrentFrame();
  const p = useIn(enterAt);
  const cam = cameraAt(frame, shots);
  const k = SCREEN.w / 1920;
  const s = k * cam.zoom;
  // Keep the camera inside the image.
  const halfW = SCREEN.w / 2 / s;
  const halfH = SCREEN.h / 2 / s;
  const cx = Math.min(Math.max(cam.cx, halfW), 1920 - halfW);
  const cy = Math.min(Math.max(cam.cy, halfH), 1080 - halfH);
  return (
    <div
      style={{
        position: 'absolute',
        left: SCREEN.x,
        top: SCREEN.y - BAR,
        width: SCREEN.w,
        height: SCREEN.h + BAR,
        borderRadius: 18,
        overflow: 'hidden',
        background: C.card,
        boxShadow: '0 40px 90px rgba(20,40,36,0.28), 0 0 0 1px rgba(0,0,0,0.06)',
        opacity: p,
        translate: `0px ${(1 - p) * 60}px`,
      }}
    >
      <div style={{ height: BAR, display: 'flex', alignItems: 'center', gap: 10, padding: '0 18px', background: '#efece4', borderBottom: `1px solid ${C.line}` }}>
        {['#ff5f57', '#febc2e', '#28c840'].map((c) => (
          <div key={c} style={{ width: 13, height: 13, borderRadius: 99, background: c }} />
        ))}
        <div
          style={{
            marginLeft: 18,
            flex: 1,
            maxWidth: 620,
            height: 28,
            borderRadius: 8,
            background: '#fff',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '0 14px',
            fontFamily: FONT,
            fontSize: 16,
            color: C.muted,
          }}
        >
          <Lock size={14} color={C.muted} /> {url}
        </div>
      </div>
      <div style={{ position: 'relative', width: SCREEN.w, height: SCREEN.h, overflow: 'hidden' }}>
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: 1920,
            height: 1080,
            transformOrigin: '0 0',
            scale: String(s),
            translate: `${SCREEN.w / 2 - cx * s}px ${SCREEN.h / 2 - cy * s}px`,
          }}
        >
          <Img src={staticFile(`shots/${src}`)} style={{ width: 1920, height: 1080, display: 'block' }} />
          {children}
        </div>
      </div>
    </div>
  );
};

/** Pulsing highlight ring around a rect in screenshot coordinates. */
export const Spot: React.FC<{ rect: Rect; at: number; out?: number; pad?: number; label?: string; labelSide?: 'top' | 'bottom' }> = ({
  rect,
  at,
  out,
  pad = 10,
  label,
  labelSide = 'top',
}) => {
  const frame = useCurrentFrame();
  const p = useIn(at, 14);
  const o = out === undefined ? 1 : interpolate(frame, [out, out + 10], [1, 0], clamp);
  const pulse = 0.5 + 0.5 * Math.sin((frame - at) / 7);
  const [x, y, w, h] = rect;
  return (
    <div
      style={{
        position: 'absolute',
        left: x - pad,
        top: y - pad,
        width: w + pad * 2,
        height: h + pad * 2,
        borderRadius: 16,
        border: `5px solid ${C.accent}`,
        boxShadow: `0 0 ${18 + 18 * pulse}px rgba(15,118,110,0.55)`,
        opacity: Math.min(Math.min(p, 1), o),
        scale: String(1.15 - 0.15 * Math.min(p, 1)),
      }}
    >
      {label ? (
        <div
          style={{
            position: 'absolute',
            [labelSide === 'top' ? 'bottom' : 'top']: 'calc(100% + 12px)',
            left: -5,
            padding: '8px 18px',
            borderRadius: 12,
            background: C.accent,
            color: '#fff',
            fontFamily: FONT,
            fontWeight: 700,
            fontSize: 30,
            whiteSpace: 'nowrap',
          }}
        >
          {label}
        </div>
      ) : null}
    </div>
  );
};

/** Covers the "🔒 encrypted  Decrypt" part of a secret row (box, in screenshot pixels) with the decrypted value. */
export const Reveal: React.FC<{ box: Rect; at: number; value: string }> = ({ box, at, value }) => {
  const frame = useCurrentFrame();
  const p = useIn(at, 16);
  const [x, y, w, h] = box;
  const flash = interpolate(frame - at, [0, 6, 24], [0, 1, 0], clamp);
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: w,
        height: h,
        borderRadius: 12,
        background: '#faf9f6',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'flex-end',
        gap: 12,
        paddingRight: 14,
        opacity: frame >= at ? 1 : 0,
        boxShadow: `0 0 0 ${2 + 12 * flash}px rgba(21,128,61,${0.4 * flash})`,
      }}
    >
      <Lock size={30} color={C.ok} open={Math.min(p, 1)} />
      <span style={{ fontFamily: FONT, fontWeight: 800, fontSize: 38, color: C.ok, scale: String(0.7 + 0.3 * Math.min(p, 1)) }}>{value}</span>
    </div>
  );
};

/** Shows children only between frames `from` and `to`, with short crossfades. */
export const Between: React.FC<{ from: number; to?: number; children: React.ReactNode }> = ({ from, to = 1e9, children }) => {
  const frame = useCurrentFrame();
  if (frame < from - 1 || frame > to + 12) return null;
  const o = Math.min(interpolate(frame, [from, from + 12], [0, 1], clamp), interpolate(frame, [to, to + 12], [1, 0], clamp));
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
};

/** Floating label on the canvas (not inside the screenshot). */
export const Callout: React.FC<{ at: number; out?: number; x: number; y: number; children: React.ReactNode; dark?: boolean; size?: number }> = ({
  at,
  out,
  x,
  y,
  children,
  dark,
  size = 34,
}) => (
  <Appear at={at} out={out} from="scale" style={{ position: 'absolute', left: x, top: y }}>
    <div
      style={{
        padding: `${size * 0.45}px ${size * 0.8}px`,
        borderRadius: size * 0.6,
        background: dark ? C.night : C.card,
        color: dark ? '#fff' : C.ink,
        fontFamily: FONT,
        fontWeight: 700,
        fontSize: size,
        boxShadow: '0 18px 50px rgba(20,40,36,0.25)',
        border: `2px solid ${dark ? 'rgba(94,234,212,0.4)' : C.line}`,
        whiteSpace: 'nowrap',
        display: 'flex',
        alignItems: 'center',
        gap: size * 0.4,
      }}
    >
      {children}
    </div>
  </Appear>
);

// ---------------------------------------------------------------------------
// Captions and chapter label
// ---------------------------------------------------------------------------

const chunks = (words: DWord[]) => {
  const out: DWord[][] = [];
  let cur: DWord[] = [];
  words.forEach((w, i) => {
    cur.push(w);
    const next = words[i + 1];
    const pause = next ? next.start - w.end : 1;
    const chars = cur.map((c) => c.text).join(' ').length;
    if (!next || pause > 0.28 || chars > 46) {
      out.push(cur);
      cur = [];
    }
  });
  return out;
};

export const Captions: React.FC<{ dark?: boolean }> = ({ dark }) => {
  const { words } = useContext(Ctx);
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const groups = chunks(words);
  const g = groups.find((c, i) => t >= c[0].start - 0.05 && t < (groups[i + 1]?.[0].start ?? c[c.length - 1].end + 0.6) - 0.05);
  if (!g) return null;
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 34, display: 'flex', justifyContent: 'center' }}>
      <div
        style={{
          padding: '12px 28px',
          borderRadius: 16,
          background: dark ? 'rgba(0,0,0,0.45)' : 'rgba(16,32,30,0.82)',
          fontFamily: FONT,
          fontWeight: 600,
          fontSize: 38,
          color: '#fff',
          maxWidth: 1500,
          textAlign: 'center',
        }}
      >
        {g.map((w, i) => (
          <span key={i} style={{ color: t >= w.start ? '#fff' : 'rgba(255,255,255,0.55)' }}>
            {w.text}
            {i < g.length - 1 ? ' ' : ''}
          </span>
        ))}
      </div>
    </div>
  );
};

export const Chapter: React.FC<{ index: number; title: string; dark?: boolean }> = ({ index, title, dark }) => {
  const p = useIn(4);
  return (
    <div
      style={{
        position: 'absolute',
        left: 48,
        top: 26,
        display: 'flex',
        alignItems: 'center',
        gap: 14,
        fontFamily: FONT,
        fontWeight: 700,
        fontSize: 24,
        letterSpacing: 2,
        textTransform: 'uppercase',
        color: dark ? 'rgba(255,255,255,0.75)' : C.muted,
        opacity: p,
      }}
    >
      <div style={{ width: 30, height: 30, borderRadius: 99, border: `4px solid ${dark ? C.glow : C.accent}` }} />
      <span>QuietCircle</span>
      <span style={{ opacity: 0.5 }}>·</span>
      <span style={{ color: dark ? C.glow : C.accent }}>
        {String(index).padStart(2, '0')} {title}
      </span>
    </div>
  );
};

export const H1: React.FC<{ children: React.ReactNode; color?: string; size?: number; style?: React.CSSProperties }> = ({
  children,
  color = '#fff',
  size = 96,
  style,
}) => (
  <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: size, lineHeight: 1.05, letterSpacing: -2, color, ...style }}>{children}</div>
);

export const P: React.FC<{ children: React.ReactNode; color?: string; size?: number; style?: React.CSSProperties }> = ({
  children,
  color = 'rgba(255,255,255,0.8)',
  size = 44,
  style,
}) => <div style={{ fontFamily: FONT, fontWeight: 500, fontSize: size, lineHeight: 1.3, color, ...style }}>{children}</div>;

export const Pill: React.FC<{ children: React.ReactNode; dark?: boolean; size?: number; color?: string; style?: React.CSSProperties }> = ({
  children,
  dark,
  size = 32,
  color,
  style,
}) => (
  <div
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: size * 0.4,
      padding: `${size * 0.4}px ${size * 0.75}px`,
      borderRadius: 999,
      fontFamily: FONT,
      fontWeight: 700,
      fontSize: size,
      color: color ?? (dark ? '#fff' : C.ink),
      background: dark ? 'rgba(255,255,255,0.08)' : C.card,
      border: `2px solid ${dark ? 'rgba(94,234,212,0.35)' : C.line}`,
      whiteSpace: 'nowrap',
      ...style,
    }}
  >
    {children}
  </div>
);
