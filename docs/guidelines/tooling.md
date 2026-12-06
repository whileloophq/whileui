# Tooling

TypeScript, Jest, ESLint, React Native API and SDK bump traps.

**Gate:** `typecheck`, `lint` at zero warnings, `test:scripts` and `verify:package` in
`verify`. Lint also fails a library props type whose `onSave`, `onConfirm`, `onRetry`,
`onSend`, `onSubmit`, `onRefresh`, `onCheckout`, `onUpgrade` or `onComplete` returns bare
`void`, and `test:scripts` fails an `eslint-disable` that is file-wide or gives no reason
after `--`.

- **The core loads under Bun and in a bundle, not in plain Node.** Symptom:
  `node -e "import('@thewhileloop/whileui/core')"` fails to resolve `./theme-contract`.
  Cause: the build writes relative imports without the file extensions Node's loader
  requires. Fix: none wanted while nothing that uses WhileUI runs in plain Node; writing
  extensions into the source breaks the `.d.ts` files and the import walkers
  (`docs/architecture.md` > The core entry). Gate: the Bun check in `verify:package`.
- **TypeScript 6 no longer auto-includes `@types/*`.** Every `describe`, `it` and
  `expect` becomes `Cannot find name` while `@types/jest` is installed. Name them:
  `"types": ["jest", "node"]`. A workspace that only consumes the library's source
  should instead `exclude` its `*.test.tsx` rather than take a jest dependency.
- **A workspace `typescript` pin shadows the root one, and a stale copy survives
  `bun install`.** Bumping the root changes nothing while a workspace declares its own.
  After the pins agree, `bun install` can report "no changes" while
  `node_modules/typescript` still holds the old version. Check `bunx tsc --version` in
  each workspace and `rm -rf` a directory that disagrees with the lockfile.
- **Read a large report from a failing child through a file, not its stdout.** Symptom:
  `verify:package` dies with `SyntaxError: Unterminated string in JSON at position 65536`.
  Cause: a child that exits non-zero has its stdout cut at 64 kB, and raising
  `maxBuffer` does not help a report, like `attw`'s, that arrives on `error.stdout`.
  Redirect the child's stdout to a file and read that.
- **Jest does not use watchman.** Symptom: `bun run test` hangs before a suite starts,
  with a `watchman --version` child in an uninterruptible wait that `kill -9` and
  `watchman shutdown-server` cannot clear. The jest config sets `watchman: false`; if the
  hang still appears, restart the machine.
- **A test that prints a warning fails.** Symptom:
  `The test printed: console.error: An update to Probe inside a test was not wrapped in act(...)`.
  Cause: the setup fails any test that prints `console.error` or `console.warn`, such as
  React's warning for an update outside `act`. Fix: wrap what re-renders a mounted tree
  in `act`, `Dimensions.set` included, in an `afterEach` too; a test that means to print
  spies on the console itself. Gate: `src/test/setup.ts`.
- **`"type": "module"` breaks `.js` configs.** `jest.config.js` and `babel.config.js`
  parse as ESM and fail on `module.exports`. Use `.cjs`.
- **ESLint config lives at the root only.** A per-package config or a turbo `lint` task
  splits the rule set and leaves `fixtures/` and root config files unlinted.
  `eslint-plugin-react` does not support ESLint 10 and its rules are mostly DOM JSX;
  `react-hooks` plus type-aware `typescript-eslint` covers what matters here.
- **`StyleSheet.absoluteFillObject` is gone;** use `StyleSheet.absoluteFill`, the same
  frozen object.
- **React Native requires Xcode 16.1 or later.** `pod install` raises
  `Please upgrade XCode` below that; nothing in the library can work around it.
- **React Native's strict API types make instance types explicit.** Use `ViewInstance`,
  `TextInstance`, `TextInputInstance`, `PressableInstance` and `ScrollViewInstance` for
  refs. An exported `forwardRef` component needs an explicit public `ForwardRefComponent`
  annotation; otherwise declaration emit names private strict-API paths and fails the
  portability check.
