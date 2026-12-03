# Architecture

How WhileUI works today: what it owns, the stack it runs on, the contracts every component
keeps, and the evidence each change owes. `docs/reference.md` is the API; `AGENTS.md`
holds the day-to-day rules; `docs/stability.md` records each family's maturity.

## Scope

WhileUI is a React Native component library for building production apps from tested,
themeable application patterns. It has one renderer, React Native, developed and
demonstrated through Expo, with iOS, Android and React Native Web as production targets.
iOS and Android set the interaction and performance baseline; web stays accessible,
keyboard-operable and responsive without distorting the native API.

| Layer                                     | Owner                                                                |
| ----------------------------------------- | -------------------------------------------------------------------- |
| Tokens, themes and visual contracts       | WhileUI                                                              |
| Presentational and behavioural primitives | WhileUI                                                              |
| Repeated app-shaped blocks                | WhileUI                                                              |
| Navigation state and routes               | Consuming app                                                        |
| Authentication and billing                | Consuming app                                                        |
| Device libraries and permissions          | Consuming app, exposed through narrow adapters where reuse is proven |
| Domain state and API clients              | Consuming app                                                        |

Principles:

- A component is built because a real screen needs it. A new composition starts in the app
  that needs it and moves into WhileUI when a second call site or a second app shows its
  reusable boundary. Primitives and correctness fixes go in directly.
- Share a design system, not renderer abstractions. Mobile mechanics (keyboard avoidance,
  safe areas, gestures, sheets, pull-to-refresh) live in tested native blocks.
- Opinionated over configurable: the job is faster screens, not every option.
- Pre-stable, a breaking change ships in the changeset with its call-site fix. There are
  no compatibility shims or codemods.

Non-goals: a plain-DOM or Capacitor implementation; a primitive layer spanning React DOM
and React Native; owning routing, API state, in-app purchases or authentication; macOS or
Windows variants without an app that needs them; pixel-perfect imitation of stock iOS or
Material chrome; more than one Expo SDK at a time; bare React Native.

## Supported stack

One known-good stack, pinned to the current Expo SDK. No N-1 matrix, no bare React
Native, no Old Architecture. The package and the showcase apps run it; a consuming app
moves to it before taking the matching release, or pins the last WhileUI that worked.
Upgrading the SDK is a WhileUI change with its own changeset.

For anything Expo bundles, the version comes from that SDK's `bundledNativeModules.json`,
never npm `latest`. Everything else (`uniwind`, `tailwindcss`, tooling) tracks latest
stable; a version left behind in an SDK bump is the first suspect when Metro breaks. The
apps pin `uniwind` exactly, so a new release arrives as a deliberate change that runs the
gates and the device flows (`dependency-pins.test.mjs` fails on a range).

| Layer        | Pinned                                                                                                   |
| ------------ | -------------------------------------------------------------------------------------------------------- |
| Expo SDK     | 58 (`expo@58.0.x`)                                                                                       |
| React Native | 0.88.x at the SDK's patch pin, New Architecture required                                                 |
| React        | 19.3.0                                                                                                   |
| Web renderer | `react-native-web@^0.21.4`                                                                               |
| Motion       | `react-native-reanimated@4.7.1` + `react-native-worklets@0.13.0`                                         |
| Gesture      | `react-native-gesture-handler@~3.3.0`                                                                    |
| Styling      | `uniwind@1.14.0` in the apps, pinned exactly; `>=1.14.0` as the peer + `tailwindcss@^4`                  |
| Behaviour    | `@rn-primitives/*` as dependencies, pinned exactly; `dependency-pins.test.mjs` fails on a range          |
| Test runtime | `jest-expo@~58.0.x` + Jest 30 + React Native Testing Library                                             |
| Toolchain    | Node ≥22.13.0, `bun@1.3.9`, TypeScript 6.0.3                                                             |
| Browsers     | Chromium and WebKit in every `verify`; Firefox on release                                                |
| Devices      | Current iOS simulator and Android emulator; one physical Android, lower-tier where available, on release |

The Radix packages under `@rn-primitives` keep the ranges `@rn-primitives` declares; the
lockfile pins what the gates run against, and a breaking Radix change shows in the web
suite at the next lockfile update.

## Platform contract

One exported name, one prop contract, one set of state semantics and one accessibility
intent on iOS, Android and the web. Internals may differ; callers never choose a renderer.

Expo is the way in: Metro bundles iOS, Android and web. A plain Vite app reaches React
Native Web through the `vite` subpath, kept working by the `fixtures/vite-smoke` build in
`verify`. A web-only product takes the `core` subpath for its theme and a web component
library for its controls.

