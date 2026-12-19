import { Composition } from 'remotion';

import { QuietCircleVideo, sceneFrames } from './Video';

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="QuietCircleDemo"
      component={QuietCircleVideo}
      durationInFrames={sceneFrames(30).reduce((a, b) => a + b, 0)}
      fps={30}
      width={1920}
      height={1080}
    />
  );
};
