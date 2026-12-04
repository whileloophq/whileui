---
'@thewhileloop/whileui': major
---

WhileUI 6 splits the renderer-free code into `@thewhileloop/whileui/core`, moves the date
pickers and adds charts on subpaths of their own, so an app bundles only what it uses. It
also redesigns toasts as a bar at the bottom of the screen, keeps fields usable with the
keyboard up in every overlay, and adds a one-component app root, a setup CLI and an
experimental bridge that lets an agent operate a screen. The breaking changes below each
say what to change at the call site. Several are visual or accessibility changes with no
type error, so read the whole list before upgrading.

## Breaking changes

- **Uniwind 1.14.0 or later is required** (was 1.12.0). It is the release WhileUI is
  tested against. It also stops Uniwind rewriting a `ScopedVariables` scope's variables
  on every read, which slowed every themed component under one on the web (fixed in
  1.13.1), and resolves `light-dark()` under a scoped theme on native. Upgrade
  `uniwind` to 1.14.0. Since 1.13.0, React Native follows CSS cascade order when two of
  your classes set the same property, so check any screen that relied on the old order.

- **`@thewhileloop/whileui/core` replaces `@thewhileloop/whileui/tokens`**, which is
  removed. `./core` holds everything that needs no renderer: the theme and visual
  contracts, the presets, `themeFromSeeds`, `themePresetToCss`, `checkThemeContrast`, the
  colour maths, the money functions and the agent registry. It imports no React, React
  Native or Uniwind, so a theme script, a test or a tool that draws nothing can use it
  alone. Change the import path; every name `./tokens` had is in `./core`:

  ```ts
  import { themeFromSeeds, themePresetToCss } from '@thewhileloop/whileui/core';
  ```

- **The date pickers moved to `@thewhileloop/whileui/datepicker`**, and
  `react-native-calendars` is an optional peer, so an app with no calendar no longer
  bundles one. Import `DatePickerModal`, `DatePickerTrigger`, `DatePickerInline`,
  `DateRangePickerModal`, `DateRangePickerTrigger`, `useCalendarTheme`,
  `formatDisplayDate`, `formatRangeDisplay` and the `DateRange` and `CalendarTheme` types
  from the subpath, and run `npx expo install react-native-calendars`. `TimePickerModal`
  stays in the root entry. `culori` is no longer a dependency; the colour maths gives the
  same answers.

- **Toasts are a steady bar at the bottom of the screen.** `ToastContainer`'s `position`
  defaults to `bottom`, where the stack sits above WhileUI's `BottomNav`,
  `FloatingBottomNav`, `TabBar` and `DockedInput` and above the keyboard on its own. A toast
  is a bar on the inverse surface, the container's width up to `max-w-md`, with a filled
  check or exclamation mark, a one-line title and description, and a text-button action.
  Three show at once, newer in front. On a phone a swipe dismisses a toast and its timer
  holds while it is touched; the close button shows only on the web and on a toast with
  `duration: 0`, and screen readers get a Dismiss action. On the web from 768px wide the
  stack sits in the corner, 360px wide, opens into a list on hover or focus, and Escape
  dismisses the front toast. The default duration is 4000 ms, or 6000 ms with an `action`.
  `default` and `success` toasts are polite status messages (`role="status"`); only
  `destructive` is an alert. At the call site:
  - pass `position="top"` to `ToastContainer` to keep toasts at the top;
  - drop any padding you added to clear a tab bar or the keyboard, and pass `offset` for
    a bottom bar not built from WhileUI;
  - a test that found a toast as an `alert` finds it as a `status` unless it is
    `destructive`.

- **`FormModalScreen` loses `savingText` and `savingSpinnerColor`.** While saving, Save
  shows its spinner and Cancel waits; the form no longer moves down under a strip. Remove
  both props.

- **`ProductCard` takes `image`, any image source, in place of `imageUrl`.** Replace
  `imageUrl={url}` with `image={{ uri: url }}`, or pass a bundled picture as it is. The
  picture loads through `SmartImage` with its skeleton; a card without one shows an empty
  panel.

