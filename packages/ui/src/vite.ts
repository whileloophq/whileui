import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

/**
 * The `@rn-primitives` packages WhileUI depends on. Vite prebundles them as
 * `@thewhileloop/whileui > name`, which resolves them from WhileUI under pnpm, where the
 * app cannot name them itself. `src/vite.test.ts` holds this list to `package.json`.
 */
export const RN_PRIMITIVES_VITE_PACKAGES = [
  '@rn-primitives/hooks',
  '@rn-primitives/hover-card',
  '@rn-primitives/popover',
  '@rn-primitives/portal',
  '@rn-primitives/radio-group',
  '@rn-primitives/select',
  '@rn-primitives/slot',
  '@rn-primitives/tabs',
  '@rn-primitives/toggle-group',
  '@rn-primitives/tooltip',
] as const;

/** Whether the app Vite runs in has installed `name`. */
function appHas(name: string): boolean {
  try {
    createRequire(join(process.cwd(), 'package.json')).resolve(`${name}/package.json`);
    return true;
  } catch {
    return false;
  }
}

/**
 * WhileUI's dependencies and optional peers that publish raw JSX, which Rollup and esbuild
 * refuse to parse as JavaScript: every `@rn-primitives` package in its `dist`, and
 * react-native-calendars in its `src`. Metro transforms them on the way through; Vite needs telling.
 */
export const RN_JSX_DEPENDENCIES = [
  '@rn-primitives/*',
  'react-native-calendars',
  // Pulled in by react-native-calendars; one file, JSX in a class component.
  'react-native-swipe-gestures',
] as const;

const SEP = String.raw`[\\/]`;
const NODE_MODULES = String.raw`node_modules${SEP}(?:\.pnpm${SEP}[^\\/]+${SEP})?`;
const RN_JSX_PATTERN = new RegExp(
  [
    String.raw`${NODE_MODULES}@rn-primitives${SEP}[^\\/]+${SEP}dist${SEP}.+\.(mjs|js)$`,
    String.raw`${NODE_MODULES}react-native-calendars${SEP}src${SEP}.+\.js$`,
    String.raw`${NODE_MODULES}react-native-swipe-gestures${SEP}.+\.js$`,
  ].join('|')
);

// Vite is the app's dependency, not WhileUI's: it is resolved from the app's root at run
// time, since a bare `import('vite')` from this file would look beside WhileUI, where
// there is none. A `string`, not a literal: tsc would otherwise try to resolve the module
// and the package compiles without Vite installed.
const VITE_MODULE: string = 'vite';

function resolveVite(root: string): string {
  return pathToFileURL(createRequire(join(root, 'package.json')).resolve(VITE_MODULE)).href;
}

interface EsbuildTransform {
  (
    code: string,
    filename: string,
    options: { loader: 'jsx'; jsx: 'automatic' }
  ): Promise<{ code: string; map: unknown }>;
}

type AnyRecord = Record<string, unknown>;

function asRecord(value: unknown): AnyRecord {
  return value && typeof value === 'object' ? (value as AnyRecord) : {};
}

function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

function mergeUniqueStrings(...values: unknown[]): string[] {
  return [...new Set(values.flatMap((value) => asArray<string>(value)))];
}

interface AliasEntry {
  find: string | RegExp;
  replacement: string;
}

/** Vite accepts an alias map or a list of entries; the two merge as one list. */
function aliasEntries(value: unknown): AliasEntry[] {
  if (Array.isArray(value)) return value as AliasEntry[];
  return Object.entries(asRecord(value)).map(([find, replacement]) => ({
    find,
    replacement: String(replacement),
  }));
}

/**
 * Transforms the primitives' JSX during `vite build` and in a dev server that does not
 * prebundle them. A plugin rather than `esbuild.include`: narrowing that option to the
 * primitives stopped Vite transforming the app's own `.tsx`, and the build failed on the
 * first `type` import.
 */
export function createWhileUIVitePlugin() {
  let viteUrl: string | undefined;
  return {
    name: 'whileui-rn-primitives-jsx',
    enforce: 'pre' as const,
    // React Native's bundler defines `__DEV__` and `global`; Reanimated and React Native
    // libraries read them as they load, so without them a Vite app's page stays blank.
    config(_config: object, { mode }: { mode: string }) {
      return { define: { __DEV__: JSON.stringify(mode !== 'production'), global: 'globalThis' } };
    },
    configResolved(config: { root: string }) {
      viteUrl = resolveVite(config.root);
    },
    async transform(code: string, id: string) {
      if (!RN_JSX_PATTERN.test(id)) return null;
      const vite = (await import(viteUrl ?? resolveVite(process.cwd()))) as {
        transformWithEsbuild: EsbuildTransform;
      };
      return vite.transformWithEsbuild(code, id, { loader: 'jsx', jsx: 'automatic' });
    },
  };
}

/**
 * Returns a Vite config patch that makes WhileUI resolve, parse and run in Vite dev + build:
 * `react-native` as React Native Web, the `.web` platform files first, the primitives' JSX
 * transformed, and `__DEV__` defined.
 */