React Native Web does not reproduce every native mechanism: `KeyboardAvoidingView`,
`BackHandler` and `Keyboard` are mocks and `RefreshControl` is unsupported. A platform file
is justified only when the browser has a different semantic primitive (focus order, form
submission, URLs, viewport), the native API is missing on the other target, or
accessible behaviour would otherwise regress. Never to save lines or to ship a different
look; cosmetic differences use Uniwind's `ios:`, `android:`, `web:` and `native:`
selectors.

A pair is the base file (the native implementation, which tsc types, Jest runs and the
agent docs read) plus a `.web.tsx` that Metro and Vite pick by extension. A test imports
both halves as types and holds them to one signature. `check:platform` enforces that and
caps a shared file at three `Platform` branches. A prop that acts on one platform only,
such as `SelectContent`'s `position` or `Pressable`'s `focusIndicator`, says so in its doc
comment and is inert elsewhere.

**Native baseline.** Gesture-driven motion runs on Gesture Handler and Reanimated worklets
on the UI thread. Hardware back dismisses the topmost dismissible overlay. Keyboard, safe
area, orientation, font scaling and screen-reader behaviour are explicit contracts.
Performance is accepted in release builds on both platforms.

**Web baseline.** Every stable interactive component owes keyboard reachability and one
shared `focusRing` on `:focus-visible` (`e2e/keyboard.spec.ts`); `Escape` dismissing the
topmost overlay with focus returning to its trigger; layout across the whole width range
(`e2e/responsive.spec.ts` at 320 and 390px, and wide content that does not stretch edge to
edge); browser globals confined to web adapters; SSR safety where free.

**Desktop** ships as the responsive web build or a PWA.

## Accessibility and input

| Target  | Minimum interactive target                                                         |
| ------- | ---------------------------------------------------------------------------------- |
| iOS     | 44 × 44pt hit area                                                                 |
| Android | 48 × 48dp touch target                                                             |
| Web     | WCAG 2.2 AA, 24 × 24px with documented exceptions; 44px for primary touch controls |

A visually smaller control keeps its size and reaches the minimum through `hitSlop` or
padding. Stable status also needs:

- **Drag alternatives:** every drag or swipe has a single-pointer path, designed in from
  the start.
- **RTL:** logical start and end spacing, mirrored directional motion and icons, correct
  swipe and drawer direction.
- **Large text:** inputs, OTP cells, dialogs and sheets under font scaling.
- **Screen readers:** VoiceOver and TalkBack on the critical flow: role, name, value,
  state, reading order, modal containment, announcements.

Automated scans detect defects; they never certify conformance. Manual keyboard and
screen-reader checks stay in the release checklist.

## Layers

| Layer         | Contains                                                                                                                | Forbidden                                                                  |
| ------------- | ----------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| **Core**      | `src/core/`, the `./core` entry: token contracts, theme derivation, presets, colour maths, the agent registry and tools | Any package, anything outside `src/core/`, host globals only an app has    |
| **Styling**   | Semantic Uniwind classes; `StyleSheet.create` for fixed hot paths; token hooks where a native API needs a value         | Runtime style-prop resolution, responsive prop objects, deep theme merging |
| **Primitive** | Accessibility state, press behaviour, disabled and loading semantics, refs, platform differences                        | Navigation, auth, billing, analytics, domain state                         |
| **Block**     | Compositions of primitives that take data and events                                                                    | Application stores, services, product copy                                 |
| **Adapter**   | Small injectable boundaries for haptics, clipboard, alerts, permissions                                                 | Hard dependencies that break when the capability is absent                 |

`className` is the default styling path. Performance work is measured: static classes
first, `StyleSheet.create` as a targeted fix, runtime class resolution only where nothing
else fits.

## The core entry

`src/core/` holds the code that needs no renderer: the theme and visual token contracts,
derivation, presets and seeds, colour maths, the colour scheme, the agent registry and its
tools, and the money rules (`currencyDecimals`, `amountToMinor`, `acceptAmountText`). It
lets a tool that draws nothing, or a future renderer, reuse the design system without a
second copy. It adds no renderer, port or second package.

| Gate                                        | Fails when                                                                                                                                                                            |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ESLint on `src/core/**` (tests excepted)    | A file imports a package or a path outside `src/core/`, or reads `requestAnimationFrame`, `cancelAnimationFrame`, `window`, `document` or `navigator`                                 |
| `packages/ui/scripts/entry-weight.test.mjs` | The import graph from a core file reaches a package or a `.web` file; from a listed renderer-free module in `lib/` or `behavior/`, a package other than React and the class libraries |
| `scripts/verify-package.mjs`                | The packed `./core` cannot build a theme and press a registered control under Bun, or the export map opens `lib`, `behavior` or `parts`                                               |

