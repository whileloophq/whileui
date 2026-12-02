/**
 * Joins the seven look stills from e2e/maestro/demo/looks.yaml into the README's strip:
 * one row, in the order the screenshots are numbered, with transparent gaps so it sits on
 * GitHub's light and dark themes alike.
 *
 *   node scripts/demo/strip.mjs <folder with look-*.png> <out.webp> [width-per-still=300]
 */
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

const [folder, output, width = '300'] = process.argv.slice(2);
if (!folder || !output) {
  console.error('Usage: node scripts/demo/strip.mjs <folder> <out.webp> [width-per-still]');
  process.exit(1);
}

const stills = readdirSync(folder)
  .filter((name) => /^look-\d+-.+\.png$/.test(name))
  .sort((a, b) => Number(a.split('-')[1]) - Number(b.split('-')[1]));
if (stills.length === 0) throw new Error(`No look-*.png in ${folder}`);

execFileSync(
  'ffmpeg',
  [
    '-y',
    ...stills.flatMap((name) => ['-i', join(folder, name)]),
    '-filter_complex',
    [
      ...stills.map(
        (_, i) => `[${i}]scale=${width}:-2,format=rgba,pad=iw+16:ih:0:0:color=0x00000000[s${i}]`
      ),
      `${stills.map((_, i) => `[s${i}]`).join('')}hstack=inputs=${stills.length}`,
    ].join(';'),
    '-c:v',
    'libwebp',
    '-q:v',
    '82',
    '-frames:v',
    '1',
    output,
  ],
  { stdio: 'inherit' }
);