- **`Chat`'s empty state.** `exampleMessage` is removed; start the conversation with a
  real message in `messages` instead. `suggestions` sit in one scrolling row above the
  composer until the first message, and `ChatSuggestions` is that row: remove any
  horizontal `ScrollView` or class override you used to keep it on one line. On a wide
  window the composer and the suggestions keep to the conversation's column.

- **Removed API.**
  - `useThemeTokens`: rename to `useThemeColors`; the result is the same.
  - `spinnerVariants`: put any classes on `Spinner`'s `className`.
  - `LoadingScreen` is `LoadingState` filling the screen. Its `size` takes
    `'sm' | 'default' | 'lg'` (change `md` to `default`), `spinnerColor` is removed, and
    `message` also names the spinner for screen readers.
  - `DialogOverlayProps`, which no component took.
  - `tabsTriggerVariants({ state })` moves to `tabsTriggerTextVariants({ state })`. Its
    two values were text colours, set on the trigger's view, where no text could take
    them, so an inactive tab looked active. They now colour the label, `TabsTriggerText`;
    a string child is wrapped in it for you. The active tab's fill is unchanged.
  - `expo-blur` as an optional peer. Frosted surfaces blur through the BlurView you pass to
    `registerFrostedBlurView`, and keep a tint on iOS and Android without one.

- **A class you pass beats the theme's value for the same property**, in every component
  and block, and your `style` applies last. A `rounded-full`, `h-20`, `p-6`, `bg-*` or
  `text-[17px]` that the theme's inline value used to override now applies, and
  `rounded-*` and `border-*` beat the corners and sides a component sets one by one. A
  side class (`pt-0`, `pl-2`, `pe-4`) beats the inline padding on that side and keeps the
  others. `Input`, `Badge`, `DataRow`, `Alert`, `FormControl`, the dialog panels and the
  alert dialog's buttons now take a class over their radius, height and padding, and the
  buttons take your `style`.
  Classes for one platform or state (`web:`, `ios:`, `active:`) still lose; pass `style`
  for those. Safe-area insets stay. Look for classes that never had an effect: they will
  now apply.

- **Look changes with no type error.** Check screens that use these:
  - `<Text size="3xl">` renders at the display step; use `2xl` for the old size.
  - `Alert` has no fill or border by default, and its description uses body type. For a
    filled box, pass `className="border bg-destructive-soft"` (or the matching tone).
  - An unselected `Toggle` or `ToggleGroup` item rests on `bg-muted` with full-strength
    text.
  - `ConfirmActionSheet` draws its actions with `Button`; a destructive one is the solid
    `destructive` button.
  - `ContentSkeleton` draws `PageSkeleton`'s layouts with `padding="sm"`.
  - `Chat`'s suggestions, `TabBar`'s items and the toast action are at least the small
    control height, and `Header`'s right actions at least that size.
  - A default `Sheet` (`maxHeight="full"`) opens at full height, and a numeric `maxHeight`
    sizes the sheet to its content up to that ceiling.
  - `SegmentedControl wrap="auto"` (the default) measures its labels instead of counting
    them: four or more short labels stay on one row, and two or three long ones wrap when
    one would not fit its share of the width. Pass `wrap={false}` or `wrap` to fix the
    layout either way.

- **Roles that change what tests and screen readers find.**
  - On the web a `SelectTrigger` is a `combobox`, named by the value it shows after its
    `FormLabel`. A test using `getByRole('button')` for it now uses
    `getByRole('combobox')`.
  - `PlanToggle` is a two-segment `SegmentedControl` and a radio group named "Billing
    period" (`accessibilityLabel` renames it). Check its look if you styled the old track.
  - `SectionedList` and `TimelineFeed` are lists: each section's rows sit in a list view
    and each row in a list item. A `renderItem` whose root relied on being a direct child
    of `SectionedList`'s outer view should check its layout.
  - On iOS the tab bars carry the tab bar trait, so VoiceOver reads each item as a tab.

