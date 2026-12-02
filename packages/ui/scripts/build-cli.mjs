/* global Bun */
/**
 * Bundles the CLI into one file with everything it imports.
 * `npx @thewhileloop/whileui init` runs it before the app has installed anything, and
 * tsc's per-file output imports without extensions, which plain Node cannot load.
 * Quiet on success: `npm pack --json` runs this, and anything on stdout corrupts its JSON.
 */
const result = await Bun.build({
  entrypoints: ['src/cli/index.ts'],
  outdir: 'dist',
  naming: 'cli.js',
  target: 'node',
});
if (!result.success) {
  for (const log of result.logs) console.error(log);
  process.exit(1);
}
