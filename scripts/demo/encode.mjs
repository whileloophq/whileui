/**
 * Turns a screen recording into the animated WebP the README shows: 15 frames a second,
 * scaled to a width that stays sharp beside the others, holding its last frame for a
 * moment so each loop ends on a clear state, and looping. A WebP is about a third of the
 * GIF it replaces.
 *
 *   node scripts/demo/encode.mjs <in.mp4|in.webm> <out.webp> [width=360] [speed=1] [start=0]
 *
 * `start` drops that many seconds from the front, where a recorder waits for the app.
 */
import { execFileSync } from 'node:child_process';

const [input, output, width = '360', speed = '1', start = '0'] = process.argv.slice(2);
if (!input || !output) {
  console.error('Usage: node scripts/demo/encode.mjs <in> <out.webp> [width] [speed] [start]');
  process.exit(1);
}

execFileSync(
  'ffmpeg',
  [
    '-y',
    '-ss',
    start,
    '-i',
    input,
    '-vf',
    `setpts=PTS/${speed},fps=15,scale=${width}:-2:flags=lanczos,tpad=stop_mode=clone:stop_duration=1.5`,
    '-c:v',
    'libwebp_anim',
    '-loop',
    '0',
    '-q:v',
    '70',
    '-compression_level',
    '6',
    '-an',
    output,
  ],
  { stdio: 'inherit' }
);