- **Reduced motion without a provider.** Without `MotionProvider`, `useMotionPolicy()`
  reports the system's reduced-motion setting at start-up, as Reanimated does, instead of
  always full. Tests report reduced motion, so wrap a component in
  `<MotionProvider mode="full">` to assert on its animation.

- **Overlays and the keyboard.** Opening a `Sheet`, `Dialog` or `AlertDialog` blurs the
  field focused behind it, and closing one closes the keyboard. To put the person back in
  that field afterwards, pass `returnFocus` to `Sheet`, `DialogContent` or
  `AlertDialogContent`. Inside these overlays, `KeyboardAwareScrollView` and
  `SheetContent` default `automaticallyAdjustKeyboardInsets` to false and
  `KeyboardAwareScreen` and `Chat` stop avoiding the keyboard themselves, because the
  overlay does it. `Chat` measures where it sits on screen and raises its composer by the
  part of the keyboard that covers it, so `keyboardVerticalOffset` is now extra height on
  top of that: remove an offset you passed for a header.

## Added

- **`WhileUIProvider`**, the app root in one component: `FontProvider` when you pass
  `fonts`, `MotionProvider`, `ToastProvider` with its `ToastContainer`, and `PortalHost`,
  in the order they need. Your providers go inside it so they can raise toasts; one that
  portalled content reads, such as a query client a `Popover` uses, goes outside it.

- **Setup CLI.** `npx @thewhileloop/whileui init` installs WhileUI and its peers through
  `expo install` in an Expo app on SDK 58, writes `metro.config.js`, completes
  `global.css` and generates a light and dark theme (`--brand` builds it around one
  colour); it never changes what a file already has. `doctor` checks any app and exits
  non-zero on a missing peer, a wrong Metro wrapper, an unreachable stylesheet, missing
  colour tokens or a missing `PortalHost`. `theme --brand <colour>` prints or writes a
  full theme with its contrast failures. `@import '@thewhileloop/whileui/whileui.css';`
  replaces the `@source` line in `global.css`; an existing `@source` keeps working. The
  `@rn-primitives` packages behind Select, Popover, Tooltip and HoverCard are now
  dependencies, so an app can remove them from its own.

- **Charts on `@thewhileloop/whileui/charts`**: `LineChart`, `BarChart`, `DonutChart`,
  `Sparkline` and `ProgressRing`, drawn with `react-native-svg` as an optional peer. Each
  draws itself in under the motion policy, takes the theme's primary unless given a colour,
  and is one image named by a summary of its data (`formatValue` reads amounts as money).
  `LineChart` takes `labelInset` for an edge-to-edge chart, and a `Sparkline` with
  `accessibilityLabel=""` is hidden from assistive technology.

- **`@thewhileloop/whileui/expo-router`**, with expo-router as an optional peer.
  `tabsFromRouter(props)` drives `BottomNav`, `FloatingBottomNav` or `TabBar` as the
  `Tabs` navigator's `tabBar`; choosing the tab already showing emits `tabPress`, so the
  stack pops. `focusedScreenLayout` hides unfocused screens from agents.
  `useTabBarPosition()` sets the navigator's `tabBarPosition`. The experimental
  `FormModalRoute` is a `FormModalScreen` for a form that is a whole route: while `dirty`,
  every way of leaving asks first, including a swipe down, Android back and the browser's
  back. Its `onSave` resolves once saved and rejects when it did not, which brings the
  guard back. Toasts raised while it saves wait until it has gone; `holdToasts={false}`
  shows them at once.

