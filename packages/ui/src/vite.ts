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
// and the package compiles without Vite installed. Babel is resolved the same way.
const VITE_MODULE: string = 'vite';
const BABEL_MODULE: string = '@babel/core';

function resolveVite(root: string): string {
  return pathToFileURL(createRequire(join(root, 'package.json')).resolve(VITE_MODULE)).href;
}

/**
 * The extensions in the order a web build picks them: the web file of a platform pair
 * before its base, in source and in a published `dist`, which tsc emits with extensionless
 * imports. Within each group, Vite's own order: `.mjs` before `.js`, since the primitives
 * publish both and the `.js` is CommonJS, which Rollup would wrap and lose the named
 * exports of.
 */
const WEB_EXTENSIONS = [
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
];

// Reanimated learns which shared values an animated style reads from a record its worklet
// Babel plugin writes beside each worklet. Metro runs that plugin over every file and Vite
// over none: without it no animated style updates in a Vite build, and Reanimated throws in
// development. It runs here over the files that animate: the app's own and WhileUI's.
const ANIMATES =
  /react-native-reanimated|react-native-worklets|react-native-gesture-handler|['"]worklet['"]/;
const SCRIPT = /\.[cm]?[jt]sx?$/;
const WHILEUI_DIST = new RegExp(
  String.raw`${SEP}@thewhileloop${SEP}whileui${SEP}dist${SEP}.+\.js$`
);

/** Whether the worklet plugin runs over the file: one of the app's or WhileUI's that animates. */
function animates(path: string, code: string): boolean {
  const ours = !path.includes('node_modules') || WHILEUI_DIST.test(path);
  return ours && SCRIPT.test(path) && ANIMATES.test(code);
}

const NO_BABEL = [
  "WhileUI's animations need Reanimated's worklet Babel plugin, which runs on @babel/core,",
  'and this app has none. Add it as Metro apps have it: bun add -d @babel/core',
].join('\n');

interface Babel {
  transformAsync(
    code: string,
    options: object
  ): Promise<{ code?: string | null; map?: unknown } | null>;
}

/** Runs Reanimated's worklet plugin over a file, as the app's own Babel would under Metro. */
async function workletize(code: string, path: string, root: string) {
  const require = createRequire(join(root, 'package.json'));
  let babel: Babel;
  try {
    babel = require(BABEL_MODULE) as Babel;
  } catch {
    throw new Error(NO_BABEL);
  }
  const typed = /\.[cm]?tsx?$/.test(path);
  const jsx = !/\.[cm]?ts$/.test(path);
  const result = await babel.transformAsync(code, {
    filename: path,
    babelrc: false,
    configFile: false,
    sourceMaps: true,
    parserOpts: { plugins: [...(typed ? ['typescript'] : []), ...(jsx ? ['jsx'] : [])] },
    // The plugin the app's Reanimated runs with, so the two agree on their version. The
    // worklets' source text and source maps are for a native UI thread, which the web lacks.
    plugins: [
      [
        require.resolve('react-native-worklets/plugin'),
        { omitNativeOnlyData: true, disableSourceMaps: true },
      ],
    ],
  });
  return result?.code ? { code: result.code, map: result.map } : null;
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

// Tailwind generates the classes and Uniwind turns every `className` into a style, mapping
// `react-native` to React Native Web through its own components. Without either plugin the
// app builds and runs with every component unstyled, and no error.
const UNSTYLED = [
  "WhileUI's components are styled by Tailwind and Uniwind, and this Vite config lacks a plugin.",
  'Add both to `plugins`, before withWhileUIViteCompat adds its own:',
  "  import tailwindcss from '@tailwindcss/vite';",
  "  import { uniwind } from 'uniwind/vite';",
  "  plugins: [react(), tailwindcss(), uniwind({ cssEntryFile: './src/global.css' })]",
  "and import './global.css' in the app's entry.",
].join('\n');

/** Where the app's own packages resolve from, set once Vite has read its config. */
interface AppRoot {
  root: string;
}

/**
 * Transforms the primitives' JSX and runs Reanimated's worklet plugin, during `vite build`
 * and on the files a dev server does not prebundle. A plugin rather than `esbuild.include`:
 * narrowed to the primitives, that option stops Vite transforming the app's own `.tsx`.
 */
export function createWhileUIVitePlugin(app: AppRoot = { root: process.cwd() }) {
  let viteUrl: string | undefined;
  return {
    name: 'whileui-rn-primitives-jsx',
    enforce: 'pre' as const,
    // React Native's bundler defines `__DEV__`, `global` and, for Expo's packages, the
    // platform; they read them as they load, so without them a Vite app's page stays blank.
    config(_config: object, { mode }: { mode: string }) {
      return {
        define: {
          __DEV__: JSON.stringify(mode !== 'production'),
          global: 'globalThis',
          'process.env.EXPO_OS': JSON.stringify('web'),
        },
      };
    },
    configResolved(config: { root: string; plugins: readonly { name: string }[] }) {
      const names = config.plugins.map((plugin) => plugin.name);
      const styled =
        names.includes('uniwind') && names.some((name) => name.startsWith('@tailwindcss/vite'));
      if (!styled) throw new Error(UNSTYLED);
      app.root = config.root;
      viteUrl = resolveVite(config.root);
    },
    async transform(code: string, id: string) {
      const path = id.split('?')[0]!;
      if (animates(path, code)) return workletize(code, path, app.root);
      if (!RN_JSX_PATTERN.test(id)) return null;
      const vite = (await import(viteUrl ?? resolveVite(process.cwd()))) as {
        transformWithEsbuild: EsbuildTransform;
      };
      return vite.transformWithEsbuild(code, id, { loader: 'jsx', jsx: 'automatic' });
    },
  };
}

// What a dev server's prebundle must not load as published, each also kept from `vite build`.
// react-native-svg requires its sound module inside an Android-only branch, and the module
// imports `TurboModuleRegistry`, which React Native Web lacks: esbuild hoists the import,
// and the browser refuses the whole prebundle. Expo's `ts-declarations/global.js` imports
// names its siblings export only as types, which esbuild refuses where Rollup warns; it
// holds nothing else.
const SVG_SOUND = /[\\/]fabric[\\/]NativeSvgSoundModule\.js$/;
const EXPO_TYPES = /[\\/]expo-modules-core[\\/]build[\\/]ts-declarations[\\/]global\.js$/;

/**
 * Returns a Vite config patch that makes WhileUI resolve, parse and run in a Vite build and
 * dev server: the `.web` platform files first, the primitives' JSX transformed, the worklet
 * plugin run, and `__DEV__` defined. The app adds Tailwind's and Uniwind's plugins itself;
 * the build stops without either.
 */
export function createWhileUIViteCompatConfig() {
  const app: AppRoot = { root: process.cwd() };
  return {
    plugins: [createWhileUIVitePlugin(app)],
    resolve: {
      // `react-native` itself is Uniwind's to map, to React Native Web behind its own
      // components, which read `className`.
      alias: [
        // react-native-svg's web build, behind `./charts`, reads React Native's asset
        // registry: a Metro-only file mixing `import` and `module.exports`, which Rollup
        // cannot read. React Native Web keeps the same registry as a module.
        {
          find: /^@react-native\/assets-registry\/registry$/,
          replacement: 'react-native-web/dist/modules/AssetRegistry',
        },
      ],
      extensions: WEB_EXTENSIONS,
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
        // esbuild resolves a dependency's relative imports itself, by these and not
        // `resolve.extensions`: with its own it takes the native file of a pair, which for
        // React Native is Flow source.
        resolveExtensions: WEB_EXTENSIONS,
        plugins: [
          {
            name: 'whileui-rn-primitives-jsx',
            setup(build: {
              onLoad: (
                options: { filter: RegExp },
                callback: (args: {
                  path: string;
                }) => Promise<{ contents: string; loader: string } | undefined>
              ) => void;
            }) {
              build.onLoad({ filter: RN_JSX_PATTERN }, async (args) => {
                const contents = await readFile(args.path, 'utf8');
                return { contents, loader: 'jsx' };
              });
              // A prebundled dependency never reaches Vite's transform.
              build.onLoad({ filter: WHILEUI_DIST }, async (args) => {
                const code = await readFile(args.path, 'utf8');
                if (!animates(args.path, code)) return undefined;
                const result = await workletize(code, args.path, app.root);
                return result ? { contents: result.code, loader: 'js' } : undefined;
              });
              build.onLoad({ filter: SVG_SOUND }, async () => ({
                contents: 'export default undefined;',
                loader: 'js',
              }));
              build.onLoad({ filter: EXPO_TYPES }, async () => ({ contents: '', loader: 'js' }));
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
