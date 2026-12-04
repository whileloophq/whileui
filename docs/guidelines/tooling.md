# Tooling

TypeScript, Jest, ESLint, React Native API and SDK bump traps.

**Gate:** `typecheck`, `lint` at zero warnings, `test:scripts` and `verify:package` in
`verify`. Lint also fails a library props type whose `onSave`, `onConfirm`, `onRetry`,
`onSend`, `onSubmit`, `onRefresh`, `onCheckout`, `onUpgrade` or `onComplete` returns bare
`void`, and `test:scripts` fails an `eslint-disable` that is file-wide or gives no reason
after `--`. Most entries here describe why one of those gates is shaped the way it is.

- **The core loads under Bun and in a bundle, not in plain Node.** Symptom:
  `node -e "import('@thewhileloop/whileui/core')"` fails to resolve `./theme-contract`.
  Cause: the build writes relative imports without file extensions, which Node's loader requires.
  Fix: none wanted while nothing that uses WhileUI runs in plain Node; writing extensions
  into the source breaks the `.d.ts` files and the import walkers
  (`docs/architecture.md` > The core entry). Gate: the Bun check in `verify:package`.
- **TypeScript 6 no longer auto-includes `@types/*`.** Every `describe`, `it` and
  `expect` becomes `Cannot find name` while `@types/jest` is installed and correct. Name
  them: `"types": ["jest", "node"]`. A workspace that only consumes the library's source
  should instead `exclude` its `*.test.tsx` rather than take a jest dependency.
- **A workspace `typescript` pin shadows the root one, and a stale copy survives
  `bun install`.** Bumping the root changes nothing while a workspace declares its own.
  After the pins agree, `bun install` can report "no changes" while
  `node_modules/typescript` still holds the old version, because bun does not clean what
  the lockfile no longer tracks. Check `bunx tsc --version` in each workspace and `rm -rf`
  a directory that disagrees with the lockfile.
- **A child's stdout is truncated at 64 kB when it exits non-zero.** Symptom:
  `verify:package` dies with `SyntaxError: Unterminated string in JSON at position 65536`.
  Node's default `maxBuffer` is the first cause, but raising it is not enough for `attw`,
  whose report arrives on `error.stdout` of a failing child. Redirect the child's stdout
  to a file and read that. Any helper that parses a large report from a command that
  exits non-zero needs this.
- **Jest does not use watchman.** Symptom: `bun run test` hangs before a suite starts,
  with a `watchman --version` child in an uninterruptible wait that `kill -9` and
  `watchman shutdown-server` cannot clear. The jest config sets `watchman: false` so the
  gate does not depend on the daemon; if the hang still appears, restart the machine.
- **`"type": "module"` breaks `.js` configs.** `jest.config.js` and `babel.config.js`
  parse as ESM and fail on `module.exports`. Use `.cjs`.
- **ESLint config lives at the root only.** A per-package config or a turbo `lint` task
  splits the rule set and leaves `fixtures/` and root config files unlinted.
  `eslint-plugin-react` does not support ESLint 10 and its rules are mostly DOM JSX;
  `react-hooks` plus type-aware `typescript-eslint` covers what matters here.
- **React Native 0.86 removed `StyleSheet.absoluteFillObject`**; use
  `StyleSheet.absoluteFill`, now the same frozen object.
- **React Native 0.86 requires Xcode 16.1 or later.** `pod install` raises
  `Please upgrade XCode` below that; nothing in the library can work around it.
- **React Native 0.88 strict API types make instance types explicit.** Use `ViewInstance`,
  `TextInstance`, `TextInputInstance`, `PressableInstance` and `ScrollViewInstance` for
  refs. An exported `forwardRef` component needs an explicit public `ForwardRefComponent`
  annotation; otherwise declaration emit names private strict-API paths and fails the
  portability check.
- **`ImageBackground` is deprecated in React Native 0.88.** Compose an absolutely
  positioned `Image` behind the content, with explicit `width: '100%'` and
  `height: '100%'`; `absoluteFill` alone leaves the React Native Web image at its
  intrinsic size and creates a seam.
- **React 19 deprecated `React.MutableRefObject` and `React.ElementRef`.** Use
  `React.RefObject<T>` and `React.ComponentRef<typeof X>`; `no-deprecated` catches both.
- **Metro bundles everything the root entry reaches.** It drops no unused code unless an
  app opts in, so one `Button` imported from the root entry pulls in whatever else the
  root reaches. A dependency only one part needs gets its own entry and becomes an
  optional peer, as the charts and date pickers do. Gate:
  `packages/ui/scripts/entry-weight.test.mjs` fails when the root entry reaches one.
- **A shared value written from the JS thread is read back stale on native.** The write
  reaches the UI thread later; Jest and the web apply it at once. Rows that each copy
  `heights.get()`, set their own entry and write the copy back keep only the last row's
  height, and every drag goes to the end of the list. Change a shared array or object with
  `modify` and a worklet, which applies on the UI thread in order. Gate:
  `packages/ui/src/behavior/reorder.test.tsx`, which mocks shared values with native timing.
- **Decide a gesture's end from the release event, not from the last update.** A quick
  flick can lift with movement no `onUpdate` has seen, so a swipe row that reads its
  offset from the last update stays shut on a fast Android swipe. Gate:
  `packages/ui/src/components/swipe-row/swipe-row.test.tsx` fires a release that carries
  the whole distance.
- **A worklet copies everything it closes over to the UI thread.** Symptom: Metro logs
  `[Worklets] Cannot copy value of type WorkletEventHandler` on every frame, and the frame
  pays for the attempt. Cause: `useAnimatedStyle(() => drag.offset.get())` captures the
  whole `drag` object, gestures included. Fix: take the shared values into locals first
  (`const { offset } = drag`) and read only those inside the worklet. Writes inside
  gesture callbacks use `.get()` and `.set()`, which the React Compiler lint rules accept;
  `.value =` there fails `react-hooks/immutability`. Only Metro's log and the device's
  warning toast show the copy.
- **No custom `entering` keyframe on a view placed by its edges.** On the web, once a
  custom entering animation ends (`withInitialValues`, a `Keyframe`), Reanimated writes
  the view's measured `position`, `top`, `left`, `width` and `height` inline. Those beat
  `bottom-0`, so the view stays where it arrived when its parent resizes: a toast stack
  that opens and closes leaves toasts overlapping or below the window. Built-in animations
  such as `FadeInUp` are not pinned. Run an entrance that needs its own values on an inner
  view with a shared value, as `Toast` does. Gate: `e2e/toasts.spec.ts`.
- **`getAnimations()` does not see Reanimated on the web.** Symptom: an axe run fails now
  and then on contrast, measuring a toast at 3.8:1 that settles at well over 4.5:1. Cause:
  Reanimated writes inline styles each frame, so `waitForAnimations` reports a fade still
  running as settled. Fix: before measuring, also wait for inline styles to stop changing
  (`waitForStillStyles` in `e2e/showcase.ts`, which `expectNoAxeViolations` calls). Gate:
  `e2e/apps/*.spec.ts`.
- **`as any` on a style prop hides a real bug.** A `Pressable`-backed component's `style`
  may be `(state) => ...`; dropping a caller's function into a style array makes React
  Native silently ignore it. Resolve it inside a state callback instead.
- **`Container` swallows a `flex-1` child unless you pass `fill`.** A screen whose only
  content is an `EmptyState` renders blank or clips its text: `Container` only adds
  `flex-1` under its `fill` variant, so the box collapses to content height with no error.
  Pass `fill` whenever the child fills its parent.
