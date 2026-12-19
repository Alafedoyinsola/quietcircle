// Regenerates src/timing.ts from ../audio (scene mp3s and edge-tts word timings).
// Run from demo/video: node scripts/timing.cjs
const fs = require('fs');
const cp = require('child_process');
const path = require('path');

const AUDIO = path.join(__dirname, '..', '..', 'audio');
const scenes = fs.readdirSync(AUDIO).filter((f) => /^0\d-.*\.mp3$/.test(f)).sort();
let out =
  '// Generated from ../audio (edge-tts word timings). Words are [text, start, end] in seconds.\n' +
  'export type Word = readonly [string, number, number];\n' +
  'export const SCENES: {audio: string; seconds: number; words: Word[]}[] = [\n';
for (const f of scenes) {
  const file = path.join(AUDIO, f);
  const seconds = parseFloat(cp.execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString());
  const words = fs
    .readFileSync(file.replace(/\.mp3$/, '.words.json'), 'utf8')
    .trim()
    .split('\n')
    .map((l) => JSON.parse(l))
    .map((w) => [w.text, +(w.offset / 1e7).toFixed(2), +((w.offset + w.duration) / 1e7).toFixed(2)]);
  out += `  {audio: ${JSON.stringify(f)}, seconds: ${seconds.toFixed(2)}, words: ${JSON.stringify(words)}},\n`;
}
fs.writeFileSync(path.join(__dirname, '..', 'src', 'timing.ts'), out + '];\n');
console.log(`wrote ${scenes.length} scenes`);
