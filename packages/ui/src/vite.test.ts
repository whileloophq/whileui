import { readFileSync } from 'node:fs';
import { join, parse } from 'node:path';
import {
  RN_JSX_DEPENDENCIES,
  RN_PRIMITIVES_VITE_PACKAGES,
  createWhileUIVitePlugin,
  withWhileUIViteCompat,
} from './vite';

const manifest = JSON.parse(readFileSync(join(__dirname, '..', 'package.json'), 'utf8')) as {
  dependencies: Record<string, string>;
  peerDependenciesMeta: Record<string, { optional?: boolean }>;
};

test('prebundles every @rn-primitives package WhileUI depends on', () => {
  const declared = Object.keys(manifest.dependencies)
    .filter((name) => name.startsWith('@rn-primitives/'))
    .sort();
  expect([...RN_PRIMITIVES_VITE_PACKAGES].sort()).toEqual(declared);
});

test('puts the web file of a platform pair before its base, whatever the app lists', () => {
  const config = withWhileUIViteCompat({
    resolve: { extensions: ['.ts', '.tsx', '.js'] },
  });
  const extensions = (config.resolve as { extensions: string[] }).extensions;
  expect(extensions.indexOf('.web.js')).toBeLessThan(extensions.indexOf('.js'));
  expect(extensions.indexOf('.web.tsx')).toBeLessThan(extensions.indexOf('.tsx'));
  // The primitives publish `.web.mjs` and a CommonJS `.web.js` side by side.
  expect(extensions.indexOf('.web.mjs')).toBeLessThan(extensions.indexOf('.web.js'));
  expect(extensions.indexOf('.mjs')).toBeLessThan(extensions.indexOf('.js'));
});

test("keeps the app aliases in either form, and leaves react-native to Uniwind's plugin", () => {
  const fromMap = withWhileUIViteCompat({ resolve: { alias: { '@': '/src' } } });
  const fromList = withWhileUIViteCompat({
    resolve: { alias: [{ find: '@', replacement: '/src' }] },
  });
  for (const config of [fromMap, fromList]) {
    const alias = (config.resolve as { alias: { find: string | RegExp; replacement: string }[] })
      .alias;
    expect(alias[0]).toEqual({ find: '@', replacement: '/src' });
    // An alias of its own would win over Uniwind's, and no className would draw.
    expect(
      alias.some((entry) =>
        entry.find instanceof RegExp
          ? entry.find.test('react-native')
          : entry.find === 'react-native'
      )
    ).toBe(false);
  }
});

test("stops the build when Uniwind's plugin is missing, with the lines to add", () => {
  const plugin = createWhileUIVitePlugin() as {
    configResolved: (config: { root: string; plugins: { name: string }[] }) => void;
  };
  // An app root with Vite installed: the Vite fixture.
  const root = join(__dirname, '..', '..', '..', 'fixtures', 'vite-smoke');
  expect(() => plugin.configResolved({ root, plugins: [{ name: 'vite:react' }] })).toThrow(
    "uniwind({ cssEntryFile: './src/global.css' })"
  );
  const tailwind = { name: '@tailwindcss/vite:scan' };
  expect(() => plugin.configResolved({ root, plugins: [tailwind] })).toThrow();
  expect(() => plugin.configResolved({ root, plugins: [{ name: 'uniwind' }] })).toThrow();
  expect(() =>
    plugin.configResolved({ root, plugins: [tailwind, { name: 'uniwind' }] })
  ).not.toThrow();
});

test("hands react-native-svg React Native Web's asset registry, for the charts", () => {
  const alias = (
    withWhileUIViteCompat().resolve as { alias: { find: string | RegExp; replacement: string }[] }
  ).alias;
  const registry = alias.find(
    (entry) =>
      entry.find instanceof RegExp && entry.find.test('@react-native/assets-registry/registry')
  );
  expect(registry?.replacement).toBe('react-native-web/dist/modules/AssetRegistry');
});

test('leaves react-native-svg its Android-only require, so the web never loads it', () => {
  const { ignore } = (
    withWhileUIViteCompat().build as { commonjsOptions: { ignore: (id: string) => boolean } }
  ).commonjsOptions;
  expect(ignore('../fabric/NativeSvgSoundModule')).toBe(true);
  expect(ignore('./fabric/NativeSvgSoundModule.js')).toBe(false);
  expect(ignore('react-native')).toBe(false);
});

test("defines React Native's __DEV__ and global, and Expo's platform, as Metro does", () => {
  const plugin = createWhileUIVitePlugin() as {
    config: (config: object, env: { mode: string }) => { define: Record<string, string> };
  };
  expect(plugin.config({}, { mode: 'production' }).define.__DEV__).toBe('false');
  expect(plugin.config({}, { mode: 'development' }).define.__DEV__).toBe('true');
  expect(plugin.config({}, { mode: 'production' }).define.global).toBe('globalThis');
  // Expo's packages branch on it; without it their dev client's page stays blank.
  expect(plugin.config({}, { mode: 'development' }).define['process.env.EXPO_OS']).toBe('"web"');
});