- **Agent bridge (experimental), on `@thewhileloop/whileui/agent`.** In development,
  `installAgentBridge()` lets an agent read and operate a screen through `snapshot`,
  `query` and `act`: as `window.__agent` on the web, and through the Expo dev server on iOS
  and Android. Every control registers itself with no change at the call site, and a step
  names its control by ref or by label. An agent reaches only what a person can: the
  newest open overlay, never a password's text, nothing inside `<AgentHidden>`.
  - `installAgentBridge({ guard })` or `setAgentGuard` decides each step before it runs.
    A control with `agentConfirm` (on by default for a destructive `Button` or
    `AlertDialogAction`) is refused without a guard; pass `agentConfirm={false}` for a
    trigger that only opens a confirming dialog.
  - An `expect` step waits briefly for a control's state to hold the given values, and a
    step that leaves its control unchanged fails, so an agent confirms its work.
  - `agentTools` describes the three calls as model tools, `isAgentActing()` is true while
    a step runs, and `enableAgentControls()` turns registration on for an app's own
    assistant in a release build.
  - `useAgentControl` registers a control the library does not have, with the same guard
    and label lookup.
  - Every control carries its `section`, the named parts of the screen it sits in, and a
    label two controls share takes its section in front: `Sign in > Email`. `AgentSection`
    names a part; `SectionedList` headings and `ListItem` rows name theirs already. A label
    that names several controls fails with each one's full name.
  - An open overlay is a `dialog` control: its title, its description, and `dismiss`
    wherever a person can dismiss it. A select's options are listed only while it is open.
  - `subscribe` reports what changed in the snapshot after each frame that changed it:
    `window.__agent.subscribe`, `agentSubscribe`, and `bun run agent watch` on a phone.
  - `act` calls run one at a time, in the order made, and take an `AbortSignal`: a
    cancelled call that has not started never runs.
  - A step whose label names nothing on screen looks behind closed tabs, accordion
    sections and collapsibles, one level deep, 24 places or 3 seconds at most, and opens
    the one place that holds its control; the result lists it as `opened`. The guard
    decides each opening, marked `look: true` while it is only a look, and is asked again
    for the opening that stays. An `expect` step never looks. Several places holding the
    control fail the step, naming each. `useDisclosure` takes `inPlace` for a caller-drawn
    disclosure to take part.
  - Tab panels, accordion sections and collapsible content are sections named after their
    group and trigger, so a step can name what a closed place holds, `Settings > Billing >
Card name` or `Billing > Card name`, and an agent can write a whole task as one `act`.
    The snapshot ends with an entry of kind `closed` naming the closed places, `query`
    matches them, and a step that names nothing lists the names on screen that share a
    word with it. `AgentSection` takes a function as `label` for a name known after mount.
    The sections in a step now come in order but may skip parts, `Settings > Card name`,
    so a step written for the shorter paths still matches the longer `section` the
    controls inside those parts carry. A step that names its place looks only there first,
    leaving other tabs, and what was typed in them, alone.
  - An agent's `set` on a `Slider`, `RangeSlider` or `useSlider` rounds to `step`, as a drag
    does, where it used to refuse a value off the grid, and the thumb glides there unless
    the motion policy turns animation off. A value that rounds to the current one fails,
    saying so. Its refusal now reads "rounded to steps of", so a test matching the old
    wording needs updating.
  - `useAgentControl` takes `live` for state that moves on its own, as a playhead does:
    subscribers hear of it at most twice a second, and the snapshot marks it `live`.
  - `read()` (`agentRead`, `bun run agent read`, and a fourth tool in `agentTools`) returns
    the text a person can see as `sections`, each a `section` and its `lines`, top to
    bottom, headings marked. It stops at the first line past about a thousand words and
    says how many it left out with `more`. A `runTool` that sent every other name to `act`
    should send `read` to `agentRead`.
  - `AgentText` tells agents the words of something that draws its own text, such as a
    chart from another library.
  - A `set` on a controlled field whose owner refuses the text fails, and the field reads
    what its owner rendered. On a phone, an answer the dropped socket cannot carry is
    dropped rather than thrown.

- **Behaviour hooks (experimental)** for controls drawn your own way, each supplying roles,
  state, activation and agent access while you draw every pixel: `useSingleSelection`,
  `useMultiSelection`, `useToggle`, `useDisclosure`, `useSlider`, `useCombobox`,
  `useSwipeActions`, `useReorder` with `useReorderRow`, `useCarousel`, `useRating` and
  `useHoldToRepeat`. `useRovingFocus` and `rovingTabIndex` give a group of your own one
  Tab stop and arrow keys on the web. An item is named by its own words; one that shows
  none takes an `aria-label`.

