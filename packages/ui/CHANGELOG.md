# @thewhileloop/whileui

## 6.0.1

### Patch Changes

- Harden the Agent Bridge across web links, overlays, switches, inputs, and router tabs.

  ## Highlights
  - **Web links & press events:** `Pressable` now activates web `onClick` link wrappers (such as Expo Router `<Link asChild>`) without double-firing, and `agentPressEvent()` supplies primary-button mouse fields plus stateful `preventDefault()` / `stopPropagation()`.
  - **Switch & registry reliability:** Idempotent `set(true)` / `set(false)` on `Checkbox`, `Switch`, `Toggle`, and disclosures now short-circuit as `unchanged` instead of timing out; async guards re-check mount and overlay reachability before acting; already-aborted signals cancel immediately; throwing `read()` callbacks return `{ ok: false }`.
  - **Overlays & visibility:** `AgentHidden` (including `focusedScreenLayout`) now suspends `OverlayHost` layers; `PopoverTrigger` and `PopoverClose` register for agents; `AlertDialogContent`, `CollapsibleContent` (`forceMount`), `Carousel` off-screen slides, `TimePickerModal` wheels, and `Toast` duplicate buttons no longer leak; web/tablet `SelectContent` isolates its layer.
  - **Controls, inputs & router:** Menu triggers enforce `disabled`/`loading`/`agentConfirm`; `FAB` (`variant="destructive"`) sets `agentConfirm`; `Input`, `Textarea`, `NumericInput`, and `SearchField` respect `readOnly`; numeric controls reject empty strings, whitespace, and booleans; `tabsFromRouter` omits `href: null` routes and prefers string `tabBarLabel`.

## 6.0.0

### Major Changes

- 6ee91d7: WhileUI 6 moves renderer-free code to `@thewhileloop/whileui/core`, moves date pickers and
  charts onto optional subpaths, redesigns toasts, fixes keyboard avoidance across overlays,
  and adds `WhileUIProvider`, the setup CLI (`init`/`doctor`/`theme`) and the experimental
  agent bridge. Run `npx @thewhileloop/whileui doctor` after upgrading.

  ## Breaking changes

  | Before                                                                                                                                                  | After                                                                                                                                                            |
  | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | `uniwind >=1.12.0`                                                                                                                                      | `uniwind >=1.14.0` (CSS cascade order now applies on React Native)                                                                                               |
  | `@thewhileloop/whileui/tokens`                                                                                                                          | `@thewhileloop/whileui/core` (renderer-free)                                                                                                                     |
  | Date pickers from root (`DatePicker*`, `DateRangePicker*`, `useCalendarTheme`, `formatDisplayDate`, `formatRangeDisplay`, `DateRange`, `CalendarTheme`) | Import from `@thewhileloop/whileui/datepicker` and install optional peer `react-native-calendars` (`TimePickerModal` stays in root)                              |
  | `useThemeTokens`                                                                                                                                        | `useThemeColors`                                                                                                                                                 |
  | `spinnerVariants`                                                                                                                                       | Pass classes to `Spinner` `className`                                                                                                                            |
  | `LoadingScreen size="md"`, `spinnerColor`                                                                                                               | `size="default"`; `spinnerColor` removed                                                                                                                         |
  | `DialogOverlayProps`                                                                                                                                    | Removed                                                                                                                                                          |
  | `tabsTriggerVariants({ state })`                                                                                                                        | `tabsTriggerTextVariants({ state })` (string children auto-wrap in `TabsTriggerText`)                                                                            |
  | `expo-blur` peer                                                                                                                                        | Removed; pass a blur view to `registerFrostedBlurView`                                                                                                           |
  | `FormModalScreen` `savingText`, `savingSpinnerColor`                                                                                                    | Removed (Save shows its spinner)                                                                                                                                 |
  | `ProductCard imageUrl={url}`                                                                                                                            | `image={{ uri: url }}` or bundled image                                                                                                                          |
  | `Chat exampleMessage`                                                                                                                                   | Removed (start with a real message in `messages`; `suggestions` auto-scroll in one row)                                                                          |
  | Deep imports into `dist/lib/*` for behaviour hooks                                                                                                      | Moved to `dist/behavior/*`; import from root entry                                                                                                               |
  | Pre-6.0 generated themes                                                                                                                                | Regenerate (adds `trackRadius` and `lightAngle` visual tokens)                                                                                                   |
  | Vite helper alone                                                                                                                                       | Also install `uniwind`, `tailwindcss`, `@tailwindcss/vite`, `@babel/core` (dev), register `tailwindcss()` + `uniwind({ cssEntryFile })`, and import `global.css` |

  **Behaviour, look and accessibility changes (no type error):**

  - **Toasts:** Bottom bar by default (clears WhileUI nav bars, docked inputs and the
    keyboard); `default`/`success` use `role="status"` (`destructive` stays `alert`). Pass
    `ToastContainer position="top"` for the old position or `offset` for custom bottom bars.
  - **Class precedence:** A passed `className` now beats theme values for the same property
    in every component (`style` still wins for platform/state classes like `web:`/`active:`).
  - **Overlays & keyboard:** Opening `Sheet`/`Dialog`/`AlertDialog` blurs behind fields and
    closing dismisses the keyboard (`returnFocus` restores it). Overlays avoid the keyboard
    themselves; drop `Chat` `keyboardVerticalOffset` workarounds used inside overlays.
  - **Reduced motion:** Without `MotionProvider`, `useMotionPolicy()` now follows the system
    setting (wrap animation assertions in `<MotionProvider mode="full">`).
  - **Visual defaults:** `Text size="3xl"` is the display step (`2xl` for the old size);
    `Alert` is borderless/unfilled by default; unselected `Toggle`/`ToggleGroup` rests on
    `bg-muted`; `ConfirmActionSheet` destructive button is solid `destructive`; default
    `Sheet` opens full height (pass numeric `maxHeight` to fit content); `SegmentedControl`
    auto-wraps unless `wrap={false}`; `UsageBar` uses pill radius (`trackRadius`);
    `ContentSkeleton` maps to `PageSkeleton padding="sm"`.
  - **Roles:** Web `SelectTrigger` is `combobox`; `PlanToggle` is a radio group named
    `"Billing period"`; `SectionedList`/`TimelineFeed` render list items; iOS tab bars carry
    the tab-bar trait; web `BottomNav`/`FloatingBottomNav`/`SideNav` are `navigation`
    landmarks; `Tabs` names its tab list; web `FormMessage` is an `alert`, so
    `getByRole('alert')` also finds field errors.

  ## Highlights
  - **App root & subpaths:** `WhileUIProvider` (with `shareThemeTokens = true` by default to
    avoid per-component `getComputedStyle` storms on web; also at `@thewhileloop/whileui/provider`),
    `@thewhileloop/whileui/charts` (`LineChart`, `BarChart`, `DonutChart`, `Sparkline`,
    `ProgressRing`), `@thewhileloop/whileui/expo-router`, and `@thewhileloop/whileui/agent` +
    `@thewhileloop/whileui/agent/client` (unified iOS/Android/web dev-server bridge + `agentTools`).
  - **Setup & agent CLI:** `npx @thewhileloop/whileui init`, `doctor`, `theme --brand`, and
    `agent` (`snapshot`, `audit`, `read`, `query`, `act`, `watch` over the Expo dev server);
    `@import '@thewhileloop/whileui/whileui.css'` replaces manual `@source`; `@rn-primitives`
    are now direct dependencies.
  - **New experimental components & behaviour hooks:** `Slider`, `RangeSlider`,
    `Autocomplete`, `TokenInput`, `AmountInput`, `SwipeRow`, `ReorderableList`, `Carousel`,
    `ScrollFade`, `Rating`, `FieldTrigger`, `Fact`, `IconTile`, `SideNav`, `HeroScrollView`,
    and 14 headless behaviour hooks (`useSingleSelection`, `useMultiSelection` with
    `getGroupProps()`, `useStepper`, `useSteps`, `useSlider`, `useCombobox`, etc.).
  - **Interaction, forms & themes:** Async handlers settle with automatic busy state;
    `useFocusChain` + first-invalid focus + live error announcements; pull-to-dismiss
    `Sheet` and searchable sheet `Select` on phones; 48dp touch-target `hitSlop`; faster
    shared/cached theme reads + optional `patches/uniwind@1.14.0.patch` for web.