export function createWhileUIViteCompatConfig() {
  return {
    plugins: [createWhileUIVitePlugin()],
    resolve: {
      // A RegExp, not the string 'react-native$': Vite matches a string alias by
      // equality or as a path prefix, so the `$` was literal and the alias never fired.
      // WhileUI's own imports then resolved to the real React Native, whose entry is
      // Flow and fails to parse.
      alias: [
        { find: /^react-native$/, replacement: 'react-native-web' },
        // react-native-svg's web build, behind `./charts`, reads React Native's asset
        // registry: a Metro-only file mixing `import` and `module.exports`, which Rollup
        // cannot read. React Native Web keeps the same registry as a module.
        {
          find: /^@react-native\/assets-registry\/registry$/,
          replacement: 'react-native-web/dist/modules/AssetRegistry',
        },
      ],
      // The web file of a platform pair before its base, in source and in the published
      // `dist`, which tsc emits with extensionless imports. Within each group, Vite's own
      // order: `.mjs` before `.js`, since the primitives publish both and the `.js` is
      // CommonJS, which Rollup would wrap and lose the named exports of.
      extensions: [
        '.web.mjs',
        '.web.js',
        '.web.mts',
        '.web.ts',
        '.web.jsx',
        '.web.tsx',
        '.mjs',
        '.js',
        '.mts',
        '.ts',
        '.jsx',
        '.tsx',
        '.json',
      ],
    },
    optimizeDeps: {
      // The primitives are WhileUI's dependencies, not the app's, and pnpm does not hoist
      // them where the app can name them. `parent > dependency` resolves from WhileUI.
      include: [
        ...RN_PRIMITIVES_VITE_PACKAGES.map((name) => `@thewhileloop/whileui > ${name}`),
        // An optional peer, for `@thewhileloop/whileui/datepicker`: prebundled only when the
        // app has installed it, so an app without date pickers is never asked for it.
        ...(appHas('react-native-calendars')
          ? [
              '@thewhileloop/whileui > react-native-calendars',
              '@thewhileloop/whileui > react-native-calendars > react-native-swipe-gestures',
            ]
          : []),
      ],
      esbuildOptions: {
        jsx: 'automatic',
        plugins: [
          {
            name: 'whileui-rn-primitives-jsx',
            setup(build: {
              onLoad: (
                options: { filter: RegExp },
                callback: (args: { path: string }) => Promise<{ contents: string; loader: string }>
              ) => void;
            }) {
              build.onLoad({ filter: RN_JSX_PATTERN }, async (args) => {
                const contents = await readFile(args.path, 'utf8');
                return { contents, loader: 'jsx' };
              });
            },
          },
        ],
      },
    },
    build: {
      commonjsOptions: {
        transformMixedEsModules: true,
        // react-native-svg requires its sound module inside an Android-only branch. Made an
        // import, it would load on the web, where its `TurboModuleRegistry` does not exist.
        ignore: (id: string) => /[\\/]fabric[\\/]NativeSvgSoundModule$/.test(id),
      },
    },
  };
}

type IgnoreOption = string[] | ((id: string) => boolean) | undefined;

/** `@rollup/plugin-commonjs`'s `ignore`, which takes a list of ids or a test, as one test. */
function ignoreTest(value: unknown): ((id: string) => boolean) | undefined {
  const ignore = value as IgnoreOption;
  if (typeof ignore === 'function') return ignore;
  if (Array.isArray(ignore)) return (id) => ignore.includes(id);
  return undefined;
}

/**
 * Merges the WhileUI compatibility patch into an existing Vite config object. Lists add
 * up: plugins, aliases, extensions, prebundled packages and CommonJS `ignore`, which skips
 * what either side names. Otherwise the app's own key wins, except
 * `build.commonjsOptions.transformMixedEsModules`, which React Native packages need.
 */
export function withWhileUIViteCompat(config?: AnyRecord): AnyRecord {
  const base = asRecord(config);
  const compat = createWhileUIViteCompatConfig();

  const mergedResolve = asRecord(base.resolve);
  const mergedOptimizeDeps = asRecord(base.optimizeDeps);
  const mergedEsbuildOptions = asRecord(mergedOptimizeDeps.esbuildOptions);
  const compatOptimizeDeps = asRecord(compat.optimizeDeps);
  const compatEsbuildOptions = asRecord(compatOptimizeDeps.esbuildOptions);
  const mergedBuild = asRecord(base.build);
  const mergedCommonJs = asRecord(mergedBuild.commonjsOptions);
  const compatBuild = asRecord(compat.build);
  const compatCommonJs = asRecord(compatBuild.commonjsOptions);
  const ignores = [ignoreTest(compatCommonJs.ignore), ignoreTest(mergedCommonJs.ignore)].filter(
    (test) => test !== undefined
  );

  return {
    ...base,
    plugins: [...asArray(base.plugins), ...compat.plugins],
    resolve: {
      ...mergedResolve,
      alias: [...aliasEntries(mergedResolve.alias), ...compat.resolve.alias],
      extensions: mergeUniqueStrings(asRecord(compat.resolve).extensions, mergedResolve.extensions),
    },
    optimizeDeps: {
      ...mergedOptimizeDeps,
      include: mergeUniqueStrings(mergedOptimizeDeps.include, compatOptimizeDeps.include),
      // The app's `jsx` wins: the dependencies that ship JSX import React themselves, so
      // either runtime reads them.
      esbuildOptions: {
        ...compatEsbuildOptions,
        ...mergedEsbuildOptions,
        plugins: [
          ...asArray(mergedEsbuildOptions.plugins),
          ...asArray(compatEsbuildOptions.plugins),
        ],
      },
    },
    build: {
      ...mergedBuild,
      commonjsOptions: {
        ...compatCommonJs,
        ...mergedCommonJs,
        transformMixedEsModules: compatCommonJs.transformMixedEsModules,
        ignore: (id: string) => ignores.some((test) => test(id)),
      },
    },
  };
}
