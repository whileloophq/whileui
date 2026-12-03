/**
 * Checks the package we would actually publish, not the workspace.
 *
 * The workspace lies in ways that only surface after `npm publish`. Bun hoists every
 * dependency to the root, so an import we never declared resolves here and fails for a
 * consumer. `packages/ui` is a symlink, so `files` is never enforced. And nothing in the
 * repo proves Tailwind can find our class names once `src` is gone.
 *
 * So: pack a real tarball, extract it somewhere with no `node_modules` above it, and ask
 * four questions of the result.
 */
import { execFileSync } from 'node:child_process';
import {
  closeSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  openSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PKG = join(ROOT, 'packages/ui');
const NPM_CACHE = join(tmpdir(), 'whileui-npm-cache');
// publint and attw are pinned root devDependencies. Run their installed binaries rather
// than `bunx <name>`, which would fetch whatever is latest if the install were missing.
const BIN = join(ROOT, 'node_modules/.bin');
mkdirSync(NPM_CACHE, { recursive: true });

// `maxBuffer` is explicit because the default truncates stdout at 64 kB, and attw's
// JSON report crosses that as soon as the export map grows. A truncated report parsed
// as JSON throws a SyntaxError that reads like a tooling bug rather than a size limit.
const run = (cmd, args, opts = {}) =>
  execFileSync(cmd, args, {
    encoding: 'utf8',
    stdio: 'pipe',
    maxBuffer: 64 * 1024 * 1024,
    ...opts,
  });

let failures = 0;
const pass = (msg) => console.log(`  ok    ${msg}`);
const fail = (msg, detail) => {
  failures++;
  console.log(`  FAIL  ${msg}`);
  if (detail) console.log(String(detail).replace(/^/gm, '        '));
};
const step = (msg) => console.log(`\n${msg}`);

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full)));
    else out.push(full);
  }
  return out;
}

// ---------------------------------------------------------------------------

step('Packing');
run('npm', ['run', 'build'], { cwd: ROOT });
const packed = JSON.parse(
  run('npm', ['pack', '--json', '--cache', NPM_CACHE, '--pack-destination', tmpdir()], { cwd: PKG })
);
const tarball = join(tmpdir(), packed[0].filename);
console.log(
  `  ${packed[0].filename} — ${packed[0].files.length} files, ${(packed[0].size / 1024) | 0} kB`
);

const work = mkdtempSync(join(tmpdir(), 'whileui-pkg-'));
run('tar', ['-xzf', tarball, '-C', work]);
const installed = join(work, 'package');
const manifest = JSON.parse(readFileSync(join(installed, 'package.json'), 'utf8'));