- **Interaction components (experimental)** built on those hooks: `Slider` and
  `RangeSlider`, `Autocomplete`, `SwipeRow`, `ReorderableList`, `Carousel`, `Rating` and
  `TokenInput`. Each works by touch, by keyboard on the web and with a screen reader, and
  an agent sets it in one step. `NumericInput`'s steppers repeat while held.

- **Money entry (experimental).** `AmountInput` and `useAmountInput` take the currency's
  decimals, keyboard and placeholder, read a comma as the decimal point, and keep the value
  as decimal text. `size="field"` puts it among other fields in the `Input` shell. From
  `./core`, `amountToMinor`, `currencyDecimals` and `acceptAmountText` give the minor
  units, a currency's decimals and the typing rule.

- **Forms.** `useFocusChain(order, { onSubmit, submitKey })` makes Return move through a
  form and submit from the last field. `FormModalScreen` takes `dirty` and asks before
  Cancel throws input away. Pressing a `FormLabel` focuses its field, and on iOS a field in
  a `FormField` is named by its label (`useFormFieldState()` gives `labelText` for a
  custom control).

- **Sheets you can pull down, and `Select` as a sheet.** `Sheet` and the Select sheet
  follow a pull down on iOS and Android and close past a third of their height or on a
  flick; a pull that starts in a list scrolls it to the top first. On a phone the `Select`
  options rise as a sheet, with a search field past twelve options (`searchable`,
  `searchPlaceholder`, `emptyText`, `label`). `Sheet` takes `label` for a sheet with no
  titled header.

- **Navigation.** The experimental `SideNav` shows an app's places down the left edge, and
  `useNavLayout()` answers `bar` or `rail` at 1024px. `BottomNav` takes `action`, one main
  action drawn between the tabs (`shortLabel` for `SideNav`), and `safeArea` for a bar at
  the foot of the screen. `DrawerMenu` badges show nothing at 0 and `99+` above 99, and
  the count is part of the item's name.

- **Components and props.**
  - Experimental `FieldTrigger`, a field that opens a sheet or picker; the date and time
    pickers draw their triggers with it.
  - Experimental `Fact`, a stored value with its label, and `IconTile`, an icon on a
    tinted tile.
  - `ScrollFade`, a horizontal row that fades an edge with more past it. `CodeBlock`,
    `SegmentedControl wrap="scroll"` and `ChatSuggestions` use it. On iOS and Android it
    fades once the app calls `registerEdgeFadeMask(MaskedView)`.
  - `HeroScrollView`, a screen led by a picture.
  - `FloatingBottomNav` takes `frosted`.
  - `Card` takes `flush` for rows that run to its edge.
  - `Checkbox` and `Switch` take `leading` and forward a ref.
  - `Toggle` takes `size="icon"`, and `Button` takes `size="icon-sm"` (as do
    `controlRecipe` and `controlHitSlop`).
  - `ErrorState` takes `secondaryAction`.
  - `Alert` takes `icon`.
  - `AlertDialogAction` takes `variant="destructive"`.
  - `OverlayHost` takes `closing`.
  - Menus, `DrawerMenu`, `SelectContent` and `PopoverContent` take a `label`.
  - Nav items take `testID`.
  - `metricCardVariants` is exported.

- **Themes.** A preset takes `darkVisual`, visual tokens that apply only in dark mode,
  the utility radii and control spacing included.
  `ThemeBridge` and `useThemeBridge` take `themes={{ light, dark }}` to switch between
  named Uniwind themes; `colorSchemeOf(theme)` reads a theme name ending in `-dark` as
  dark. `colorWithOpacity(color, opacity)` puts a theme colour at an opacity.
  `themePresetsToCss(presets, { default })` writes several presets into one stylesheet as
  `<name>-light` and `<name>-dark` themes, the default also as `light` and `dark`; name
  each in the Metro config's extra themes.

- **`trackRadius` sets the corner of every track**: a `Switch`'s, a `Progress` bar's, a
  `UsageBar`'s and a `Slider`'s. 999, the default, keeps the pill; 0 squares them. A
  Switch's thumb follows it; a Slider's handle stays round. A preset that lists every
  visual token needs the new key.

