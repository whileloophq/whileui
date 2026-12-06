# Stability inventory

The maturity of every component and block family and the evidence behind it. The levels
are defined in `docs/architecture.md` > Maturity and lifecycle.

**The headline is generated** by `bun run docs:stability` (`scripts/stability-survey.mjs`)
from the source and the Tier 1 table, and `test:scripts` fails when it is stale. The tier
tables are kept by hand, since production call sites live in consuming apps' source:
update them in the same change as anything that adds, removes or promotes an export, then
regenerate.

## Headline

<!-- stability:headline -->

| Measure                                                        | Count |
| -------------------------------------------------------------- | ----- |
| Families (component directories, exported block files, charts) | 115   |
| Shipped in a production application (Tier 1)                   | 31    |
| Not in Tier 1                                                  | 84    |
| Component families with a contract suite                       | 52/62 |
| Block families with a contract suite                           | 41/48 |
| Chart families with a contract suite                           | 5/5   |
| Qualifying as `candidate` (Tier 1 with a suite)                | 25    |

<!-- /stability:headline -->

No family meets the definition of done for `stable` yet. A family with a suite but no
production call site stays `experimental`, however thorough the suite.

## Tier 1: shipped in a production app

Each has a production call site and is `candidate` once it has a contract suite.

| Family                    | Area       | Level                    |
| ------------------------- | ---------- | ------------------------ |
| `Alert`                   | component  | `candidate`              |
| `AlertDialog`             | component  | `candidate`              |
| `Badge`                   | component  | `experimental`, no suite |
| `FAB`                     | component  | `candidate`              |
| `Button`                  | component  | `candidate`              |
| `Card`                    | component  | `candidate`              |
| `DataRow`                 | component  | `candidate`              |
| `FormField`               | component  | `candidate`              |
| `Input`                   | component  | `candidate`              |
| `NumericInput`            | component  | `candidate`              |
| `OTPInput`                | component  | `candidate`              |
| `Pressable`               | component  | `candidate`              |
| `Progress`                | component  | `experimental`, no suite |
| `Row`                     | component  | `experimental`, no suite |
| `SegmentedControl`        | component  | `candidate`              |
| `Separator`               | component  | `experimental`, no suite |
| `Skeleton`                | component  | `candidate`              |
| `Spinner`                 | component  | `experimental`, no suite |
| `Stack`                   | component  | `experimental`, no suite |
| `Switch`                  | component  | `candidate`              |
| `Text`                    | component  | `candidate`              |
| `Textarea`                | component  | `candidate`              |
| `DatePickerModal`         | datepicker | `candidate`              |
| `DockedInput`             | layout     | `candidate`              |
| `EmptyState`              | layout     | `candidate`              |
| `FormModalScreen`         | layout     | `candidate`              |
| `KeyboardAwareScreen`     | layout     | `candidate`              |
| `PageSkeleton`            | layout     | `experimental`, no suite |
| `PullToRefreshScrollView` | layout     | `candidate`              |
| `SmartInput`              | layout     | `candidate`              |
| `DrawerMenu`              | navigation | `candidate`              |

## Tier 2: shown in the showcase only

Rendered in the showcase apps, not yet in a shipping screen; `experimental` until an app
ships them.

`Accordion`, `AspectRatio`, `Avatar`, `Checkbox`, `CodeBlock`, `Collapsible`, `Container`,
`ContextMenu`, `Dialog`, `DropdownMenu`, `HoverCard`, `Label`, `LabeledField`, `Markdown`,
`Menubar`, `MotionProvider`, `Pagination`, `SearchField`, `SelectField`, `Popover`,
`RadioGroup`, `Select`, `Surface`, `Tabs`, `Toast`, `Toggle`, `ToggleGroup`, `Tooltip`,
`View`, `AmountInput`, `Autocomplete`, `Carousel`, `Fact`, `FieldTrigger`, `IconTile`,
`Rating`, `ReorderableList`, `ScrollFade`, `Slider`, `SwipeRow`, `TokenInput`,
`ChatConversation`, `ChatMessageBubble`, `CheckoutSummary`, `FeatureGate`, `MetricCard`,
`PlanToggle`, `PricingCard`, `ProductCard`, `SubscriptionCard`, `UpgradeBanner`,
`UsageBar`, `DateRangePickerModal`, `DatePickerInline`, `TimePickerModal`, `ActionBar`,
`AppShell`, `ConfirmActionSheet`, `ContentSkeleton`, `ErrorBoundary`, `ErrorState`,
`KeyboardAwareScrollView`, `LoadingScreen`, `LoadingState`, `ScreenSkeleton`, `Sheet`,
`WhileUIProvider`, `ListItem`, `NotificationItem`, `SectionedList`, `TimelineFeed`,
`SmartImage`, `BottomNav`, `FloatingBottomNav`, `Header`, `PageHeader`, `SideNav`,
`TabBar`, `SplashScreen`, `HeroScrollView`, and the charts on
`@thewhileloop/whileui/charts`: `LineChart`, `BarChart`, `DonutChart`, `Sparkline`,
`ProgressRing`.