try {
  // -------------------------------------------------------------------------
  step('Every entry in the export map exists in the tarball');

  for (const [subpath, entry] of Object.entries(manifest.exports)) {
    const targets = typeof entry === 'string' ? [entry] : Object.values(entry);
    for (const target of targets) {
      if (!target.includes('*')) {
        if (existsSync(join(installed, target))) pass(`${subpath} → ${target}`);
        else fail(`${subpath} → ${target} is missing from the package`);
        continue;
      }
      // A wildcard promises every directory under it, so check each one: a single
      // example passed while another directory shipped without its types.
      const [prefix, suffix] = target.split('*');
      const parent = join(installed, prefix);
      const dirs = existsSync(parent)
        ? (await readdir(parent, { withFileTypes: true }))
            .filter((dirent) => dirent.isDirectory())
            .map((dirent) => dirent.name)
        : [];
      if (dirs.length === 0) {
        fail(`${subpath} → ${target} matches no directory in the package`);
        continue;
      }
      const missing = dirs.filter((dir) => !existsSync(join(installed, prefix + dir + suffix)));
      if (missing.length === 0) pass(`${subpath} → ${target} for all ${dirs.length} directories`);
      else fail(`${subpath} → ${target} is missing for: ${missing.join(', ')}`);
    }
  }

  // `lib`, `behavior` and `parts` are private (`docs/architecture.md` > The core entry): what
  // needs no renderer is in `./core`, the behaviour hooks ship from the root entry, and the
  // rest is reached through the components. An entry into one would make every internal
  // module a public API.
  const PRIVATE = ['lib', 'behavior', 'parts'];
  const privateEntries = Object.entries(manifest.exports).filter(([subpath, entry]) =>
    PRIVATE.some(
      (dir) =>
        subpath === `./${dir}` ||
        subpath.startsWith(`./${dir}/`) ||
        JSON.stringify(entry).includes(`/dist/${dir}/`)
    )
  );
  if (privateEntries.length === 0)
    pass('lib, behavior and parts stay private: no entry reaches them');
  else fail(`the export map opens ${privateEntries.map(([subpath]) => subpath).join(', ')}`);

  // -------------------------------------------------------------------------
  step('Every platform pair ships both halves');

  // tsc emits a `.web.tsx` beside its base as two plain files, and Metro picks the web one
  // in `node_modules` by extension. A pair with a half missing from the tarball would fall
  // back to the other platform's implementation without an error.
  const distFiles = await walk(join(installed, 'dist'));
  const webHalves = distFiles.filter((file) => /\.web\.(js|d\.ts)$/.test(file));
  if (webHalves.length === 0) fail('no .web files in dist; the Select pair should be there');
  for (const web of webHalves) {
    const base = web.replace(/\.web\.(js|d\.ts)$/, '.$1');
    const shown = relative(installed, web);
    if (existsSync(base)) pass(`${shown} beside its base`);
    else fail(`${shown} has no base file in the package`);
  }

  // -------------------------------------------------------------------------
  step('Agent docs ship and describe this version');

  // llms-full.txt is the README verbatim, so it has no version header to compare.
  const agentDir = join(installed, 'dist/agent');
  const versioned = (file) =>
    readFileSync(join(agentDir, file), 'utf8').startsWith(`# WhileUI ${manifest.version}\n`);
  for (const file of ['llms.txt', 'llms-components.txt', 'llms-full.txt']) {
    const ok = existsSync(join(agentDir, file)) && (file === 'llms-full.txt' || versioned(file));
    if (ok) pass(`dist/agent/${file}`);
    else fail(`dist/agent/${file} is missing or names another version`);
  }
  const catalog = JSON.parse(readFileSync(join(installed, 'dist/agent/catalog.json'), 'utf8'));
  if (catalog.version === manifest.version && catalog.components.length > 0) {
    pass(`catalog.json: ${catalog.components.length} components at ${catalog.version}`);
  } else {
    fail(`catalog.json describes ${catalog.version}, the package is ${manifest.version}`);
  }

  // -------------------------------------------------------------------------
  step('The licence ships');

  // MIT requires the notice to travel with the code; npm does not add it from the repo root.
  const licence = join(installed, 'LICENSE');
  if (existsSync(licence) && /MIT License/.test(readFileSync(licence, 'utf8'))) pass('LICENSE');
  else fail('LICENSE is missing from the package', 'the build copies it from the repo root');

  // -------------------------------------------------------------------------
  step('Every bare import is a declared dependency or peer');

  const declared = new Set([
    ...Object.keys(manifest.dependencies ?? {}),
    ...Object.keys(manifest.peerDependencies ?? {}),
  ]);
  const files = (await walk(join(installed, 'dist'))).filter((f) => f.endsWith('.js'));
  const undeclared = new Map();

  for (const file of files) {
    // Strip comments first. Several files document their own usage in JSDoc
    // (`import { PortalHost } from '@thewhileloop/whileui'`), and a scanner that counts
    // those reports the package as depending on itself.
    const source = readFileSync(file, 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/^\s*\/\/.*$/gm, '');

    const specifiers = [
      ...source.matchAll(/\b(?:from|import)\s*\(?\s*["']([^"']+)["']/g),
      ...source.matchAll(/\brequire\s*\(\s*["']([^"']+)["']/g),
    ];

    for (const match of specifiers) {
      const spec = match[1];
      // `${…}` is a template literal the CLI prints as example code, not an import.
      if (spec.startsWith('.') || spec.startsWith('node:') || spec.includes('${')) continue;
      // `pkg/sub/path` is still the `pkg` dependency; `@scope/pkg/sub` keeps two segments.
      const parts = spec.split('/');
      const name = spec.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0];
      if (!declared.has(name)) {
        if (!undeclared.has(name)) undeclared.set(name, relative(installed, file));
      }
    }
  }

  if (undeclared.size === 0) pass(`${files.length} files import nothing undeclared`);
  else
    for (const [name, where] of undeclared)
      fail(`"${name}" is imported but not declared`, `first seen in ${where}`);

  // -------------------------------------------------------------------------
  step('Tailwind finds our class names through whileui.css, with no src/ to scan');

  // The monorepo points `@source` at `packages/ui/src`. A consumer has only `dist`, so
  // this is the first time that path is exercised. If it fails, every consumer gets
  // structurally correct, completely unstyled components.
  // `@import "tailwindcss"` resolves relative to the CSS file, so the file has to live
  // somewhere `tailwindcss` is installed. `@source` is absolute and points at the
  // extracted tarball — that is the part actually under test.
  const cssDir = join(ROOT, 'node_modules', '.verify-package');
  mkdirSync(cssDir, { recursive: true });
  const cssIn = join(cssDir, 'in.css');
  const cssOut = join(cssDir, 'out.css');
  // The semantic utilities only exist if the consumer defines the tokens behind them,
  // so declare a couple the way a real app's `global.css` would. `rounded-full` needs
  // nothing and proves the scan itself reached `dist`.
  writeFileSync(
    cssIn,
    [
      // `source(none)` disables automatic detection. Without it Tailwind walks up from the
      // CSS file and scans this repo, so the check passes even when the tarball is empty —
      // which is exactly what happened the first time.
      '@import "tailwindcss" source(none);',
      // What the README tells an app to write. Its `@source` is relative to the shipped
      // stylesheet, so this proves the file lands next to the code it points at.
      `@import "${installed}/dist/whileui.css";`,
      '@theme {',
      '  --color-primary: oklch(0.5 0 0);',
      '  --color-muted-foreground: oklch(0.6 0 0);',
      '}',
      '',
    ].join('\n')
  );
  try {
    run('bunx', ['@tailwindcss/cli', '-i', cssIn, '-o', cssOut], { cwd: ROOT });
    const css = readFileSync(cssOut, 'utf8');
    // Classes that appear in our components and nowhere in this fixture's own CSS.
    const expected = ['bg-primary', 'text-muted-foreground', 'rounded-full'];
    const missing = expected.filter((c) => !css.includes(`.${c}`));
    if (missing.length === 0) pass(`generated utilities for ${expected.join(', ')}`);
    else fail(`Tailwind did not generate: ${missing.join(', ')}`, 'dist is not scannable');
  } catch (error) {
    fail('Tailwind CLI failed', error.stderr || error.message);
  }

  // -------------------------------------------------------------------------
  step('The CLI runs from the tarball in plain Node');

  // `npx @thewhileloop/whileui init` runs this before anything else is installed, so it
  // must need nothing beside itself: no extensionless imports, no dependencies.
  const cli = join(installed, manifest.bin.whileui);
  if (readFileSync(cli, 'utf8').startsWith('#!/usr/bin/env node\n'))
    pass(`${manifest.bin.whileui} has a node shebang`);
  else fail(`${manifest.bin.whileui} has no shebang, so npx cannot run it`);
  try {
    const theme = run('node', [cli, 'theme', '--brand', '#0f766e'], { cwd: work });
    if (theme.includes('--color-primary:')) pass('`whileui theme` prints a theme');
    else fail('`whileui theme` printed no theme', theme.slice(0, 400));
  } catch (error) {
    fail('`whileui theme` failed', error.stderr || error.message);
  }

  // -------------------------------------------------------------------------
  step('The core runs from the tarball under Bun, with no renderer');

  // `docs/architecture.md` > The core entry: `./core` needs no React Native, no renderer and no frame
  // clock. Bun has none of them, and this copy has no `node_modules` to lean on, so a
  // host global or a dependency the lint rules missed fails here.
  const coreProbe = join(work, 'core-probe.mjs');
  writeFileSync(
    coreProbe,
    `const core = await import(${JSON.stringify(join(installed, manifest.exports['./core'].import))});
const preset = core.themeFromSeeds({
  name: 'probe',
  description: 'probe',
  light: { background: '#ffffff', foreground: '#111111', primary: '#0f766e' },
});
if (!core.themePresetToCss(preset).includes('--color-primary:')) throw new Error('no theme CSS');
let presses = 0;
core.enableAgentControls();
core.registerAgentControl({ kind: 'button', label: 'Save', read: () => ({}), actions: { press: () => presses++ } });
const result = await core.agentAct([{ label: 'Save', action: 'press' }]);
if (!result.ok || presses !== 1) throw new Error('the agent could not press: ' + JSON.stringify(result));
console.log(typeof requestAnimationFrame === 'undefined' ? 'no frame clock' : 'frame clock');
`
  );
  try {
    const out = run('bun', [coreProbe], { cwd: work }).trim();
    pass(`builds a theme and runs an agent action (${out})`);
  } catch (error) {
    fail('the core does not run under Bun', error.stderr || error.message);
  }

  // -------------------------------------------------------------------------
  step('publint');
  try {
    const out = run(join(BIN, 'publint'), ['--strict'], { cwd: PKG });
    if (/Suggestions|Warnings|Errors/.test(out)) fail('publint had something to say', out);
    else pass('clean');
  } catch (error) {
    fail('publint reported problems', error.stdout || error.message);
  }

  // -------------------------------------------------------------------------
  step('Types resolve the way the JavaScript does');
  {
    // attw exits non-zero whenever it finds anything, including things we accept, so
    // read its JSON and decide for ourselves. Write stdout straight to disk: the stdout
    // attached to a non-zero child result was still cut at 64 kB with a larger
    // maxBuffer, which turned a valid report into invalid JSON.
    const reportPath = join(work, 'attw.json');
    const reportFd = openSync(reportPath, 'w');
    try {
      // A stylesheet has no types to resolve; attw would report every mode as missing.
      run(
        join(BIN, 'attw'),
        ['--pack', '.', '-f', 'json', '--exclude-entrypoints', './whileui.css'],
        {
          cwd: PKG,
          stdio: ['ignore', reportFd, 'pipe'],
        }
      );
    } catch {
      // A non-zero exit is expected when the report contains accepted non-bundler
      // findings. The JSON on disk decides whether the package passes.
    } finally {
      closeSync(reportFd);
    }
    const raw = readFileSync(reportPath, 'utf8');
    // Skip anything printed before the report, so a stray log line is not a parse error.
    const start = raw?.indexOf('{') ?? -1;
    let problems = null;
    if (start >= 0) {
      try {
        problems = Object.values(JSON.parse(raw.slice(start)).problems ?? {}).flat();
      } catch (error) {
        // Say which failure this is. A truncated or non-JSON report is a problem with
        // this script, not with the package being checked.
        fail('attw report could not be parsed', `${error.message}\n${raw.slice(-400)}`);
        problems = [];
      }
    }

    if (problems === null) {
      fail('attw produced no report', raw);
    } else {
      // `bundler` is the only resolution our consumers use: Metro and Vite both. The
      // others are reported, not gated —
      //   node16   the emitted `.d.ts` use extensionless relative imports, which that
      //            mode rejects. Fixing it means `.js` suffixes throughout source.
      //   node16-cjs / node10  we are ESM-only and target modern toolchains.
      const gated = problems.filter(
        (p) => p.resolutionKind === 'bundler' || p.resolutionOption === 'bundler'
      );

      const summary = Object.entries(
        problems.reduce((acc, p) => {
          const mode = p.resolutionKind ?? p.resolutionOption ?? '?';
          acc[`${p.kind} (${mode})`] = (acc[`${p.kind} (${mode})`] ?? 0) + 1;
          return acc;
        }, {})
      )
        .map(([k, n]) => `${k} ×${n}`)
        .join(', ');

      if (gated.length === 0) pass(`bundler resolution is clean — known elsewhere: ${summary}`);
      else fail(`${gated.length} problem(s) in bundler resolution`, summary);
    }
  }
} finally {
  rmSync(work, { recursive: true, force: true });
  rmSync(join(ROOT, 'node_modules', '.verify-package'), { recursive: true, force: true });
  rmSync(tarball, { force: true });
}

// ---------------------------------------------------------------------------
step('@thewhileloop/whileui-mcp ships a runnable server');

const MCP = join(ROOT, 'packages/mcp');
const mcpManifest = JSON.parse(readFileSync(join(MCP, 'package.json'), 'utf8'));
const [mcpPack] = JSON.parse(
  run('npm', ['pack', '--dry-run', '--json', '--cache', NPM_CACHE], { cwd: MCP })
);
const mcpFiles = new Set(mcpPack.files.map((file) => file.path));
const bin = mcpManifest.bin['whileui-mcp'];
for (const file of [bin, 'dist/server.js', 'dist/catalog.js', 'README.md']) {
  if (mcpFiles.has(file)) pass(file);
  else fail(`${file} is missing from the MCP package`);
}
if (readFileSync(join(MCP, bin), 'utf8').startsWith('#!/usr/bin/env node\n'))
  pass(`${bin} has a node shebang`);
else fail(`${bin} has no shebang, so npx cannot run it`);
const stray = [...mcpFiles].filter((file) => /\.test\.|^src\/|^test\//.test(file));
if (stray.length === 0) pass('no sources or tests in the package');
else fail('sources or tests ship in the MCP package', stray.join(', '));

console.log('');
if (failures > 0) {
  console.log(`${failures} problem${failures === 1 ? '' : 's'} with the published package.`);
  process.exit(1);
}
console.log('Package is publishable.');