- **`SmartImage` takes `objectPosition`**, the part of the picture a crop keeps, as CSS
  `object-position` takes it, so a subject off centre stays in frame. It also takes
  `priority`: `'high'` for the picture a screen opens on, fetched first and, on the web,
  at once instead of lazily, so the first screen's largest paint does not wait for it.

- **Font faces.** `FontFamilyMap` takes optional `font-display` and `font-mono` keys.
  `Text`'s `heading` and `display` variants draw in the display face and `code` in the
  mono face; the `font-display` and `font-mono` classes pick them anywhere. A map without
  these keys renders as before.

## Fixed

- **Async callbacks settle.** `onSave`, `onRetry`, `onCheckout`, `onUpgrade`, `onSend`,
  `onConfirm`, `onComplete` and `onRefresh` are typed `() => void | Promise<void>`. While a
  returned promise runs, its button is busy and a second tap does nothing; a rejection is
  caught and the button is ready again. `ConfirmActionSheet` stays open on a rejection and
  shows the error's message. You can drop a `try`/`catch` or busy flag kept only for
  this.

- **Fields stay above the keyboard.** A `Sheet` rises with the keyboard, footer included,
  on its duration and below the status bar; `Dialog` and `AlertDialog` centre above it,
  and `Popover` keeps its content clear of it. A growing `Textarea` keeps its new line in
  view, `DockedInput` and `SmartInput` sit on the keys, and on Android
  `KeyboardAwareScrollView` keeps the focused field visible under a header.

- **Touch targets.** Every control sized below the native minimum gains a `hitSlop` to
  48dp, worked out from the preset, without changing how it looks; a `hitSlop` you pass
  wins. `Button variant="link"` is at least 24px wide on the web.

- **Names and announcements.**
  - Dialogs, sheets, menus, the drawer and the pickers are named by their titles or
    triggers.
  - A loading `Button` keeps the name its words give it.
  - `UsageBar` is a progress bar read as "8 of 10".
  - `MetricCard`'s figure is not a heading.
  - `TimePickerModal`'s wheel rows are hidden from screen readers on the web.
  - The web Select listbox and Popover dialog have names.

- **App font.** Every part that draws words takes the `FontProvider` font, and a weight
  class on a field draws that weight. `Text variant="code"` draws in the map's
  `font-mono` face rather than the body font.

- **Layout.**
  - On the web, an `Input` at a large text size no longer pushes its row past the screen.
  - `Pagination` wraps its controls under the count on a narrow screen.
  - `SmartImage` and `ProductCard`'s image show on iOS and Android.
  - A single-line field never carries a line height.

- **A `Switch` that is off shows on every theme.** Its track keeps the `input` fill inside
  an outline in `muted-foreground`, which a theme already keeps readable on its surfaces,
  so the track no longer vanishes on a card where `input` sits close to the page. Off, the
  thumb is smaller and drawn in `muted-foreground` where that stands 3:1 from the fill
  (WCAG 1.4.11), otherwise in whichever of `foreground` and `background` stands further
  from it, as on a theme whose fields are filled in its ink. On, the thumb is
  `primary-foreground`, so it shows on a light brand colour. Nothing to change at the call
  site; check a custom theme's off switches on the page.

- **A frosted surface on the web blurs within its own corners.** Chromium does not clip a
  child's `backdrop-filter` to a parent's rounded overflow, so a frosted `Card`, sheet or
  popover showed the blur's square corners past its own. The blur layer now takes the
  surface's corners. The lit edge, a solid bar with a hard lower edge, is now a sheen in
  `surface-highlight` that fades in from the edge and follows the corners. Nothing to
  change at the call site; `--ui-frosted-highlight-height` still scales the sheen, and 0
  turns it off.

- **`themeFromSeeds` derives a focus ring that shows.** The ring starts from the brand
  colour and is darkened or lifted until it reaches 3:1 on the page, so a light brand such
  as yellow no longer leaves keyboard focus invisible. The brand colour itself is still
  used as given for buttons, and `checkThemeContrast` still reports where it is too light
  to read as text. A theme generated before this keeps its old ring until it is generated
  again.

