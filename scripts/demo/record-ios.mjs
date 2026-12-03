/**
 * Records a README clip on the booted iOS simulator, sets the phone in a frame on a soft
 * background, and encodes it twice: an MP4 for GitHub, which plays it sharp, and an
 * animated WebP for places that show only images, such as the npm page. Not a test.
 *
 *   bunx expo run:ios --configuration Release   (in the app)
 *   node scripts/demo/record-ios.mjs <flow.yaml> <out-base>
 *   node scripts/demo/record-ios.mjs <recording.mp4> <out-base>   # re-frame a take
 *
 * The flow marks the clip with `startRecording` and `stopRecording`, so the app's launch is
 * left out, and launches the app with `ShowTouches`, so every touch is drawn. To record by
 * hand instead, launch it with `xcrun simctl launch booted <bundle id> -ShowTouches YES`,
 * record with `xcrun simctl io booted recordVideo`, and pass that file. `<out-base>` gains
 * `.mp4` and `.webp`. The status bar is set to 9:41 with a full battery before recording.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const [source, outBase] = process.argv.slice(2);
if (!source || !outBase) {
  console.error('Usage: node scripts/demo/record-ios.mjs <flow.yaml|recording.mp4> <out-base>');
  process.exit(1);
}

const work = mkdtempSync(join(tmpdir(), 'whileui-demo-'));
const ffmpeg = (args) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args]);

/** Runs the flow and returns the recording Maestro saved under its output folder. */
function record() {
  execFileSync('xcrun', [
    'simctl',
    'status_bar',
    'booted',
    'override',
    '--time',
    '9:41',
    '--dataNetwork',
    'wifi',
    '--wifiBars',
    '3',
    '--cellularBars',
    '4',
    '--batteryState',
    'charged',
    '--batteryLevel',
    '100',
  ]);
  const output = join(work, 'maestro');
  execFileSync(
    'maestro',
    ['--platform', 'ios', 'test', '--test-output-dir', output, resolve(source)],
    { stdio: 'inherit' }
  );
  const recording = readdirSync(output, { recursive: true }).find((file) => file.endsWith('.mp4'));
  if (!recording) throw new Error(`The flow saved no recording under ${output}`);
  return join(output, recording);
}

const input = source.endsWith('.mp4') ? source : record();

// The frame, in pixels of the MP4: the screen at 600 wide, its corners rounded like the
// device's, a thin bezel, and room around it for the shadow.
const SCREEN = { width: 600, height: 1304, radius: 86 };
const BEZEL = 12;
const PAD = 64;
const WIDTH = SCREEN.width + 2 * (BEZEL + PAD);
const HEIGHT = SCREEN.height + 2 * (BEZEL + PAD);

/** A `geq` expression for a rounded rectangle, anti-aliased at its edge: 255 in, 0 out. */
function roundedRect({ cx, cy, width, height, radius }) {
  const dx = `max(abs(X-${cx})-${width / 2 - radius},0)`;
  const dy = `max(abs(Y-${cy})-${height / 2 - radius},0)`;
  return `clip(${radius}-hypot(${dx},${dy})+0.5,0,1)*255`;
}

const mask = join(work, 'mask.png');
ffmpeg([
  '-f',
  'lavfi',
  '-i',
  `color=c=black:s=${SCREEN.width}x${SCREEN.height}:d=1,format=gray,geq=lum='${roundedRect({
    cx: SCREEN.width / 2 - 0.5,
    cy: SCREEN.height / 2 - 0.5,
    ...SCREEN,
  })}'`,
  '-frames:v',
  '1',
  mask,
]);

const body = (offsetY) =>
  roundedRect({
    cx: WIDTH / 2 - 0.5,
    cy: HEIGHT / 2 - 0.5 + offsetY,
    width: SCREEN.width + 2 * BEZEL,
    height: SCREEN.height + 2 * BEZEL,
    radius: SCREEN.radius + BEZEL,
  });
const size = `${WIDTH}x${HEIGHT}`;
const backdrop = join(work, 'backdrop.png');
ffmpeg([
  '-filter_complex',
  [
    `color=c=0xEAE6DF:s=${size}:d=1,format=rgba[base]`,
    `color=c=black:s=${size}:d=1,format=gray,geq=lum='${body(18)}',gblur=sigma=26[shadowAlpha]`,
    `color=c=black:s=${size}:d=1,format=rgba[shadowColour]`,
    `[shadowColour][shadowAlpha]alphamerge,colorchannelmixer=aa=0.32[shadow]`,
    `color=c=black:s=${size}:d=1,format=gray,geq=lum='${body(0)}'[bezelAlpha]`,
    `color=c=0x141414:s=${size}:d=1,format=rgba[bezelColour]`,
    `[bezelColour][bezelAlpha]alphamerge[bezel]`,
    `[base][shadow]overlay[withShadow]`,
    `[withShadow][bezel]overlay`,
  ].join(';'),
  '-frames:v',
  '1',
  backdrop,
]);

// Each loop ends on a clear state.
const hold = 'tpad=stop_mode=clone:stop_duration=1.5';
const framed = (fps) =>
  [
    `[0]fps=${fps},scale=${SCREEN.width}:${SCREEN.height}:flags=lanczos,format=rgba[screen]`,
    `[2]format=gray[mask]`,
    `[screen][mask]alphamerge[rounded]`,
    `[1][rounded]overlay=x=${PAD + BEZEL}:y=${PAD + BEZEL}:shortest=1,${hold}`,
  ].join(';');
// The looped stills last exactly as long as the clip, or the encode never ends.
const duration = execFileSync('ffprobe', [
  '-v',
  'error',
  '-show_entries',
  'format=duration',
  '-of',
  'csv=p=0',
  input,
])
  .toString()
  .trim();
const still = (file) => ['-loop', '1', '-t', duration, '-i', file];
const inputs = ['-i', input, ...still(backdrop), ...still(mask)];

// GitHub: 60 frames a second, sharp at the README's width on a high-density screen.
ffmpeg([
  ...inputs,
  '-filter_complex',
  `${framed(60)},format=yuv420p`,
  '-c:v',
  'libx264',
  '-profile:v',
  'high',
  '-crf',
  '18',
  '-preset',
  'slow',
  '-movflags',
  '+faststart',
  '-an',
  `${outBase}.mp4`,
]);

// Images only: 24 frames a second at a smaller size keeps the file a few megabytes.
ffmpeg([
  ...inputs,
  '-filter_complex',
  `${framed(24)},scale=${Math.round(WIDTH * 0.66)}:-2:flags=lanczos`,
  '-c:v',
  'libwebp_anim',
  '-loop',
  '0',
  '-q:v',
  '82',
  '-compression_level',
  '6',
  '-an',
  `${outBase}.webp`,
]);

for (const file of [`${outBase}.mp4`, `${outBase}.webp`]) {
  console.log(`${file}: ${(statSync(file).size / 1e6).toFixed(1)} MB`);
}