// Reanimated reads what an animated style depends on from `__closure`, which only its Babel
// plugin writes: without it a Vite build never animates and a dev server throws.
describe("Reanimated's worklet plugin", () => {
  const STYLE = [
    "import { useAnimatedStyle } from 'react-native-reanimated';",
    'export const useFade = (opacity: { value: number }) =>',
    '  useAnimatedStyle(() => ({ opacity: opacity.value }));',
  ].join('\n');
  // This package has Babel and the plugin installed, as an app with Reanimated does.
  const plugin = createWhileUIVitePlugin({ root: join(__dirname, '..') });

  it("runs over the app's own files and WhileUI's that animate", async () => {
    for (const id of [
      '/app/src/fade.tsx',
      '/app/node_modules/@thewhileloop/whileui/dist/components/fade.js?v=1',
    ]) {
      const code = id.endsWith('.tsx') ? STYLE : STYLE.replace(': { value: number }', '');
      const result = (await plugin.transform(code, id)) as { code: string } | null;
      expect(result?.code).toContain('__closure');
    }
  });

  it('leaves other packages, and files that do not animate, alone', async () => {
    await expect(
      plugin.transform(STYLE, '/app/node_modules/some-library/dist/fade.js')
    ).resolves.toBeNull();
    await expect(plugin.transform('export const a = 1;', '/app/src/a.ts')).resolves.toBeNull();
  });

  it('says what to install when the app has no Babel', async () => {
    const bare = createWhileUIVitePlugin({ root: parse(__dirname).root });
    await expect(bare.transform(STYLE, '/app/src/fade.tsx')).rejects.toThrow(
      'bun add -d @babel/core'
    );
  });
});

test("prebundles a dev server's dependencies by the web files first, as a build does", () => {
  const esbuild = (
    withWhileUIViteCompat().optimizeDeps as { esbuildOptions: Record<string, unknown> }
  ).esbuildOptions;
  const extensions = esbuild.resolveExtensions as string[];
  // esbuild resolves a dependency's own relative imports; with its defaults it takes the
  // native file of a pair.
  expect(extensions.indexOf('.web.js')).toBeLessThan(extensions.indexOf('.js'));
  expect(extensions).toEqual(
    (withWhileUIViteCompat().resolve as { extensions: string[] }).extensions
  );
});

test('keeps the app plugins and adds the JSX transform after them', () => {
  const react = { name: 'vite:react' };
  const config = withWhileUIViteCompat({ plugins: [react] });
  const names = (config.plugins as { name: string }[]).map((plugin) => plugin.name);
  expect(names).toEqual(['vite:react', 'whileui-rn-primitives-jsx']);
  // Not through `esbuild.include`: narrowed, it stops the app's own TSX transforming.
  expect(config.esbuild).toBeUndefined();
});

test('the transform leaves every file but the JSX-shipping dependencies alone', async () => {
  const plugin = createWhileUIVitePlugin();
  await expect(plugin.transform('const a = 1;', '/app/src/main.tsx')).resolves.toBeNull();
  await expect(
    plugin.transform('const a = 1;', '/app/node_modules/react-native-web/dist/index.js')
  ).resolves.toBeNull();
  await expect(
    plugin.transform('const a = 1;', '/app/node_modules/react-native-calendars/lib/index.js')
  ).resolves.toBeNull();
});

test('names the dependencies that ship JSX, so the list is reviewable', () => {
  expect(RN_JSX_DEPENDENCIES).toEqual([
    '@rn-primitives/*',
    'react-native-calendars',
    'react-native-swipe-gestures',
  ]);
  // An optional peer: only the datepicker entry needs it.
  expect(manifest.peerDependenciesMeta['react-native-calendars']).toEqual({ optional: true });
});

test("keeps the app's own CommonJS ignore beside WhileUI's, in either form", () => {
  type Ignore = { commonjsOptions: { ignore: (id: string) => boolean } };
  const fromList = withWhileUIViteCompat({ build: { commonjsOptions: { ignore: ['fs'] } } });
  const fromFunction = withWhileUIViteCompat({
    build: { commonjsOptions: { ignore: (id: string) => id === 'fs' } },
  });
  for (const config of [fromList, fromFunction]) {
    const { ignore } = (config.build as Ignore).commonjsOptions;
    expect(ignore('fs')).toBe(true);
    expect(ignore('../fabric/NativeSvgSoundModule')).toBe(true);
    expect(ignore('react-native')).toBe(false);
  }
});

test("lets the app's own esbuild and CommonJS options win where WhileUI does not need them", () => {
  const config = withWhileUIViteCompat({
    optimizeDeps: { esbuildOptions: { jsx: 'transform', target: 'es2022' } },
    build: { commonjsOptions: { requireReturnsDefault: 'auto' } },
  });
  const esbuild = (config.optimizeDeps as { esbuildOptions: Record<string, unknown> })
    .esbuildOptions;
  // The primitives import React themselves, so either JSX runtime reads them.
  expect(esbuild).toMatchObject({ jsx: 'transform', target: 'es2022' });
  expect((esbuild.plugins as { name: string }[]).map((p) => p.name)).toEqual([
    'whileui-rn-primitives-jsx',
  ]);
  expect((config.build as { commonjsOptions: object }).commonjsOptions).toMatchObject({
    requireReturnsDefault: 'auto',
    transformMixedEsModules: true,
  });
  // Unset, it takes WhileUI's.
  expect(
    (withWhileUIViteCompat().optimizeDeps as { esbuildOptions: { jsx: string } }).esbuildOptions.jsx
  ).toBe('automatic');
});