## 5.0.0

### Major Changes

- 261f63e: One prop vocabulary across controls: an overlay is `open` / `onOpenChange`, a selection
  is `value` / `onValueChange`, as in `Dialog`, `Sheet`, `Select`, `Tabs` and the rest.
  Five blocks used their own names. Rename at each call site:

  | Component           | Before                  | After                                                       |
  | ------------------- | ----------------------- | ----------------------------------------------------------- |
  | `DrawerMenu`        | `visible`, `onClose`    | `open`, `onOpenChange` — called with `false` when dismissed |
  | `DrawerMenu`        | `activeKey`, `onSelect` | `value`, `onValueChange`                                    |
  | `BottomNav`         | `activeKey`, `onSelect` | `value`, `onValueChange`                                    |
  | `FloatingBottomNav` | `activeKey`, `onSelect` | `value`, `onValueChange`                                    |
  | `TabBar`            | `activeKey`, `onSelect` | `value`, `onValueChange`                                    |
  | `PlanToggle`        | `selected`, `onChange`  | `value`, `onValueChange`                                    |

  For `DrawerMenu`, `onClose={() => setOpen(false)}` becomes `onOpenChange={setOpen}`.

### Minor Changes

- a8b146f: `Pressable` is now the base every control renders through, and it derives what each
  control used to set by hand. With a press handler it is a `button` unless you pass
  another role, a Tab stop on web with a focus ring, and at least 24px there, where
  `hitSlop` does nothing. Without a handler it is plain content: no role, no feedback and
  no Tab stop. A new `focusIndicator` prop (`ring`, `inset`, `none`) chooses the web focus
  treatment.

  Rows, cards, navigation items, dialog and sheet buttons, the toast and search-field
  buttons, the numeric steppers and the date-picker triggers now render through it. What
  changes for users:

  - Header actions, the Sheet and Dialog close buttons, the AlertDialog and
    ConfirmActionSheet buttons, the date-picker triggers and the drawer items show the themed focus ring on web instead of at most the browser's default
    outline.
  - The Sheet close button draws its cross instead of a "×" glyph, at 44px like the
    toast's, so it no longer sits off-centre.
  - `Chat`'s send button is named "Send message" whether or not it is enabled; its state
    is announced as disabled rather than read out as part of the name.
  - `Chat` suggestions, `ListItem` and `NotificationItem` show the pressed state with
    `bg-state-pressed`; the suggestion chips showed no press at all before.
  - The time picker's wheel rows are no longer Tab stops inside a region hidden from
    assistive technology; the wheels' own adjustable controls remain the keyboard path.

  No props were removed. Two things to check at call sites:

  - A `HeaderBackButton` (or any control built on `Pressable`) rendered without
    `onPress` is no longer announced as a button or reachable by Tab. Pass the handler,
    or wrap it in your router's link with `asChild` so the link supplies one.
  - If you relied on a handler-less `Pressable` being focusable, give it a handler or
    pass `tabIndex={0}`.

- 261f63e: Navigation bars and Select options follow the keyboard patterns, and navigation bars
  colour their icons by state.

  - `BottomNav`, `FloatingBottomNav` and `TabBar` are one Tab stop — the active tab — with
    the arrow keys, Home and End moving between tabs on web. Every tab was its own stop.
  - Their `icon` can be a function of `{ active, color }` (`NavIcon`), so the icon follows
    the tab: primary on the active `BottomNav` tab, primary-foreground on the
    `FloatingBottomNav` pill, muted elsewhere. An icon font takes a colour value, not a
    class, so a fixed-colour icon stayed grey on the active tab — on the floating pill,
    grey on primary.
  - `BottomNav` shows selection by colour alone. It used to dim inactive icons to 54%,
    which also faded the badge inside them below readable contrast.
  - `BottomNav` pads itself evenly. Its extra fixed bottom padding doubled the safe area
    inside `AppShell` and pushed the tabs up.
  - `Select` options draw the focus ring as well as the tinted background, which alone was
    too faint to find.

  What to check at call sites:

  - Write tab icons as `icon: ({ color }) => <Feather name="home" color={color} />`. A
    plain element still renders, in whatever colour you gave it.
  - A `BottomNav` outside `AppShell`, at the bottom of an edge-to-edge screen, needs the
    bottom safe-area inset from its screen.
  - `INTERACTION_TOKENS.inactiveOpacity` is removed; nothing in the library used it after
    this change.

- 9245cd0: Stateful controls follow the WAI-ARIA keyboard patterns on web, which seven of the
  eight checked did not.

  - `RadioGroup`, `SegmentedControl`, single-choice `ToggleGroup` and `TabsList` are one
    Tab stop, and the arrow keys move between items. Before, every item was its own Tab
    stop. Behaviour comes from `@rn-primitives/radio-group`, `toggle-group` and `tabs`,
    now dependencies pinned to 1.5.2, so there is nothing new to install.
  - `Checkbox`, `Switch`, radios and tabs answer Space. React Native Web presses on Space
    only for buttons, so they answered Enter alone; any `Pressable` with one of those
    roles now handles Space itself.
  - `TabsContent` is a `tabpanel` named by its tab.
  - `Accordion` and `Collapsible` triggers say whether they are open (`aria-expanded`).
  - `CollapsibleTrigger asChild` gives the child the press instead of wrapping it in a
    second pressable, which nested one control inside another.
  - `RadioGroupItem` takes `label` and `description`. The row becomes one radio named by
    its text; before, the text beside a radio was a separate element outside the group.

  What to check at call sites:

  - Replace a `Label` placed beside a `RadioGroupItem` with the item's `label` prop.
  - In tests, a multiple-choice `ToggleGroup` item on native is now a `checkbox` that is
    checked, not a `button` that is selected (`getByRole('checkbox')`, `toBeChecked()`).
  - `withInteractivePressableStyle` and `InteractivePressableOptions` are removed. Render
    the control through `Pressable` with `feedback` (`pressedVariant`) and
    `disabledFeedback` (`disabledVariant`), and pass `disabled` to it directly.