## Evidence for experimental families

What holds each newer family and hook, by layer. Jest is the contract suite beside the
source; the browser specs run in Chromium and WebKit; the Maestro flows are under
`e2e/maestro/`.

- **`useSingleSelection`, `useToggle`, `useDisclosure`, `useMultiSelection`.** Jest holds
  `useMultiSelection`'s controlled and uncontrolled selection and disabled options. The
  other three are held through the suites of the components built on them: `TabBar`,
  `BottomNav`, `FloatingBottomNav`, `Checkbox`, `Switch`, `Toggle` and `Collapsible`.
- **`Slider`, `RangeSlider`, `useSlider`.** Jest: steps, bounds, order, agent refusals.
  Browser: `e2e/slider.spec.ts`, the keys, a click and a drag.
- **`Autocomplete`, `useCombobox`.** Jest: matching, the limit, choosing and un-choosing,
  the spoken count, closing on blur. Browser: `e2e/autocomplete.spec.ts`, the combobox
  keys, a click before the blur, the live count, axe with the list open. Native:
  `autocomplete-keyboard.yaml` taps the lowest suggestion with the iOS keyboard up.
- **`SwipeRow`, `useSwipeActions`.** Jest: the actions menu, the hidden buttons, the agent
  control. Browser: `e2e/swipe-row.spec.ts`, a mouse swipe, Undo, the keyboard path, an
  agent.
- **`ReorderableList`, `useReorder`, `useReorderRow`.** Jest: the move actions, the
  announcements, an agent's moves, every row's height under native shared-value timing.
  Browser: `e2e/reorderable-list.spec.ts`, a mouse drag, the arrow keys with focus
  following, an agent.
- **`Carousel`, `useCarousel`.** Jest: slide announcements, the dot tabs, a swipe
  settling, agent refusals, which slides are drawn. Browser: `e2e/carousel.spec.ts`, a
  dot, the keys, a trackpad swipe, an agent.
- **`Rating`, `useRating`.** Jest: taps, swipes, bounds, the read-only image, agent
  refusals. Browser: `e2e/rating.spec.ts`, the keys, a click, an agent.
- **`TokenInput`.** Jest: Return, a comma, Backspace, the remove buttons, suggestions, the
  limit, announcements, an agent's `set`.
- **`AmountInput`, `useAmountInput`.** Jest: decimals by currency, minor units, the comma,
  refused keystrokes, the signed case, an agent's `set`.
- **`SideNav`, `useNavLayout`.** Jest: the rail's tabs and its action outside their
  tablist, the same agent control as `BottomNav` with the same items, the switch at
  1024 px, and `useTabBarPosition` beside it.
- **`FieldTrigger`.** Jest: its name, opening through `useDisclosure`, one agent
  registration, the field's radius, border and press, and `FormField`'s states. The three
  date and time pickers draw their triggers with it.
- **`useHoldToRepeat`.** Jest: `NumericInput`'s steppers repeat while held, add nothing
  on release, and stop at a bound.
- **`useStepper`.** Jest: bounds, float-safe stepping, hold-to-repeat stopping at a bound,
  adjustable VoiceOver actions, web arrow, Home and End keys, agent `set` and hidden inner
  buttons.
- **`useSteps`.** Jest: index, progress, statuses, `next`/`back` skipping disabled steps,
  `aria-current="step"`, read-only progress trackers and agent `select`.
- **`useFocusChain`.** Jest: Next on every field but the last, a field not mounted
  skipped, the last field's submit, a multiline field left alone, and the chain across
  `Input`, `NumericInput`, `AmountInput` and `Textarea`. Native: `focus-chain.yaml` moves
  through three fields with Return on iOS.
