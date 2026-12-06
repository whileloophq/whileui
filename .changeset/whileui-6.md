---
'@thewhileloop/whileui': major
---

WhileUI 6 moves renderer-free code to `@thewhileloop/whileui/core`, moves date pickers and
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