- **Outside the core:** the class helpers (`cn`, `tv`, `class-overrides`, `focus-ring`)
  and the hooks. A hook is split only where pure logic exists, which today is `amount`.
  The modules that draw nothing, these helpers and most behaviour hooks among them, reach
  only React and the class libraries, and `entry-weight.test.mjs` holds the ones it lists
  to that, so a second renderer could take them as they are. They are not exported for one
  until a spike shows which it needs.
- **`./agent`** is the bridge inside a React Native app. A renderer that is not React
  Native uses the registry from `./core` and installs its own bridge.
- **Source folders:** `components/` and `blocks/` hold what draws; `behavior/` holds the
  behaviour hooks the root entry exports (`useRovingFocus`, `useSingleSelection`,
  `useSlider` and the rest); `parts/` holds drawn pieces the components share (glyphs,
  the overlay host and backdrop, the sheet drag); `lib/` holds the class helpers, theme
  hooks and React Native glue. `lib`, `behavior` and `parts` have no entry of their own.
- **Where it runs:** anywhere JavaScript runs once bundled, and under Bun as built. Not in
  plain Node, because the build emits extensionless relative imports; that is reopened
  when something using WhileUI runs in plain Node. The agent registry falls back to a
  timer where `requestAnimationFrame` is absent.
- **Naming:** `./agent` is the in-app bridge, while `dist/agent/` holds the docs for coding
  agents that the MCP server reads. Renaming the latter ships only with an MCP release
  that reads the new path.

## Tokens

1. The renderer-free TypeScript layer (`theme-contract.ts`, `visual-token-contract.ts`,
   `theme-derive.ts`, `theme-presets.ts`) is canonical for token names, groups, types and
   derivation.
2. An app's CSS variable block is generated from a preset by `themePresetToCss` into a
   `theme.generated.css`, which carries a header saying so and is never hand-edited.
3. An app's own `@theme` scale, font mapping and custom variants stay hand-written in its
   `global.css`.
4. Regenerating leaves no diff. No gate checks this yet.
5. Runtime token reads go through typed helpers, never raw CSS variables: Uniwind returns
   `16` on native and `"16px"` on web for the same variable.

## Maturity and lifecycle

Every export has one level, recorded in `docs/stability.md`.

| Level          | Means                                                                                         |
| -------------- | --------------------------------------------------------------------------------------------- |
| `experimental` | The showcase renders it. Its API may change in any release.                                   |
| `candidate`    | A production app uses it (Tier 1 in `docs/stability.md`) and its contract tests pass.         |
| `stable`       | The definition of done is met, and a shipped production flow uses it.                         |
| `deprecated`   | After the first stable release only: superseded, with a named replacement and migration note. |

Until a family is stable, a superseded export is deleted, not deprecated, with the
call-site fix in the changeset. Any consuming app can prove a component, and an app may
use candidates deliberately while proving them.

## Definition of done

1. Props and state ownership are explicit; controlled and uncontrolled modes agree.
2. Refs and imperative behaviour are tested where exposed.
3. Disabled, loading, error, empty, interrupted and unmounted states are covered where
   they apply.
4. Role, name, value, state, focus, `Escape` and Android back are verified.
5. Target sizes, font scaling and RTL meet the accessibility contract.
6. Motion respects reduced motion and updates no React state per frame.
7. Light, dark and one product theme render correctly.
8. One API on iOS, Android and web, or a platform pair that passes the justification
   test.
9. Its `docs/reference.md` section and a showcase demo are current.
10. The packed-package fixtures build against it.
11. A production call site uses it before it is marked stable.

## Evidence model

Each layer proves something the one below cannot.

| Layer                | Tool                                                   | Proves                                                                    | Cannot prove                                                    |
| -------------------- | ------------------------------------------------------ | ------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Static               | Prettier, TypeScript, ESLint (type-aware rules)        | Shape, types, dropped promises, deprecated APIs                           | Runtime behaviour                                               |
| Component contract   | `jest-expo` + RNTL                                     | State, callbacks, accessibility props, refs, cleanup, regressions         | Real keyboards, back dispatch, portal layering, focus, gestures |
| Public type contract | Compile-only consumer fixtures                         | The published API still typechecks for a caller                           | Runtime behaviour                                               |
| Distribution         | `npm pack` → Expo and Vite fixtures, `publint`, `attw` | Export map, files, peers, conditional resolution, Uniwind class detection | Product behaviour                                               |
| Native integration   | Maestro on built iOS and Android apps                  | OS keyboard, Android back, gesture arbitration, overlay order, focus      | Browser semantics                                               |
| Browser integration  | Playwright (Chromium, WebKit) with axe                 | Keyboard order, `Escape`, focus return, responsive layout, accessibility  | Native behaviour                                                |
| Product              | A consuming app's acceptance flow                      | Composition under real data and navigation                                | Device diversity at scale                                       |
| Production           | Telemetry on startup, interaction, errors              | What happens on users' devices                                            | —                                                               |