- **`ImageBackground` is deprecated.** Compose an absolutely positioned `Image` behind
  the content, with explicit `width: '100%'` and `height: '100%'`; `absoluteFill` alone
  leaves the React Native Web image at its intrinsic size and creates a seam.
- **React 19 deprecated `React.MutableRefObject` and `React.ElementRef`.** Use
  `React.RefObject<T>` and `React.ComponentRef<typeof X>`; `no-deprecated` catches both.
- **`react-native-web` discards React 19 callback-ref cleanup functions.** Symptom: a
  `MutationObserver` or listener attached inside a callback `ref` passed to a React Native
  primitive (`Modal`, `View`, etc.) stays alive after unmount and retains detached DOM
  subtrees. Cause: `react-native-web`'s internal `mergeRefs` ignores ref return values and
  calls `ref(null)` instead. Fix: tear down on `node === null`, on node replacement, and
  in a `useEffect` unmount cleanup (as `useWebModalRef` does). Gate:
  `e2e/lifecycle-leaks.spec.ts`.
- **Metro bundles everything the root entry reaches.** It drops no unused code unless an
  app opts in, so one `Button` imported from the root entry pulls in whatever else the
  root reaches. A dependency only one part needs gets its own entry and becomes an
  optional peer, as the charts and date pickers do. Gate:
  `packages/ui/scripts/entry-weight.test.mjs` fails when the root entry reaches one.
- **A shared value written from the JS thread is read back stale on native.** The write
  reaches the UI thread later; Jest and the web apply it at once. Rows that each copy
  `heights.get()`, set their own entry and write the copy back keep only the last row's
  height. Change a shared array or object with `modify` and a worklet, which applies on
  the UI thread in order. Gate: `packages/ui/src/behavior/reorder.test.tsx`, which mocks
  shared values with native timing.
- **Decide a gesture's end from the release event, not from the last update.** A quick
  flick can lift with movement no `onUpdate` has seen, so a swipe row that reads its
  offset from the last update stays shut on a fast Android swipe. Gate:
  `packages/ui/src/components/swipe-row/swipe-row.test.tsx` fires a release that carries
  the whole distance.
- **A worklet copies everything it closes over to the UI thread.** Symptom: Metro logs
  `[Worklets] Cannot copy value of type WorkletEventHandler` on every frame. Cause:
  `useAnimatedStyle(() => drag.offset.get())` captures the whole `drag` object, gestures
  included. Fix: take the shared values into locals first (`const { offset } = drag`) and
  read only those inside the worklet. Writes inside gesture callbacks use `.get()` and
  `.set()`; `.value =` there fails `react-hooks/immutability`. Only Metro's log and the
  device's warning toast show the copy.
- **No custom `entering` keyframe on a view placed by its edges.** On the web, once a
  custom entering animation ends (`withInitialValues`, a `Keyframe`), Reanimated writes
  the view's measured `position`, `top`, `left`, `width` and `height` inline. Those beat
  `bottom-0`, so the view stays where it arrived when its parent resizes: a toast stack
  leaves toasts overlapping or below the window. Built-in animations such as `FadeInUp`
  are not pinned. Run an entrance that needs its own values on an inner view with a
  shared value, as `Toast` does. Gate: `e2e/toasts.spec.ts`.
- **`getAnimations()` does not see Reanimated on the web.** Symptom: an axe run
  intermittently fails contrast on a toast still fading in. Cause: Reanimated writes
  inline styles each frame, so `waitForAnimations` reports the fade as settled. Fix:
  before measuring, also wait for inline styles to stop changing (`waitForStillStyles` in
  `e2e/showcase.ts`, which `expectNoAxeViolations` calls). Gate: `apps/showcase/e2e/*.spec.ts`.
- **`as any` on a style prop hides a real bug.** A `Pressable`-backed component's `style`
  may be `(state) => ...`; dropping a caller's function into a style array makes React
  Native silently ignore it. Resolve it inside a state callback instead.
- **`Container` swallows a `flex-1` child unless you pass `fill`.** `Container` adds
  `flex-1` only under its `fill` variant, so a screen whose only content is an
  `EmptyState` renders blank or clips its text, with no error. Pass `fill` whenever the
  child fills its parent.