- **`checkThemeContrast` measures colours as they are drawn.** A vivid `oklch()` outside
  sRGB is clipped before its ratio is taken, as the screen clips it, and `pass` compares
  the exact ratio: 4.496 no longer passes 4.5. `ratio` is still rounded for display. Run
  the check again on a palette written by hand; a pair that passed narrowly may now fail.

- **A link stays readable on a pale brand colour.** A `Button variant="link"` and a link
  in `Markdown` take the brand colour where it reads on the page at 4.5:1, and the ink,
  still underlined, where it does not, as with yellow on cream. Nothing to change at the
  call site; a `className` colour on `ButtonText` still wins.

- **One light for the interface: `--ui-light-angle`.** The new visual token `lightAngle`
  says where the light comes from, in degrees clockwise from the top. Shadows fall away
  from it, and a frosted surface's sheen lights each edge as directly as that edge faces
  it. The default, 0, is light from above, so shadows and frosted surfaces look as they
  did. `lightOnEdge` and `shadowOffset` in `@thewhileloop/whileui/core` are the same maths,
  for art of your own. A preset that lists every visual token needs the new key.

- **Theme reads cost half as much, or less.** `useThemeColors` read every colour under both
  of its names, `--color-*` and the `--app-color-*` fallback, on every render. It now
  reads the fallback only for a colour whose first value does not parse (Android still
  prefers the fallback), which halves the style lookups each themed component makes per
  render on the web. Components also read their theme once: a frosted `Surface`, a
  popover or a sheet read its visual tokens and colours two or three times, once per
  recipe, and now read them at the top and pass them on. The colours and sizes that come
  back are the same; nothing to change.

- **An optional web patch for `uniwind@1.14.0` ships in `patches/`.** Uniwind looks up
  every theme variable again on each read, so on a slow phone a slider that restyles a
  page of cards can stall for as long as half a second. The patch keeps each themed
  section's reads until a theme, colour scheme, direction, stylesheet, variable update or
  media query changes. It is opt-in: pin `uniwind` to `1.14.0`, copy the file, and add it
  to `patchedDependencies` (`docs/reference.md` > Theme reads on the web). It is temporary,
  until a Uniwind release keeps the reads itself.

- **`Progress` draws its track in `muted`**, as `Slider` does, rather than `secondary`,
  which on a theme with a bright secondary colour read as a second value.

