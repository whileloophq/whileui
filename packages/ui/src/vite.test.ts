import { readFileSync } from 'node:fs';
import { join } from 'node:path';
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

test('aliases exactly react-native, and keeps the app aliases in either form', () => {
  const fromMap = withWhileUIViteCompat({ resolve: { alias: { '@': '/src' } } });
  const fromList = withWhileUIViteCompat({
    resolve: { alias: [{ find: '@', replacement: '/src' }] },
  });
  for (const config of [fromMap, fromList]) {
    const alias = (config.resolve as { alias: { find: string | RegExp; replacement: string }[] })
      .alias;
    expect(alias[0]).toEqual({ find: '@', replacement: '/src' });
    const rn = alias[1].find as RegExp;
    expect(rn.test('react-native')).toBe(true);
    expect(rn.test('react-native-web')).toBe(false);
    expect(rn.test('react-native-reanimated')).toBe(false);
  }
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

test("defines React Native's __DEV__ and global, which Reanimated reads at load", () => {
  const plugin = createWhileUIVitePlugin() as {
    config: (config: object, env: { mode: string }) => { define: Record<string, string> };
  };
  expect(plugin.config({}, { mode: 'production' }).define.__DEV__).toBe('false');
  expect(plugin.config({}, { mode: 'development' }).define.__DEV__).toBe('true');
  expect(plugin.config({}, { mode: 'production' }).define.global).toBe('globalThis');
});

test('keeps the app plugins and adds the JSX transform after them', () => {
  const react = { name: 'vite:react' };
  const config = withWhileUIViteCompat({ plugins: [react] });
  const names = (config.plugins as { name: string }[]).map((plugin) => plugin.name);
  expect(names).toEqual(['vite:react', 'whileui-rn-primitives-jsx']);
  // Not through `esbuild.include`: narrowing it stopped the app's own TSX transforming.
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
  // An optional peer since the date pickers moved to their own entry.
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
