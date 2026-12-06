# Uniwind and Metro

The Metro rewrite, missing icons, `@source`, safe areas, and linked consumers.

**Gate:** `npx @thewhileloop/whileui doctor` checks an app for every setup item below;
`verify:package` proves the shipped stylesheet still finds the package's classes;
`packages/ui/src/metro-uniwind-gap.test.ts` records the exports Uniwind's wrapper drops;
`bundle:native` in `verify` runs a real export, which `tsc` does not; `lint` refuses a
class on `SafeAreaView` in the library and the apps.

Setup, as the README's install steps state it: `global.css` at the app root, imported
from `App.tsx`; `withWhileUIMetro(config, options)` from `@thewhileloop/whileui/metro` as
the outermost wrapper in `metro.config.js`, with `cssEntryFile` a relative path; the
`@import '@thewhileloop/whileui/whileui.css';` line after Tailwind and Uniwind. In this
monorepo the apps use `@source '../../packages/ui/src';` instead. `withUniwindConfig`
takes the config first and is not curried.

- **Every theme must define the same variables.** A variable set only in the dark variant
  makes Uniwind log "All themes must have the same variables" on every build while the
  export still succeeds, so a passing `verify` hides it. `themePresetToCss` writes a
  `darkVisual` value into both variants. Gate: `packages/ui/src/core/theme-presets.test.ts`.
- **Without `whileui.css`, every component renders unstyled and nothing errors.** It
  carries the `@source` that points Tailwind at the package; Tailwind skips `node_modules`.
- **Uniwind rewrites every `from 'react-native'` to `uniwind/components` on native.**
  That is how `className` reaches the primitives, and it exempts only importers inside
  `react-native` itself. An export the wrapper does not forward arrives as `undefined`;
  the canary test fails if a bump opens that gap.
- **`withWhileUIMetro` sends the icon and asset packages to Metro's own resolver.**
  Symptom: `@expo/vector-icons` glyphs render in the browser and nowhere on iOS or
  Android, and an `Icon` throws `Cannot read property 'getAssetByID' of undefined` when it
  mounts. Cause: the rewrite gives `expo-asset` a `react-native` with no `AssetRegistry`,
  so `Asset.fromModule` throws and `Font.loadAsync` never resolves. Fix:
  `withWhileUIMetro` sends `expo-asset`, `expo-font` and `@expo/vector-icons` to Metro's
  own resolver. To tell a rewrite from a missing export, probe the running app:
  `Object.keys(require('react-native'))` with nothing matching "asset" is the rewrite.
  Exempt another package only after the same probe shows the export it needs missing.
- **`className` is silently dropped on `react-native-safe-area-context`'s `SafeAreaView`.**
  It is a native view and Uniwind only wraps React Native's own components, so the device
  shows zero padding. Keep the safe area bare (`style={{ flex: 1 }}`) and put every class
  on a child `View`. Uniwind's own `SafeAreaView` wraps React Native's deprecated one and
  is not the answer.
- **A linked consumer on a different React Native version loses Uniwind's `className`
  props from WhileUI's types.** Symptom: the app accepts `contentContainerClassName` on a
  bare `ScrollView` but rejects it on a WhileUI component whose props extend
  `ScrollViewProps`. Cause: Uniwind adds those props by augmenting `react-native`, and the
  augmentation attaches to the copy that resolves from the augmenting file; a `link:`ed
  package's `.d.ts` resolves the library's copy, which the app's Uniwind never touched.
  Fix: align both to one version, as the pinned stack does.
- **SDK bumps must carry non-bundled packages too.** Expo pins what it bundles, but
  `uniwind`, `tailwindcss` and similar are on their own. Leaving one behind breaks Metro
  (`Invariant Violation: Unexpectedly escaped traversal`) while typecheck stays green.
  After any SDK bump, run an actual `expo export`.
- **Keep the workspace on the SDK's patch pins.** Symptom: in WebKit an app that waits
  for `useFonts` stays blank for seconds or for good, while Chromium paints at once.
  Cause: an `expo-font` behind the SDK's pin whose web loader never settles in WebKit.
  `bunx expo install --check` in an app lists every package behind the SDK's pins. Gate:
  `e2e/runtime.spec.ts` times the catalog's first paint in both engines.
- **Register an extra theme in `metro.config.js`** with `extraThemes`, and define it with
  `@variant name` under `@layer theme`. Android translucent surfaces usually need denser
  tint than iOS or web: tune `--ui-frosted-android-tint-alpha-scale` (default `1.18`)
  before reaching for an Android-only override.
- **On the web, every theme read is a style lookup, so a re-rendered themed subtree is
  slow.** Symptom: a slider that changes one scoped variable stutters, and the profile
  sits in Uniwind's `getWebStyles.js`. Cause: `useCSSVariable` looks every variable up
  again on each render, and under `ScopedVariables` also checks each scoped variable per
  read. Fix: for a fixed palette, register a theme (`extraThemes`) and use `ScopedTheme`;
  for one made at run time, scope only the variables that differ; on `uniwind@1.14.0`,
  apply `packages/ui/patches/uniwind@1.14.0.patch` (`docs/reference.md` > Theme reads on
  the web). Check by counting `getPropertyValue` calls on computed styles per render.
  Gate: `packages/ui/src/uniwind-patch.dom.test.ts` holds the patch's correctness and
  `packages/ui/scripts/dependency-pins.test.mjs` its version.