A static report is a signal, not proof that gesture work stayed off the JS thread. "Runs
on the UI thread" is native-only: on the web, worklets are ordinary functions.

## Distribution

Peer ranges track the stack (`expo >=58`, `react-native >=0.88`, `react >=19.3`,
`reanimated >=4.7`, `worklets >=0.13`) and move in the same change as an SDK bump.

- `bun run verify:package` packs the tarball and inspects it away from any `node_modules`,
  with `publint` and `@arethetypeswrong/cli` on top.
- `src/` is not published, so neither are source maps; Tailwind scans `dist`, and the
  packed check proves it still finds the classes.
- The export map stays small and explicit. `./components/<name>` and `./blocks/<name>`
  are supported deep imports, so an app can take one component without the root entry;
  any other path into `dist` is unsupported. `browser`
  precedes the `react-native` condition so React Native Web resolves correctly.
- React, React Native, React Native Web, Reanimated, Worklets, Gesture Handler and RN
  Primitives are peers. A subpath that imports an optional library declares it an optional
  peer (`./charts` and `react-native-svg`). A capability handed over through an adapter
  (`registerFrostedBlurView`, `registerEdgeFadeMask`) is never imported, so it is no peer.
- The packed-package fixture must prove WhileUI's classes are detected from the published
  artifact; the monorepo's `@source` is not evidence.

## Interaction and motion

- Native gesture motion uses Gesture Handler and Reanimated worklets; the web uses the
  simplest React Native Web or CSS mechanism for the same intent.
- One shared press-feedback primitive.
- The motion provider carries policy only: reduced motion, motion off under test,
  duration and spring tokens.
- Haptics stay behind an adapter and are opt-in.
- No component updates React state on every scroll or gesture frame; large collections are
  virtualised; images use `expo-image`.
- Frame performance is judged on dropped frames in release builds on real devices, not a
  millisecond assertion.

## Overlays and keyboard

The platform `Modal` is the overlay host: each is its own window, so Android back reaches
only the topmost, and React Native Web fires `Escape` only on the active one, traps Tab and
restores focus. One internal host (`parts/overlay-host`) adds only what the platform leaves
open: the shared Modal configuration; a portal root inside the Modal for nested overlays;
dismissal priority, so back or `Escape` closes the innermost layer first and a
non-dismissible host ignores it; and return focus when the trigger is gone. It does not
reimplement stacking, focus trapping or menu semantics, and keeps no global registry.

Keyboard behaviour is a platform seam, because the native keyboard APIs are mocks on web.
Native verifies overlap, safe area, orientation, accessory views and dismissal; web uses
document layout and focus management. OTP and numeric inputs specify IME, paste and
autofill while keeping one `value`/`onChange` contract.

## Changing a family

1. Start from a family a production app uses (Tier 1). A new family arrives with a call
   site in a consuming or showcase app and starts `experimental`.
2. State the contract first: state ownership, events, refs, compound parts, accessibility
   intent, platform seams. Remove props with no caller.
3. Capture the defect with the smallest failing test, or a release-build trace for a
   performance claim.
4. Refactor behind the public contract, with semantic classes, shared recipes and the
   shared interaction primitives.
5. Verify at the layer that can see the failure.
6. Update the consuming app in the same change.
7. Update the reference, the showcase, `docs/stability.md` and the changeset, then run
   `bun run verify` and the applicable review cards.

## Decisions not being revisited

| Decision                            | Reopen only when                                                              |
| ----------------------------------- | ----------------------------------------------------------------------------- |
| One styling foundation              | All five conditions below hold at once                                        |
| One renderer, no parallel DOM track | A product ships a surface React Native Web cannot serve                       |
| No bare React Native support        | A product ships bare and carries its own fixture                              |
| No N-1 SDK matrix                   | Two products are stuck on different SDKs for reasons we cannot fix            |
| No deprecation machinery yet        | The first stable release, or more consuming apps than can be migrated by hand |
| Desktop via web or PWA              | A product needs a native desktop surface and funds its test matrix            |

A compiler-based styling system replaces the foundation rather than extending it. Reopen
that only when SSR-first web output is required, the web gets equal product and QA
investment, measured styling cost is a release-build bottleneck, the team accepts a full
replacement, and a spike of a real flow shows a clear gain. Then migrate completely;
never run two public styling systems at once.