- 7dd8d32: Menus close when you choose an item, and work from the keyboard.

  - `DropdownMenuItem`, `ContextMenuItem` and `MenubarItem` with an `onPress` — every real
    item — left their menu open: the item spread your props over its own closing handler.
    Choosing an item now runs your `onPress` and closes the menu; call
    `event.preventDefault()` to keep it open. The three menus now share one
    implementation, so they cannot drift apart again.
  - Triggers say whether their menu is open (`aria-expanded`). On web, opening from the
    keyboard focuses the first item; the arrow keys, Home and End move between items; Escape
    closes and returns focus to the trigger.
  - `ContextMenuTrigger` opened only on a long press, which a keyboard or mouse cannot do.
    On web it also opens on right-click, the context-menu key, Shift+F10, Enter and Space.
  - Every overlay backdrop — Dialog, AlertDialog, Sheet, ConfirmActionSheet, DrawerMenu,
    the menus and the date and time pickers — is one component. On web it is no longer a
    Tab stop sitting in front of the overlay's contents.

  Nothing to change at call sites. `DropdownMenuContentProps` and the other menu part prop
  types are now aliases of one shared type, with the same props as before.

### Patch Changes

- 30800d8: Centred text is centred on iOS and Android, and `BottomNav` badges are redrawn.

  - `Text`, `ButtonText` and `Label` no longer add 4pt of right padding under a
    `FontProvider` on iOS and Android. It pushed every centred label 2pt left of centre —
    button labels, `Badge`, initials, and most visibly a tab's count. `ResolvedFont` loses
    its `paddingRight` field.
  - A `BottomNav` count sits in a fixed line box with tabular digits, so it is centred in
    its pill whatever the font's metrics. It overlaps the icon's top-right corner and grows
    to the right, so "12" no longer spreads back over the icon.

  Nothing to change at call sites.

- 30800d8: Text fields type in the app's font, and `SmartInput` lays its text out like a composer.

  - In a `card`, the text starts 16pt past a slot's glyph. It started 36pt past it: a row gap,
    the field's own padding and the slot's padding stacked up.
  - One line sits on the slots' centre line, and the slots stay on the last line as the
    field grows. One line used to sit a few points above the icons.
  - On the web, the field is one line that grows with what is typed, with no resize grip.
    It was a fixed two-row textarea that scrolled.
  - On the web, focus colours the card's border (in a `bar`, the field's border) instead of
    drawing an offset ring around the field inside the card.
  - `Input`, `Textarea`, `NumericInput`, `SearchField` and `SmartInput` type in the
    `FontProvider`'s regular family. On iOS and Android they typed in the system font beside
    text in the app's own; web was unaffected.

  Nothing to change at call sites.

- 1a06125: On iOS, a `DockedInput` inside `KeyboardAwareScreen` now rises above the keyboard. The
  screen avoided the keyboard with bottom padding, which it measured correctly, but the
  dock is pinned to the screen's bottom edge, and an absolutely positioned view ignores its
  parent's padding: the field and its send button stayed under the keyboard. The screen
  now shortens itself by the keyboard's height instead (`behavior="height"` on iOS).
- 1a06125: `DrawerMenu` renders every row at once. Its list mounted rows after the first render
  batch, and on iOS those rows were drawn but never reached the accessibility tree:
  VoiceOver could not reach any entry past roughly the eighth until the list scrolled.