- **Behaviour.**
  - A controlled `NumericInput` keeps a typed decimal point.
  - A controlled single-choice `ToggleGroup` clears with `''`.
  - `Slider` settles at a value its `onValueChange` held back.
  - `Autocomplete` shows a `value` set from outside.
  - `SplashScreen` finishes once however often its parent renders.
  - `MenubarTrigger` takes a plain string.
  - Skeletons pulse in step from one clock and hold still under reduced motion.
  - A frosted surface without a registered BlurView tints instead of throwing on device.
  - `Autocomplete` and `useCombobox` close their suggestions as the field loses focus, and
    a slow press on a suggestion still chooses it. The list keeps focus in the field on
    the web: spread `getListProps()` (now typed `ComboboxListProps`) on a list you draw.
  - Overlays unmount when their exit animation ends rather than on a timer beside it, so
    one that reopens mid-exit stays.
  - `Carousel` opens on its `defaultIndex` or `index`, and keeps that slide in place when
    its width changes.
  - A frosted backdrop blurs with the dark tint in a named dark theme such as `paper-dark`.
  - `AlertDialog presentation="native"` shows the system alert once per opening however
    often its owner renders, and an `asChild` `AlertDialogAction` runs its child's
    `onPress` from the system alert too.
  - A title or description with a value in it, `Delete {n} photos?`, reaches the system
    alert, screen readers and agents without doubled spaces.
  - A caller's `onPress` on `AccordionTrigger` runs beside the toggle rather than replacing
    it. A `style` on `AccordionContent`, `CollapsibleContent` or a disabled `FormField`
    joins the component's fade or dimming rather than replacing it.
  - `CollapsibleContent forceMount`, closed, takes no touches, is hidden from screen
    readers, and leaves the layout once its fade ends. Code that measured closed content
    sees it collapse.
  - `Avatar` shows its fallback while the image loads, after it fails, and when the source
    changes or `AvatarImage` goes. `AvatarImage` now sits absolutely inside the avatar.
  - `CodeBlock` leaves the code its own words for screen readers; the header says which
    language it is.
  - A labelled `Checkbox` takes its touch slop from the row's height, above and below
    only, so rows in a list no longer reach into each other.
  - `DialogContent` keeps VoiceOver inside its panel, as `AlertDialogContent` does.
  - `TimePickerModal` opens a `value` between two `minuteStep` rows on the earlier row, and
    Done saves what the wheel shows: 10:07 on a 15-minute step showed 10:00 and saved
    10:07. On the web a scrolled wheel now selects the row it stops on, and each wheel
    tells a screen reader its value.
  - The date, range and time pickers keep their trigger on the page while the sheet is
    open, so focus returns to it on the web, and each sheet's title is a heading.
  - `PullToRefreshScrollView` leaves keyboard avoidance to a `Sheet` or `Dialog` that lifts
    itself, as `KeyboardAwareScrollView` does, so iOS no longer counts the keyboard twice
    there. Pass `automaticallyAdjustKeyboardInsets` to choose.
  - `DrawerMenu` marks the row for `value` as the current page on the web and selected on
    native. Agents reach the rows through the drawer's navigation control.
  - `SmartImage` shows a new `source` after an earlier one fell back.
  - `HeroScrollView` stretches its picture from the top of the screen when pulled down,
    with no gap above the sheet.
  - `BarChart` hangs a negative value below zero. `DonutChart` neither draws nor reads a
    part of zero or less, so all-zero data draws nothing.
  - `SectionedList` keeps the rows it drew when a section is added above them.
  - `SmartInput`'s rotating placeholder keeps `placeholderPrefix` still, types at the pace
    set, and runs no timer through its pause.
  - `Select` takes `value={null}`, controlled with nothing chosen, and its `onValueChange`
    reports the item's label on the web too, where it repeated the value. `SelectField`
    shows its placeholder again for a `value` that matches no option, so a form reset
    clears it.
  - A disabled `RadioGroup` disables, dims and announces every item.
  - `NumericInput` keeps a typed figure finer than its `step`, steps at the finer of the
    step's and the value's decimals, and clamps to `min` and `max` before
    `onSubmitEditing` runs.
  - Bold, italic, struck and linked `Markdown` keep their heading's or paragraph's face,
    weight and `textStyle` colour.
  - `TabsTrigger` takes a string label, which no longer throws on iOS and Android.
  - Toasts past the third stay out of reach when the web stack opens, and dismissing the
    focused toast lets the others time out again.
  - `SegmentedControl` keeps its segments mounted while `wrap="auto"` measures, so focus
    and agents keep them.
  - `Progress` draws an empty bar, and reports 0, for a value that is not a number.
  - `OTPInput` takes its name from your `aria-label` or `accessibilityLabel`, reports
    invalid and disabled, and blinks its cursor on the animation clock, still under
    reduced motion.
  - `TokenInput` at `maxTokens` stops taking text and suggestions and says so, as its
    docs said, rather than dropping text on Return.
  - `PopoverContent`'s `insets` is native only, as the web popover ignores it.

- **Vite.** `withWhileUIViteCompat` builds the app's own `.tsx` again, defines `__DEV__` and
  `global`, and resolves the `.web` files of the published package. It keeps the app's
  own `build.commonjsOptions.ignore` beside its own, and the app's other CommonJS and
  esbuild options win. `./agent` and
  `./charts` build in Vite. `SelectContent`'s `position` and `Pressable`'s
  `focusIndicator` act on the web only.

- **Package layout.** The behaviour hooks moved from `dist/lib` to `dist/behavior`, and the
  pieces the components share to `dist/parts`. Neither folder has an entry: import the
  hooks from the root as before. An import that reached into `dist/lib` was never
  supported and now fails; take the name from the root entry instead.