- **`Fact`.** Jest: it reads as one element, label then value, and the muted value.
- **`IconTile`.** Jest: hidden from screen readers, its corner capped by the theme's
  largest radius, the dimmed state.
- **`ScrollFade`.** Jest: which ends fade as the row scrolls, the mask's widths, right to
  left, the box the mask draws in, the caller's scroll throttle. Browser:
  `e2e/scroll-fade.spec.ts`, the category strip's faded sides at rest and at the end in
  both directions; `e2e/clipped-text.spec.ts` holds every catalog screen in every look
  free of cut words. `CodeBlock`, `SegmentedControl`'s scroll mode and `ChatSuggestions`
  scroll in it.
- **`WhileUIProvider`.** Jest: the toasts, motion policy, fonts and portal host it
  provides; `doctor` accepts it as the root. The showcase apps use it.
- **`FormModalRoute`.** Jest, against a mocked navigator: the question before leaving
  with unsaved input, Discard dispatching the leave, a save leaving without asking.
- **`AgentHidden`, `AgentSection`, `AgentText` and the agent bridge.**
  `@thewhileloop/whileui/agent`, the registration it adds to every control,
  `agentConfirm`, `isAgentActing`, `agentSubscribe`, `agentRead` and `agentTools` are
  experimental. Jest covers each family of control, refusals, secret fields, overlay
  layers and the overlay as a control, sections, the guard, a control that needs a person,
  telling an agent's change from a person's, navigating then filling a field in one call,
  subscriptions, the order of calls, cancelling, looking behind closed tabs, sections and
  collapsibles (one place, several, none, a refusing guard, a subscriber), and reading a
  screen's text. Browser: `e2e/agent-bridge.spec.ts` drives the catalog through
  `window.__agent`, and `e2e/agent-reach.spec.ts` holds every catalog screen to a name
  for each control that no other control shares, reaches a field behind a closed tab and
  reads a screen's text. Native: `bun run test:agent-native` drives a phone through the
  dev server, including a subscription, a cancel, a field behind a closed tab and a read
  from the computer, and has Maestro confirm the screen (run on iOS); it needs a running
  debug build, so it is not part of `verify`.

`@thewhileloop/whileui/core` holds what needs no renderer, each export named in
`src/core/index.ts`. The theme and visual contracts, the presets, `themeFromSeeds`,
`checkThemeContrast` and the colour maths have the standing they have from the root
entry. The agent registry, `agentTools` and the money rules (`currencyDecimals`,
`amountToMinor`, `acceptAmountText`) are experimental. `verify:package` runs the packed
`./core` under Bun with no renderer, building a theme and pressing a registered control,
and `packages/ui/scripts/entry-weight.test.mjs` holds the core to importing only itself
(`docs/architecture.md` > The core entry).

## What each layer cannot prove

- **Jest cannot resolve theme variables.** Uniwind reads CSS variables from
  Metro-compiled CSS, which Jest cannot produce, so the harness stubs `useCSSVariable`
  and visual and colour tokens take their fallback path under test. Real resolution is
  proven by the browser and device layers. `useInteractionTokens` does not use that hook.
- **Jest cannot see keyboard avoidance.** `KeyboardAvoidingView` consumes its `behavior`
  prop rather than forwarding it, and React Native Testing Library queries host elements
  only. Avoidance is held by `keyboard-dock.yaml`, `sheet-keyboard.yaml` and the other
  keyboard flows; the web dock by `e2e/keyboard-dock.spec.ts`.
- **Only iOS shows accessibility containment.** An overlay whose backdrop is accessible
  becomes one accessibility element, its buttons unreachable by VoiceOver. React Native
  Testing Library walks the React tree, the browser keeps descendants in the DOM, and
  Android's UIAutomator tree keeps every node whatever TalkBack groups, so none of them
  tells the broken state from the fixed one. The iOS run of `alert-dialog`,
  `overlay-reachability`, `drawer-lifecycle` and `nested-overlays` is the gate.
- **A simulator with its hardware keyboard connected shows no software keyboard**, so a
  keyboard flow passes with nothing covered. Judge a keyboard result on a screenshot that
  shows the keyboard.
- **The axe ratchet only bounds violations from above.** A component that renders nothing
  reports fewer violations, not more; `e2e/runtime.spec.ts` fails on any uncaught error on
  any catalog screen.

## Accessibility: implemented and verified

How far each claim has been checked. None of these layers is a screen reader in a
person's hands.

