// Metro bundles every module the root entry reaches, used or not, unless an app turns on
// tree shaking. So a package that one part needs must not be reachable from the root entry:
// the date pickers' calendar library and the charts' SVG each have their own entry, and the
// theme's colour maths needs no library at all. This walks the source as Metro would.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..', 'src');

/** Packages that only an optional entry, or nothing, may reach. */
const KEPT_OUT = [
  'react-native-calendars',
  'react-native-svg',
  'markdown-it',
  'expo-router',
  'culori',
];

function resolveFile(base) {
  // A platform pair's `.web` file ships to the browser, so it is walked as well.
  return ['.tsx', '.ts', '/index.ts', '/index.tsx']
    .map((ending) => base + ending)
    .filter((file) => existsSync(file))
    .flatMap((file) => [file, file.replace(/\.tsx?$/, (ext) => `.web${ext}`)])
    .filter((file) => existsSync(file));
}

/**
 * What the entry reaches: every module file, and every package imported along the way,
 * mapped to one file that imports it.
 */
function reach(entry) {
  const seen = new Set();
  const packages = new Map();
  const visit = (file) => {
    if (seen.has(file)) return;
    seen.add(file);
    const source = readFileSync(file, 'utf8');
    // `import type` and `export type` are erased: they reach nothing at runtime.
    const imports = source.matchAll(
      /^\s*(?:import|export)\s+(?!type\b)(?:[^'";]*?\sfrom\s+)?['"]([^'"]+)['"]/gm
    );
    for (const [, spec] of imports) {
      if (spec.startsWith('.')) {
        resolveFile(resolve(dirname(file), spec)).forEach(visit);
        continue;
      }
      const name = spec.startsWith('@')
        ? spec.split('/').slice(0, 2).join('/')
        : spec.split('/')[0];
      if (!packages.has(name)) packages.set(name, file.slice(SRC.length + 1));
    }
  };
  visit(join(SRC, entry));
  return { files: seen, packages };
}

function packagesReachedFrom(entry) {
  return reach(entry).packages;
}

test('the root entry reaches no optional peer and no package only one entry needs', () => {
  const reached = packagesReachedFrom('index.ts');
  const leaks = KEPT_OUT.filter((name) => reached.has(name)).map(
    (name) => `${name} (imported by ${reached.get(name)})`
  );
  assert.deepEqual(leaks, []);
});

test('the optional entries reach what they are for', () => {
  assert.ok(packagesReachedFrom('datepicker.ts').has('react-native-calendars'));
  assert.ok(packagesReachedFrom('charts.ts').has('react-native-svg'));
  assert.ok(packagesReachedFrom('expo-router.tsx').has('expo-router'));
});

// An app importing components one path at a time takes the root from `./provider`; through
// the `blocks/layout` barrel it would bundle every layout block as well.
test('the provider entry reaches no other block, and no component but what a toast draws', () => {
  const extra = [...reach('provider.ts').files]
    .map((file) => file.slice(SRC.length + 1))
    .filter((file) => /^(blocks|components)\//.test(file))
    .filter((file) => !/^blocks\/layout\/whileui-provider\./.test(file))
    .filter((file) => !/^components\/(toast|text|pressable)\//.test(file));
  assert.deepEqual(extra, []);
});

// `docs/architecture.md` > The core entry: the core needs no renderer. Lint holds each file's own
// imports; this holds what they reach, as Metro resolves it, `.web` files included, and
// still holds when a line disables the lint rule.
// Outside the core, these modules hold behaviour and class logic that draw nothing.
// They reach React and the class libraries only, so a second renderer could take them as
// they are. A module that needs the renderer moves off this list in the change that says why.
const RENDERER_FREE_MODULES = [
  'lib/agent-control.ts',
  'behavior/carousel.ts',
  'lib/class-overrides.ts',
  'lib/cn.ts',
  'lib/compose-event-handlers.ts',
  'behavior/disclosure.ts',
  'lib/edge-fade-mask.ts',
  'behavior/focus-chain.ts',
  'lib/focus-ring.ts',
  'lib/font-context.ts',
  'behavior/hold-to-repeat.ts',
  'lib/interaction-tokens.ts',
  'behavior/multi-selection.ts',
  'lib/node-text.ts',
  'lib/pending-action.ts',
  'lib/radix-content-name.ts',
  'lib/ref-types.ts',
  'lib/tap-only.ts',
  'lib/toast-hold.ts',
  'lib/tv.ts',
  'lib/use-debounced-search.ts',
  'lib/web-autofill.ts',
];
const RENDERER_FREE_PACKAGES = new Set(['react', 'clsx', 'tailwind-merge', 'tailwind-variants']);

test('the renderer-free modules outside the core reach React and the class libraries only', () => {
  const leaks = RENDERER_FREE_MODULES.flatMap((name) => {
    assert.ok(existsSync(join(SRC, name)), `${name} is listed but does not exist`);
    const { files, packages } = reach(name);
    return [
      ...[...packages]
        .filter(([pkg]) => !RENDERER_FREE_PACKAGES.has(pkg))
        .map(([pkg, by]) => `${name} reaches the package ${pkg} (through ${by})`),
      ...[...files]
        .filter((file) => /\.web\.tsx?$/.test(file))
        .map((file) => `${name} reaches ${file.slice(SRC.length + 1)}`),
    ];
  });
  assert.deepEqual(leaks, []);
});

test('the core reaches nothing outside itself: no package, no other module, no .web file', () => {
  const CORE = join(SRC, 'core');
  const modules = readdirSync(CORE).filter((name) => /^[^.]+\.ts$/.test(name));
  assert.ok(modules.length >= 9, `expected the core's modules, found ${modules.length}`);
  const leaks = modules.flatMap((name) => {
    const { files, packages } = reach(join('core', name));
    const strays = [...files].filter(
      (file) => !file.startsWith(CORE + '/') || /\.web\.tsx?$/.test(file)
    );
    return [
      ...[...packages].map(([pkg, by]) => `${name} reaches the package ${pkg} (through ${by})`),
      ...strays.map((file) => `${name} reaches ${file.slice(SRC.length + 1)}`),
    ];
  });
  assert.deepEqual(leaks, []);
});