- dca0656: `HeaderBackButton` (and so `PageHeader`'s back button) and the date pickers' month arrows
  draw their chevrons instead of setting a "‹" or "›" character. The character was small in
  most fonts and sat at the left edge of its 44pt target, so the back button read as a stray
  mark with a gap beside it; the chevron is now centred. Pass `icon` to use your own.
- 1a06125: Fields stay above the keyboard on Android. Since apps draw edge to edge, Android no
  longer shrinks the window for the keyboard, which `KeyboardAwareScreen` and
  `KeyboardAwareScrollView` relied on there, so the docked field and lower form fields sat
  under it. Both now shorten themselves to the keyboard's top edge on Android as on iOS
  (`KeyboardAwareScreen` defaults to `behavior="height"` on every platform); where the
  window still shrinks, the measured overlap is zero, so nothing is applied twice. `FormModalScreen`,
  `SheetContent` and `PullToRefreshScrollView` are now built on `KeyboardAwareScrollView`,
  so their fields follow suit.
  `SmartInput` also turns off Android's landscape full-screen editor, which hid the app
  and its send button while typing.
- 1a06125: `OTPInput` can be tapped and reached by screen readers. Its hidden text field had opacity
  0: below 0.01 an iOS view takes no touches, and iOS and Android both leave it out of the
  accessibility tree, so on iOS tapping the cells did nothing and neither VoiceOver nor
  TalkBack could reach the field. It now sits at 0.011, still invisible — its text is
  transparent and its caret hidden. On Android it also no longer opens the landscape
  full-screen editor, which covered the cells.

## 4.7.1

### Patch Changes

- 3c4a4a2: Small `Button`, `Toggle` and `ToggleGroup` items set their text at label size, the same
  as the default size, instead of caption size (11px in most presets). A small control is
  now shorter, not harder to read. Every `size="sm"` button gets slightly larger text; check
  tight rows of small buttons.

## 4.7.0

### Minor Changes

- 59359ca: - New `display` typography role and `Text variant="display"`: the largest size, for an
  amount, a total or a metric that leads its screen. It reads the new
  `--ui-font-size-display` visual token (36 by default); regenerate your theme, or add the
  variable to a hand-written one. `PricingCard`'s price uses it.
  - `CardTitle` is announced as a heading, so a screen reader can move between cards by
    title.
  - `DataRow` takes `disabled`: the row stays a button but does not fire, dims, and is
    announced as disabled — for a row whose action is busy.
  - The date pickers draw their own month header: "Previous month" and "Next month" are real
    buttons, and the month is announced when it changes. The calendar library's arrows were
    role-less views on web, which Tab reached and Enter could not press.
  - `SearchField` hides an `icon` you pass from screen readers, as it does its drawn
    magnifier; the caller's glyph joined the field's name.

## 4.6.0

### Minor Changes

- 8fe0db0: `FormModalScreen` draws the Cancel · title · Save bar itself. `onClose` is now a "Cancel"
  text button (it was a "×" glyph; set `closeLabel` to change the word), and the new
  `onSave`, `saveLabel` and `saveDisabled` draw a primary Save button that disables and
  shows a spinner while `saving`. The header slots were a fixed 48px, so a Save button in
  `rightSlot` spilled into the title and a long title crowded it; each side now takes the
  width its content needs and the title truncates. `leftSlot` and `rightSlot` still
  replace the buttons.
- 51410d8: `Checkbox` and `Switch` take `label` and `description`. The whole row becomes one
  pressable control named by the label, so pressing the text toggles it. A row composed by
  hand — a `Pressable` with a checkbox role around a `Checkbox` and a `Text` — nests a
  checkbox inside a checkbox, which Android and web expose as two; replace it with `label`.

  Both also show a focus ring on web now. The ring was on the inner box or track, which
  never takes focus, so keyboard users saw nothing. `className` still styles the box or
  track.

- 8fe0db0: New `PageHeader`: the heading at the top of a screen's content — a kicker over the
  title, an optional leading mark and back button, trailing actions, and content such as
  tabs underneath. The title is announced as a header. It is the piece every screen of an
  app otherwise writes for itself.

  `HeaderBackButton` now has a button role, is named "Back" unless given a `label`, hides
  its chevron glyph from screen readers, shows a focus ring on web and meets the touch
  target size. Without the role, React Native Web gave it a Tab stop that Enter and Space
  could not press.

- 51410d8: `themePresetToCss` now also writes Tailwind's `--radius-sm`, `--radius-md`, `--radius-lg`
  and `--radius-xl`, and `--spacing-control-sm`, `--spacing-control` and
  `--spacing-control-lg`, from the preset's visual tokens. Classes in your own markup then
  follow the preset: `rounded-md` is the preset's medium radius rather than Tailwind's fixed
  6px, and `h-control` is its default control height.

  Regenerate your theme file to pick it up. Corners drawn with `rounded-sm` to `rounded-xl`
  change size where your preset differs from Tailwind's defaults; that is the point, but
  check screens that relied on the old values. To keep your own scale, define those
  variables after importing the generated file.

- 8fe0db0: `DataRow` takes `onPress` (and `onLongPress`). With it the whole row is one button: the
  role, the shared pressed background and a focus ring are built in, and a screen reader
  reads the row's content as its name. Without it the row stays plain content. Replace a
  `Pressable` you wrapped around a `DataRow` with `onPress` on the row itself.
- 8fe0db0: New `SearchField` and `useDebouncedSearch`. `SearchField` is a text field with a drawn
  magnifier, a clear button once there is text, and a search return key; `icon` replaces
  the magnifier. `useDebouncedSearch(value, { delay, minLength })` returns the query to
  run: trimmed, `''` below two characters, and 300ms behind the keys.
- 8fe0db0: New `SectionedList` and `Pagination`. `SectionedList` groups rows under a header wherever
  `sectionOf(item)` changes, and draws none when every row is in one section; it renders
  every item, so it is for bounded lists such as one page of results. `Pagination` is
  "83 total · Previous · Page 2 of 4 · Next": it draws nothing for a single page, disables
  the ends, and announces the new page after a press.
- 8fe0db0: New `SelectField`: a labelled single choice from an `options` array of
  `{ value, label, icon? }`, with optional `hint`, `error`, `disabled` and `required`. An
  option may have the value `''` (for "None" or "All"), which the `Select` primitive
  cannot hold on its own. The trigger is named by the label and the current choice, so a
  screen reader hears both. Replace a hand-written label-plus-`Select` wrapper with it.

### Patch Changes

- e61f666: A `FAB` inside a `FABGroup` no longer floats a second time. Each one kept its own
  `floating` placement inside the already-floating group, so the main FAB landed up and
  to the left of the small ones and covered them; the group now lays out its FABs in a
  column whatever their `placement`, and `placement="inline"` inside a group is no longer
  needed.

  `FAB` and `FABGroup` take `safeArea`, which adds the safe-area insets to the floating
  position. Use it over a full-screen view, where a 24pt inset left the button in the home
  indicator and the screen's curved corner; leave it off above a tab bar.
  `fabClearance(size, bottomInset)` takes the inset to match. The floating position is now
  a style rather than `absolute bottom-6 right-6` classes, so a `className` that set
  `bottom-*` or `right-*` should move to `style`.

  The dismiss cross on `Toast` is drawn rather than set as a "×" character, which sat low
  and to one side of its round pressed background in most fonts.

- 3b213b9: Fixes from an accessibility sweep of every catalog screen:

  - `Switch` and `Checkbox` put `accessibilityLabel`, `testID` and the other props you pass
    on the control itself. They landed on the inner box, so on web a switch or checkbox
    named with `accessibilityLabel` had no name. `className` and `style` still style the box.
  - `ListItem`, `NotificationItem` and `ProductCard` are buttons only when they have
    `onPress`. Without one they were still Tab stops on web, with no role. `ProductCard`
    had no role even with `onPress`.
  - `ListItem` draws its chevron only when pressable, and hides it from screen readers;
    VoiceOver read it as part of the row.
  - `PricingCard` features say "Included" or "Not included"; a screen reader read the mark's
    symbol name, and the strikethrough is visual only.
  - `RadioGroupItem`, an unlabelled `Checkbox` and a `Button` with `variant="link"` are at
    least 24px targets on web, where `hitSlop` does nothing. Their look is unchanged.
  - The date pickers no longer show the next month's days, which were disabled yet still
    Tab stops with no role.
  - `BottomNav` names each tab "label, badge" ("Inbox, 12"). iOS built the name from the
    children, badge first, and the active tab also exposed its icon glyph as an element.

- 51410d8: `ToggleGroup` and `Toggle` now tell a screen reader on web which items are on. They set
  only `accessibilityState`, which React Native Web no longer turns into ARIA, so a browser
  announced a row of plain buttons with no state. A `type="single"` group is now a radio
  group with each item checked or not, and `type="multiple"` items and `Toggle` are toggle
  buttons with `aria-pressed`. On iOS and Android, single-mode items are now announced as
  radio buttons rather than selected buttons. Add
  `flex-wrap` to a group's `className` for chips that wrap; the README shows it.

## 4.5.0

### Minor Changes

- b1f31fb: New `KeyboardAwareScrollView`: the scroll root for a form. On iOS it insets its content
  by whatever the keyboard covers and scrolls the focused field above it, measured natively
  in window coordinates. `FormModalScreen`, `SheetContent` and `PullToRefreshScrollView` now
  do the same by default; pass `automaticallyAdjustKeyboardInsets={false}` to the last two to
  opt out.

  If a form sits in a `ScrollView` inside `KeyboardAwareScreen`, replace both with one
  `KeyboardAwareScrollView`. `KeyboardAvoidingView`, which `KeyboardAwareScreen` wraps,
  cannot see where iOS placed a native sheet, so in a `pageSheet` modal the lower fields
  stayed under the keyboard. Do not nest the two. `KeyboardAwareScreen` remains the root for
  a screen with controls docked to its bottom edge.

## 4.4.2

### Patch Changes

- 7905442: `Checkbox` draws a check mark when checked. It drew a smaller filled square inside the
  box, which read as a radio button, or as unchecked, rather than as a tick. No change at
  call sites. The README also now says that `KeyboardAwareScreen` does not scroll, so a
  form inside it needs a `ScrollView`.

## 4.4.1

### Patch Changes

- 7b6f35b: `ToastContainer` clears the safe area at its edge: below the status bar and Dynamic Island
  at the top, above the home indicator at the bottom. It sat flush with the screen edge, so
  apps padded it by hand, each by a guess, and a fixed margin left the toast under the
  Dynamic Island on newer iPhones. Remove any safe-area padding you added to it.

## 4.4.0

### Minor Changes

- 8f28463: `fabClearance(size?)` returns the bottom padding a scrolling screen needs so a floating
  `FAB` never covers its last row: the FAB's 24pt inset, its height and a 16pt gap. Lists
  behind a FAB had nothing to measure against, and their final amount or button sat under
  it. Add `contentContainerStyle={{ paddingBottom: fabClearance() }}` to those lists.
- 8f28463: `SegmentedControl` takes `wrap="scroll"`: one row, each segment as wide as its label,
  scrolling sideways when they do not fit. Four or five word-length labels do not fit a
  phone, and the alternatives were wrapping onto two rows or squeezing the text, so apps
  wrapped the control in their own `ScrollView` and overrode every segment with
  `flex-none`. Replace that with `wrap="scroll"`.
- 8f28463: `useThemeBridge` returns `toggleTheme`, which switches to the opposite of the theme on
  screen. A sun/moon button wired to `cycleMode` needed two taps on first use: the cycle goes
  light → dark → system, so from `system` its first step was to `light`, the theme already
  showing. Use `toggleTheme` for a two-state button and keep `cycleMode` for a control that
  shows all three modes. The hook is now documented under Theming in the README.

### Patch Changes

- 8f28463: `Input`, `Textarea`, `NumericInput` and `SmartInput` draw the caret and text selection in
  the theme's primary colour on iOS and Android, instead of the platform blue that ignored
  every theme. Android keeps a translucent highlight so selected text stays readable. A
  `selectionColor` or `cursorColor` you pass still wins.
- 8f28463: `Select` and `Popover` close the on-screen keyboard when they open. Both draw in a portal
  rather than a Modal, so iOS and Android left the keyboard up and it covered the lower half
  of the options: a category picker opened while typing a description showed only the first
  few choices. Once the keyboard has gone the trigger is measured again, so the panel stays
  anchored on screens that move with the keyboard. Nothing to change at call sites.

## 4.3.0

### Minor Changes

- 4019cba: The package now ships docs for AI agents in `dist/agent/`: `llms.txt` (rules, composition
  grammar and every component), `llms-components.txt` (each component's API section),
  `llms-full.txt` (the README) and `catalog.json` (the same data, structured, exported as
  `@thewhileloop/whileui/agent/catalog.json`). They are generated from the README at build
  time, so an agent always reads the docs for the installed version. Nothing changes for
  existing call sites.
- a6c9935: `Alert` takes `announce` for alerts that appear in response to an action, such as a failed
  submit. Android and the web already read an appearing alert through its live region; iOS
  has none, so `announce` speaks the alert's title and description once when it appears.
  It is off by default, so alerts that are part of a screen's content are not read aloud on
  every visit.
- 40ae57d: The built-in presets now pass WCAG AA: 4.5:1 for text, 3:1 for the focus ring. The Soft
  preset is also the runtime fallback palette, so this changes what an unthemed component
  shows.

  | Preset · mode   | Token                            | Was                                  | Now       |
  | --------------- | -------------------------------- | ------------------------------------ | --------- |
  | Soft · light    | `ring`                           | `rgba(61, 139, 255, 0.34)`           | `#3d8bff` |
  | Soft · light    | `destructive`                    | `#f66151`                            | `#d03d31` |
  | Soft · light    | `destructiveActive`              | `#e0503f`                            | `#bb261d` |
  | Soft · light    | `success`                        | `#13a86d`                            | `#00864d` |
  | Soft · light    | `info`                           | `#3d8bff`                            | `#2070e1` |
  | Soft · dark     | `ring`                           | `rgba(127, 240, 197, 0.36)`          | `#7ff0c5` |
  | Atelier · light | `primary`, `ring`                | `#b4552d`, `rgba(180, 85, 45, 0.45)` | `#af5028` |
  | Atelier · light | `mutedForeground`, `placeholder` | `#7a6a58`                            | `#716150` |
  | Atelier · dark  | `ring`                           | `rgba(232, 147, 95, 0.45)`           | `#e8935f` |

  The soft tints and borders of the changed colours follow them. A translucent ring was the
  main cause: blended onto the page it measured 1.45–2.67:1, too faint for keyboard users to
  find. To keep an old value, override that token in your theme. A unit test now keeps every
  built-in preset passing.

- 3e99a15: Add `themeFromSeeds` and `checkThemeContrast` (from the root and from
  `@thewhileloop/whileui/tokens`). `themeFromSeeds` builds a full
  light and dark theme from a background, foreground and primary colour, tuning only the
  colours it derives so they meet WCAG AA; the seeds are kept as given, and `overrides`
  replaces any base colour. `checkThemeContrast` reports every text and focus-ring pairing
  of any palette. Nothing changes for existing themes.
- cbc0cee: `Toast` now looks like the rest of the theme. Every variant renders on the `popover`
  surface; `success` and `destructive` show a status dot and tinted border instead of
  filling the whole toast with the status colour. The description uses `muted-foreground` —
  it previously referenced `success-foreground-muted` and `destructive-foreground-muted`,
  which are not theme tokens, so it was never styled.

  `ToastContainer` caps the stack at `max-w-md` and centres it, so a toast on a wide browser
  window is a notice rather than a full-width banner. Phones are unaffected.

  Toasts are now announced to screen readers without taking focus: through a polite live
  region on Android and the web, and with `AccessibilityInfo.announceForAccessibility` on
  iOS, which has no live regions. The dismiss control is a 44 px target on every platform
  with a focus ring, and the entry animation is skipped when the motion policy disables
  animation.

  No call-site change is needed. `toastVariants` is still exported for extending the variant
  styles.

### Patch Changes

- d1a1f74: Every component's props now carry doc comments, so editors show them on hover, and
  `ChatMessageBubbleProps` is exported. The README's API tables are generated from the
  props types, and 27 components that had no API section now have one.
- 0932050: The icons in `EmptyState`, `ErrorState`, `FeatureGate` and `MetricCard` are decorative and
  are now hidden from screen readers. An icon font glyph is text, so it was read inside the
  block's description. No call-site change is needed.
- cbc0cee: Icons inside buttons and navigation no longer leak into the spoken label on iOS. React Native
  builds a pressable's VoiceOver label by joining every child's text, and an icon font glyph is
  text, so a `Button` with a `ButtonIcon` was read as ", Download". `ButtonIcon` and the icon
  slots of `BottomNav`, `TabBar`, `FloatingBottomNav`, `DrawerMenu`, `ListItem` and
  `NotificationItem` are now marked `aria-hidden`. No call-site change is needed.
- cbc0cee: `FloatingBottomNav` now gives every tab an accessible name. Inactive tabs render only their icon, so VoiceOver, TalkBack and browser screen readers announced them as an unnamed "tab". Each tab now carries its `label` as `accessibilityLabel`. No call-site change is needed.
- 0932050: A `FormLabel` now names the `Input`, `Textarea` or `NumericInput` in its `FormField` on the
  web and Android (`aria-labelledby`). A `NumericInput` in a form had no accessible name on
  the web, and an `Input` was only named by its placeholder. A label you set yourself
  (`accessibilityLabel`, `aria-label`, `aria-labelledby` or `accessibilityLabelledBy`)
  still wins. A required field sets `aria-required` on the control, and the asterisk is no
  longer read as part of the label on any platform. iOS has no labelled-by, so VoiceOver
  reads the visible label just before the field. No call-site change is needed.
- 0932050: `SmartImage` now exposes its image to screen readers under its `alt` text on every
  platform. On the web `expo-image` dropped `alt` (its renderer reads only
  `accessibilityLabel`), and on iOS and Android an image is skipped unless it is marked
  accessible. An empty `alt` keeps a decorative image hidden. No call-site change is needed.

## 4.2.3

### Patch Changes

- 7d46dfa: `withWhileUIMetro` matches Windows paths, so the icon-font exemption also applies on
  Windows machines, and throws a message naming `cssEntryFile` when called without options.
  `Sheet` and `DrawerMenu` no longer report a second close when back or Escape arrives during
  their exit animation.

## 4.2.2

### Patch Changes

- b2db3f7: Theme colours, icon colours and visual tokens are now derived once per distinct theme
  snapshot and shared, instead of every component parsing 104 colour strings and 83 token
  values on every render. The hooks return the same object until a CSS variable changes,
  so callers can memoise on them. No API change.

## 4.2.1

### Patch Changes

- aa73036: On iOS and Android a `Select` whose options are taller than the screen now scrolls inside
  the listbox, bounded by the safe-area insets, instead of rendering one column that runs
  under the status bar with nothing to scroll. Web already capped the height.

## 4.2.0

### Minor Changes

- 20fb957: `withWhileUIMetro` from
  `@thewhileloop/whileui/metro` wraps Uniwind's Metro config and keeps `expo-asset`,
  `expo-font` and `@expo/vector-icons` on the real `react-native`, so icon fonts load on
  device without every app copying the resolver exemption. `Alert` is an `alert` live
  region by default. `HeaderAction` accepts `accessibilityLabel` so icon-only actions have
  a name. `SelectContent` keeps its listbox inside the safe area by default. `Text` gains an
  `eyebrow` variant for the muted label above a title. `LoadingState` joins `EmptyState`
  and `ErrorState` as the in-flow placeholder for a section still fetching.

## 4.1.2

### Patch Changes

- 7c82096: Host every Modal-based overlay through one internal host so nested overlays layer and
  dismiss correctly. A Select, Popover, Tooltip or HoverCard opened inside a Dialog,
  AlertDialog, Sheet, ConfirmActionSheet, DrawerMenu, menu or picker now renders above that
  overlay on iOS, Android and web instead of beneath it; `portalHost` is only needed for a
  host you place yourself. Android back and web Escape close the innermost open layer first,
  and one Escape press no longer closes both a popover and the dialog around it. `DrawerMenu`
  is hosted in a modal on every platform, so it closes on Escape and keeps keyboard focus
  inside on web. `Sheet` fades its backdrop in place while the panel slides, instead of
  sliding the dim layer up with it, and stays mounted through its exit animation. Menu
  items, `MenubarTrigger`, `Toggle` and `Header` actions press with the subtle
  `state-pressed` token instead of the theme's accent colour. The shadow recipe emits an
  outset `boxShadow` instead of `elevation` and the legacy `shadow*` props, so a shadow
  no longer shows through a translucent surface on Android; Android below 9 keeps
  `elevation`. `DialogTitle` is now a heading. No public prop changed.

## 4.1.1

### Patch Changes

- ab026bb: Keep web Select popovers within the viewport by matching the trigger width, respecting the collision-available size, and wrapping long option labels inside the panel.
- ab026bb: Make asynchronous UI phases explicit: theme persistence now reads a replacement adapter before writing and preserves user choices made during hydration, AvatarImage and SmartImage restore loading fallbacks when a source starts loading, and existing toast timers no longer restart when the stack changes.

## 4.1.0

### Minor Changes

- 0a1061d: Add a clean composition foundation: semantic token-backed `Text`, the shared `Surface`
  primitive, inherited compound form state, and `ChatConversation` for responsive streaming
  content. `Card` now uses `Surface` internally. Optional `code` and `markdown` subpaths keep
  rich assistant content out of the root bundle; applications using Markdown install the
  optional `markdown-it` peer and continue to own links, clipboard actions, tools, sources,
  and message state.

### Patch Changes

- 0a1061d: Keep filled text-entry controls on their themed background, foreground, and caret colours
  when a web browser autofills them.
- 0a1061d: Use subtle interaction-state tokens for focused and pressed Select options, keeping
  strong accent colours from overwhelming an open menu while retaining a primary selected
  indicator. Long selected values now truncate on one line without wrapping into or
  displacing the trigger chevron.

## 4.0.0

### Major Changes

- e9a77b2: Press, disabled, and motion timing are no longer CSS variables.

  `useInteractionTokens` now always returns `INTERACTION_TOKENS`. A generated theme never
  emitted these names, and reading them made Uniwind warn at startup before falling back
  to the same numbers.

  Delete these from any theme that set them. Nothing reads them anymore:

  - `--ui-press-opacity`, `--ui-press-opacity-strong`
  - `--ui-disabled-opacity`, `--ui-disabled-opacity-soft`, `--ui-disabled-opacity-subtle`
  - `--ui-inactive-opacity`
  - `--ui-motion-fast`, `--ui-motion-normal`, `--ui-motion-slow`
  - `--ui-motion-spring-damping`, `--ui-motion-spring-stiffness`, `--ui-motion-spring-mass`
  - `--ui-drawer-open-duration`, `--ui-drawer-close-duration`

  `MotionProvider` still selects system, reduced, full, or disabled motion. It no longer
  applies `--ui-motion-*` overrides. To change a duration or a press opacity, edit
  `INTERACTION_TOKENS`; a preset cannot.

### Minor Changes

- 9d9e186: Add `FAB` and `FABGroup`, a floating action button.

  A primary action raised above the content is a shape most product screens need, and an
  app that derives the size, the shadow and the accessible name itself drifts from the rest.

  ```tsx
  <FAB label="New group" onPress={create}>
    <Feather name="plus" size={24} color={icons.primaryForeground} />
  </FAB>
  ```

  `label` is required, because a FAB is an icon with no text and would otherwise announce
  as an unlabelled button. Sizes are 48 / 56 / 64, all of which clear the iOS 44pt and
  Android 48dp minimums on their own, so a FAB never needs `hitSlop`. `placement` defaults
  to floating bottom-right and can be set to `inline` for callers that position it
  themselves.

  It owns no icon dependency: the glyph is children, coloured from `useIconColors()`,
  because icon libraries need a concrete colour rather than a class.

- e9a77b2: Add `createThemePreset`, which builds a theme preset from the 25 base colours and
  derives the other 27.

  `ThemePreset.visual` has always been `Partial`, but `light` and `dark` are the full
  52-key `ThemeColors`. Writing the literal therefore asks an author for every active
  variant, soft variant, overlay, surface, interaction state and shadow — the values
  `deriveThemeColors` already computes from the palette — and nothing in the type points
  at that helper. The predictable outcome is a hand-written derivation that drifts from
  the library's own; the bundled Atelier preset is 110 lines for this reason.

  ```ts
  const preset = createThemePreset({
    name: 'acme',
    description: 'Acme brand palette.',
    light: lightBaseColors, // 25 keys
    dark: darkBaseColors,
    visual: { radiusLg: 12 }, // optional
  });
  ```

  Nothing is removed: `ThemePreset` keeps its shape, and existing literals still compile.
  Override a derived value by assigning to the returned preset.

- b275324: Add `TimePickerModal` and `TimePickerTrigger`, the time half of `DatePickerModal`.

  A form with a date field usually has a time field beside it, which until now was a typed
  `HH:MM` box. The picker is two wheels (three with AM/PM) in the same bottom sheet as the date picker, so both
  fields open the same way.

  ```tsx
  <TimePickerModal
    value={time}
    onValueChange={setTime}
    open={open}
    onOpenChange={setOpen}
    trigger={<TimePickerTrigger value={time} placeholder="Pick a time" />}
  />
  ```

  `value` is always `HH:MM` in 24-hour form; `hourCycle` chooses the wheels (12-hour with
  AM/PM, or 24-hour) and defaults to the device locale's clock. `minuteStep` coarsens the
  minute wheel. Each wheel is one `adjustable` element for VoiceOver, TalkBack and the
  keyboard, so sixty minute rows never become sixty tab stops.

### Patch Changes

- 9667ee7: Correct the Uniwind setup instructions in the README, which did not work as written.

  - `withUniwindConfig` was shown curried — `withUniwindConfig(options)(config)`. Its real
    signature is `withUniwindConfig(config, options)`, so the documented form throws while
    wiring up Metro. If you copied it, pass the config first.
  - The `global.css` example omitted `@source './node_modules/@thewhileloop/whileui/dist';`.
    Tailwind does not scan `node_modules`, so without that line this package's class names
    are never detected and every component renders unstyled, with no error to explain it.
    Add it to any app that installs WhileUI from npm.

  No runtime code changed.

## 3.0.0

### Major Changes

- 86bd26c: Move the supported runtime to Expo 58, React Native 0.88 and React 19.3. Consumers must
  upgrade those packages together with the matching Gesture Handler, Reanimated,
  Worklets, safe-area and screens versions before installing this release. Ref types now
  use React Native's public strict-API instance types so generated declarations remain
  portable on the Expo 58 stack. `ThemeBridge` no longer accepts the redundant
  `onModeChange` prop; use the controlled `mode` prop or `useThemeBridge` when the caller
  needs to observe and change theme state.

  Date-picker draft state now resets at the session boundary without an effect-delayed
  frame, drawer sections are virtualized, and complex input/render paths are split into
  focused hooks and components without changing their public behavior.

## 2.0.0

### Major Changes

- 22e57f7: Make scrolling inside `Sheet`, `DrawerMenu` and `PullToRefreshScrollView` predictable.
  - **A drag across a `Sheet` or `DrawerMenu` backdrop no longer closes it.** The backdrop
    is a full-screen `Pressable`, and a press stays alive while the finger stays inside it,
    so any swipe that started and ended on the backdrop counted as a tap. A user trying to
    scroll a half-height sheet would dismiss it instead. Only a tap closes it now.
  - `SheetContent` accepts `ScrollView` props, enables nested scrolling, keeps taps on
    inputs with the keyboard open, and merges your `contentContainerStyle` after its own
    padding.
  - `DrawerMenu` scrolls its sections instead of clipping a long menu, slides in from the
    right under RTL, and follows the motion policy for its timing.
  - `PullToRefreshScrollView` bounces on short content so it can still be pulled, no
    longer accepts a competing `refreshControl`, and offers a **Refresh** accessibility
    action so screen reader users can refresh without dragging.

  Nothing to change at call sites unless you passed `refreshControl`. Remove it; the
  component owns that control.

- 01729de: Remove two pieces of public API that did nothing.
  - `ButtonIcon` no longer accepts `position`. React Native has no `order`, so placement
    always came from where the icon sat among the button's children — the prop was
    destructured and discarded. Remove it from call sites; nothing about the rendering
    changes.
  - `useResolvedThemeColors` is gone. It was an alias of `useThemeColors`, marked
    `@deprecated`, and had no callers. Use `useThemeColors` or `useThemeTokens`.

### Minor Changes

- 1a91537: Add `MotionProvider` and `useMotionPolicy`: one policy for system reduced motion, explicit
  `reduced` and `full` overrides, and a deterministic `disabled` mode for tests.

  The provider is optional. Without it, `useMotionPolicy` returns the default policy — the
  token defaults, with Reanimated following the system setting — so existing apps keep
  working. Wrap the root in `<MotionProvider>` to have `--ui-motion-*` overrides and the
  non-Reanimated reduced-motion paths (web transitions, drawer timing) honoured too.

- 01729de: Give every interactive component a visible focus indicator on web.

  Several components removed the browser's focus outline with `outline-none` and replaced
  it with nothing — `Input`, `Textarea`, `NumericInput` and `SmartInput` among them — so a
  keyboard user tabbing to them saw no focus at all. That is a WCAG 2.4.7 (Focus Visible,
  AA) failure, and an automated accessibility scan cannot detect it.
  - New `focusRing` and `focusRingInset` exports, applied across `Button`, `Input`,
    `Textarea`, `NumericInput`, `SmartInput`, `Select`, `Checkbox`, `Switch`, `RadioGroup`,
    `SegmentedControl`, `Toggle`, `ToggleGroup` and `Tabs`. Use them on your own controls
    instead of a bare `outline-none`.
  - Driven by `--color-ring` and scoped to `:focus-visible`, so the ring follows your theme
    and does not appear after a mouse click.
  - `focusRingInset` drops the offset for controls sitting flush inside a track, where an
    offset ring would be clipped.

  Tabbing the whole showcase is now asserted in the browser suite.

- 1a91537: Add shared, motion-aware press feedback to `Pressable` and migrate `Button` and
  `PlanToggle` to it.
  - `Pressable` takes `feedback` (`none` | `default` | `strong`, default `none`) for the
    pressed opacity and `disabledFeedback` (default `default`) for the resting opacity while
    disabled or loading. A disabled `Pressable` is now dimmed by default; pass
    `disabledFeedback="none"` to keep it at full opacity.
  - `loading` on `Pressable` and `Button` is one busy, disabled state: it blocks input,
    exposes `busy` and `disabled` to assistive technology, and on `Button` shows a spinner
    without changing the control's size or accessible name.
  - Feedback changes opacity only, never layout. Native reads React Native's press state
    directly; web adds a CSS opacity transition that follows the motion policy.

- 01729de: Make the catalog reachable by screen reader and keyboard.

  `Pressable` carries no `accessibilityRole` of its own, and React Native Web renders a
  role-less `Pressable` as a `div` with `tabindex` — focusable, announced as nothing, and
  **not activatable by Enter or Space**. That described most interactive elements here.
  - Roles added across 29 components and blocks: `button` on every trigger and close,
    `menuitem` on menu items (with `menu` on their panels, which ARIA requires),
    `tab`/`tablist` on `Tabs`, `BottomNav`, `TabBar` and `FloatingBottomNav`, `radio` on
    `RadioGroup` items. `ListItem` and `NotificationItem` take a `button` role only when
    given a press handler — a static row is not a control.
  - `Checkbox`, `Switch` and `SegmentedControl` now set `aria-checked`. React Native Web
    no longer derives it from `accessibilityState`, so assistive technology could not tell
    a checked control from an unchecked one. `SegmentedControl` was also sending
    `selected`, which ARIA does not allow on `role="radio"`.
  - Overlays no longer swallow their own contents. Backdrops and panels built from
    `Pressable` were accessibility elements, and on iOS an accessibility element hides its
    descendants — VoiceOver reached an open dialog as a single "dismiss" target and could
    not get to the buttons inside it. Fixed in `AlertDialog`, `Dialog`, `Sheet`,
    `DropdownMenu`, `ContextMenu`, `Menubar`, `ConfirmActionSheet`, `DrawerMenu` and both
    date-picker modals.
  - `AlertDialog` announces as an `alert`, names itself from its title, keeps VoiceOver
    inside the panel, and marks its title as a heading. Menu section labels are headings
    too.
  - `Progress` and `Spinner` carry a default `accessibilityLabel`; a `progressbar` with no
    name fails WCAG 4.1.2. Override it with what is actually loading.

- c8c9409: Add `Container`, a centred content column with a maximum width.

  Phone-first layouts stretch to whatever the viewport is. That is correct at 390px and
  wrong at 1600px: line lengths become unreadable and related controls drift apart. Web is
  a production target here, so every screen owed a fix and nothing in the package owned
  content width — `AppShell` had no width handling at all.

  ```tsx
  <Container size="lg">{children}</Container>
  ```

  `sm` for forms and auth, `md` (default) for most screens, `lg` for dashboards, `xl` for
  wide tables, `full` to opt out. `fill` adds `flex-1` for a container used as a screen
  root.

  There is no platform branch and none is needed: every size is wider than any phone, so
  on iOS and Android the cap never engages and it renders as a plain full-width `View`.
  The same component is a no-op on native and the whole fix on desktop.

  For a scroll view, put the column on the content container instead, so the scrollbar
  stays at the window edge:

  ```tsx
  <ScrollView contentContainerClassName="w-full max-w-5xl self-center" />
  ```

### Patch Changes

- 01729de: Fix four defects found by type-aware linting.
  - `SelectTrigger` and `SelectItem` dropped a caller's `style` function. Their props
    accept `style` as a `(state) => ...` callback, but the implementation put it into a
    style array, where React Native ignores a function. Resolved inside a state callback
    now.
  - `useThemeBridge` could leave an app on its loading gate forever: a rejected
    `loadThemeMode` never set `hydrated`. It now falls back to the initial mode.
  - `SmartInput` mirrored a controlled `value` into state through an effect, so the
    rotating placeholder animated for one extra frame over text the user had already
    typed. It is derived now.
  - `AlertDialog` read `nativeCopyRef.current` in effect cleanups that may have run after
    the ref moved on.

  `PullToRefreshScrollView` also declares `onRefresh: () => void | Promise<void>`. Every
  real handler is async, and the narrower type silently accepted one and discarded its
  rejection. Nothing awaits it — drive the spinner with `refreshing` and catch your own
  errors.

- 1a91537: Require `expo-image`, which is statically used by root-exported media and commerce components. This prevents consumers from installing a configuration that passes package checks but crashes when the native module is unavailable.
- 01729de: Nothing changed in the library here, but the showcase theme carried a defect worth
  knowing about if you copied its tokens: `--color-popover` had an alpha channel, so every
  overlay drawn on it — `Select`, `Popover`, `DropdownMenu`, `ContextMenu`, `Menubar`,
  `HoverCard` — let page content read straight through it.

  A popover floats over arbitrary content, unlike a card, which sits over the page's own
  backdrop. It has to be opaque. Translucent surfaces belong to
  `--color-surface-translucent` and the `frosted` props, which draw a blur behind
  themselves to stay readable.

- 01729de: Halve the published package. `src/` is not shipped, so every source map pointed at files
  no consumer has — 302 of the 604 files in the tarball. Maps are no longer emitted:
  604 → 304 files, 203 kB → 122 kB.
- 01729de: Fix `SelectValue` rendering unstyled text on web.

  Neither `className` nor `style` reached the rendered element. The web build of
  `@rn-primitives/select` wraps a Radix span in a `Slot.Text`, which drops React Native
  props — so the value and placeholder fell back to the user-agent default black. On a dark
  theme that measured 1.2:1 against the surface, which is unreadable.

  `SelectValue` now sets the colour on a wrapper and lets it inherit, which reaches the
  text on both platforms. Measured at 6.5:1 after the fix.

- 1a91537: Declare React Native Gesture Handler as a peer so future gesture-driven components use
  the supported native interaction foundation without changing the package contract later.
- b138394: Build the published types with TypeScript 6.

  Expo SDK 57 pins `typescript@~6.0.3`, and the rule in `AGENTS.md` is that the SDK's pin
  wins for anything it bundles. The library was still emitting `dist/*.d.ts` from 5.9,
  which meant the types a consumer installed were produced by a different compiler than
  the one their app typechecks with.

  Nothing in the public API changed. If you are on the supported stack you need to do
  nothing; `expo install --fix` already moves you to TS 6.

  Two things to know if you hit the migration yourself:
  - TypeScript 6 no longer includes `@types/*` packages automatically. Name them in
    `compilerOptions.types` (`["jest", "node"]`) or every test global becomes
    `Cannot find name`.
  - A workspace-level `typescript` pin overrides the root one, and a stale copy under
    `node_modules` survives an install that reports no changes. Confirm with
    `bunx tsc --version` inside the workspace, not at the root.