- **Implemented and held by Jest and React Native Testing Library:** roles, names,
  states and hints on every control with a contract suite, per platform where they
  differ (`TAB_GROUP_ROLE`, a navigation landmark on the web only, a `FormLabel` hidden
  from iOS when it names its field). These suites read the props React Native receives,
  not what the platform does with them.
- **Verified in browsers:** `bun run test:web` on Chromium and WebKit holds each catalog
  screen's accessibility tree as a baseline (`e2e/accessibility-tree.spec.ts`), runs axe
  as a ratchet, and drives keyboard patterns, focus return and overlays by keyboard.
  Known axe findings that remain: `label-content-name-mismatch` on a tab whose name adds a
  count to its visible word, and `nested-interactive` on `Rating`.
- **Verified on an iOS simulator:** the Maestro flows in `e2e/maestro` pass against a
  release build on an iPhone 17 Pro simulator (iOS 26.5); `sheet-drag`, `textarea-growth`
  and `focus-chain` have changed since and passed on a debug build only. The flows read
  the hierarchy VoiceOver reads, so they prove each control is an element of its own with
  the expected name; they do not hear VoiceOver's announcements or use its gestures. The
  agent bridge check (`bun run test:agent-native`) passes on the same simulator with a
  debug build.
- **Verified on an Android phone:** the Maestro flows pass against a release build on a
  Pixel 9 Pro XL (Android 16), `sheet-drag` in its earlier form: its pull from a row has
  not run on Android. The agent bridge check passes on a Pixel 8 emulator. These flows
  prove less about grouping on Android than on iOS (see What each layer cannot prove).
- **Not verified:** a pass with VoiceOver or TalkBack by a person, a physical iPhone,
  large text, right to left, and switch or voice control.

## Known gaps

- **No containment flow for `Menubar`, `DatePickerModal`, `DateRangePickerModal` or
  `TimePickerModal`** on iOS.
- **The three date and time pickers still slide their backdrop with the panel**; the
  other overlays fade the backdrop in place.
- **Escape is ignored on web while a modal animates in.** React Native Web arms the
  handler when the entry animation ends. Left as platform behaviour: arming it earlier
  means owning Escape on every host. The browser suite waits for animations to settle.
- **Overlay edge padding on web.** `PopoverContent` defaults its `insets` to the safe
  area plus a margin on native. The `@rn-primitives/popover` web build drops `insets` and
  passes Radix no `collisionPadding`, so a popover near the left edge still sits at 0.
  Closing it takes a `.web.tsx` for `PopoverContent` on `@radix-ui/react-popover`
  directly, which `docs/architecture.md` > Platform contract allows. `DropdownMenu`,
  `ContextMenu`, `Menubar` and `HoverCard` share the limitation.
- **`FormModalRoute`'s swipe down and Android back** are not held by a Maestro flow.
- **`ScrollFade` right to left** is not checked on a device.
- **A `KeyboardAwareScreen` with a docked bar inside a native sheet** falls short by the
  sheet's offset from the top of the screen.
- **Keyboard docks under large text, right to left, IME composition and autofill**, and a
  VoiceOver and TalkBack pass over them, are not yet run.
- **Upstream:** facebook/react-native#50152, an invisible layer on iOS when a second
  Modal opens while a first is closing. Nested hosts are not that sequence;
  `nested-overlays.yaml` closes and reopens quickly to check it.
- **Release-build interaction traces** are not yet recorded; they are part of the gate for
  the first stable release.

## Method

- **Families**, not symbols. A family is a directory under `components/`, a file under
  `blocks/` that a package entry exports a component from, or one of the charts.
  `*Props` types and compound parts belong to their parent. `calendar-header.tsx`
  (internal to the pickers) and `nav-icon.tsx` (types and a helper) are not families.
  `MotionProvider` sits in Tier 2 but lives in `lib/`, so the survey does not count it.
- **Shipped** means at least one export is imported from `@thewhileloop/whileui` in a
  production application's source. Which applications those are is not recorded here.
- **Demo** means at least one export is used in the catalog or an app under `apps/showcase`.
- **Tests** means a `*.test.*` file beside the family's source in `packages/ui`. The
  sweeps (`blocks/sweep`, `lib/class-sweep`, `lib/font-sweep`) count for the rule they
  check, not as a family's contract suite.
- Every family is shipped or shown. One that is neither is deleted.
