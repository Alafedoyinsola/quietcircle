# QuietCircle demo video

A [Remotion](https://www.remotion.dev) project (built following the official
[remotion-dev/skills](https://github.com/remotion-dev/skills) agent skills). It combines real
screenshots of the app with motion graphics, timed word by word to the narration.

- `src/Scenes.tsx`: the 7 scenes, matching [`../script.md`](../script.md).
- `src/lib.tsx`: word-synced timing (`useAt`), browser window with camera moves, highlights,
  decryption reveals, captions.
- `src/CircleDiagram.tsx`: the animated savings circle.
- `src/timing.ts`: narration length and word timings per scene, generated from `../audio`.
- `src/rects.ts` and `public/shots/`: screenshots of the app and element positions in them. They were taken on a local copy of BNB testnet with a stand-in wallet, so decrypted values are animated, and the video says so on screen.
- `public/0*.mp3`: the narration, one file per scene.

Preview and edit: `npm run dev` (Remotion Studio).

Render:

```sh
npx remotion render QuietCircleDemo out/quietcircle-demo.mp4 --codec=h264 --crf=18
```

On Windows, Remotion's bundled headless browser fails to start from a very long folder path. If
the render says `chrome-headless-shell.exe ENOENT`, copy `package.json`, `package-lock.json`,
`remotion.config.ts`, `tsconfig.json`, `src` and `public` to a short folder, run `npm ci`, and
render there.

After regenerating the narration (`../make_audio.py`), copy the new `../audio/0*.mp3` into
`public/` and run `node scripts/timing.cjs` so the scenes follow the new timings.
