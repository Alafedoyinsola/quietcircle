import { Audio } from '@remotion/media';
import React from 'react';
import { AbsoluteFill, interpolate, Series, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';

import { Captions, Chapter, SceneProvider, writtenWords } from './lib';
import { Close, Hook, Missed, Passport, Problem, RealCircle, TryIt } from './Scenes';
import { SCENES } from './timing';

export const PAUSE_SECONDS = 0.9; // silence after each scene's narration
export const END_HOLD_SECONDS = 2.5; // the end card stays up after the last word

const PLAN: { component: React.FC; title: string; dark: boolean }[] = [
  { component: Hook, title: 'What it is', dark: true },
  { component: Problem, title: 'The problem', dark: true },
  { component: TryIt, title: 'Try it: no wallet', dark: false },
  { component: RealCircle, title: 'A real circle', dark: false },
  { component: Missed, title: 'A missed payment', dark: false },
  { component: Passport, title: 'Credit Passport', dark: false },
  { component: Close, title: 'Built with', dark: true },
];

export const sceneFrames = (fps: number) =>
  SCENES.map((s, i) => Math.ceil((s.seconds + (i === SCENES.length - 1 ? END_HOLD_SECONDS : PAUSE_SECONDS)) * fps));

const FadeIn: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const frame = useCurrentFrame();
  return <AbsoluteFill style={{ opacity: interpolate(frame, [0, 10], [0, 1], { extrapolateRight: 'clamp' }) }}>{children}</AbsoluteFill>;
};

export const QuietCircleVideo: React.FC = () => {
  const { fps } = useVideoConfig();
  const frames = sceneFrames(fps);
  return (
    <AbsoluteFill style={{ background: '#0a1f1d' }}>
      <Series>
        {PLAN.map((scene, i) => {
          const Scene = scene.component;
          const showChapter = i > 0 && i < PLAN.length;
          return (
            <Series.Sequence key={SCENES[i].audio} name={scene.title} durationInFrames={frames[i]}>
              <SceneProvider value={{ words: writtenWords(SCENES[i].words), name: scene.title }}>
                <FadeIn>
                  <Scene />
                  {showChapter ? <Chapter index={i + 1} title={scene.title} dark={scene.dark} /> : null}
                  <Captions dark={scene.dark} />
                </FadeIn>
                <Audio src={staticFile(SCENES[i].audio)} />
              </SceneProvider>
            </Series.Sequence>
          );
        })}
      </Series>
    </AbsoluteFill>
  );
};
