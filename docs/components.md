# WhileUI components

Every component and block the package exports, and the templates you copy instead of
import, grouped as an app would reach for them.

## Components

Each component's props, examples and platform notes are in the
[reference](reference.md). A name marked **Experimental** may still change in a minor
release; everything else follows semver. [stability.md](stability.md) gives each family's
maturity and the evidence behind it.

### Primitives

| Component     | Notes                            |
| ------------- | -------------------------------- |
| **Text**      | Themed text with variant support |
| **View**      | Themed view wrapper              |
| **Pressable** | Themed pressable wrapper         |
| **Stack**     | Vertical flex layout with gap    |
| **Row**       | Horizontal flex layout with gap  |

### Root providers

| Provider            | Notes                                                                    |
| ------------------- | ------------------------------------------------------------------------ |
| **WhileUIProvider** | The app root: fonts, motion, toasts and the portal host, in one          |
| **MotionProvider**  | System reduced motion, explicit preview modes, and deterministic testing |

### Form controls

| Component            | Variants                                              | Notes                                                                                                                                       |
| -------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| **Button**           | default, destructive, outline, secondary, ghost, link | 4 sizes, ButtonText & ButtonIcon sub-components                                                                                             |
| **Input**            | default, error                                        | TextInput wrapper with themed styling                                                                                                       |
| **NumericInput**     | default, error                                        | Numeric input with prefix/suffix slots, optional steppers, and compact size                                                                 |
| **OTPInput**         | default, error; default, compact                      | Verification code input with auto-focus, paste, secure mask, loading skeleton, error shake                                                  |
| **FormField**        | default, compact                                      | Compound API: FormField, FormLabel, FormControl, FormHint, FormMessage                                                                      |
| **LabeledField**     | default, compact                                      | Field wrapper with label/helper/error plus left/right slots                                                                                 |
| **Textarea**         | —                                                     | Multi-line text input                                                                                                                       |
| **Checkbox**         | —                                                     | Controlled/uncontrolled; `label` and `description` make one labelled row, `leading` puts an avatar or icon before the label                 |
| **Switch**           | —                                                     | Controlled/uncontrolled; `label` and `description` make one labelled row, `leading` puts an avatar or icon before the label                 |
| **Slider**           | —                                                     | Experimental. One value along a track: drag, tap, keys, screen readers and agents; `formatValue` for what is spoken                         |
| **RangeSlider**      | —                                                     | Experimental. Two values, the low end and the high, kept in order; each thumb named                                                         |
| **Autocomplete**     | —                                                     | Experimental. A text field whose suggestions narrow as you type; arrow keys, Enter and Escape on the web; the count spoken                  |
| **TokenInput**       | —                                                     | Experimental. Text that becomes tokens: tags, recipients; Return or a comma adds, Backspace removes, suggestions optional                   |
| **AmountInput**      | display, field                                        | Experimental. Money with the currency's decimals and keyboard, a comma as the decimal point; the screen's figure, or one field among others |
| **SwipeRow**         | —                                                     | Experimental. A list row with actions behind it; screen readers get an actions menu, keyboards the buttons, agents each action by id        |
| **ReorderableList**  | —                                                     | Experimental. Rows put in order by a grip; Move up and Move down for screen readers, arrow keys on the web, `move` for agents               |
| **Carousel**         | —                                                     | Experimental. Slides a page wide that snap, with dots that are tabs; never advances on its own                                              |
| **ScrollFade**       | —                                                     | Experimental. A row that scrolls sideways and fades at an end with more beyond it, so a chip cut by the edge reads as "more"                |
| **Rating**           | sm, default                                           | Experimental. Stars to give, one adjustable control; or a read-only average, an image named by its value                                    |
| **RadioGroup**       | —                                                     | RadioGroup + RadioGroupItem                                                                                                                 |
| **Select**           | —                                                     | Uses `SelectOption` type `{value, label}`. Includes SelectGroup, SelectLabel, SelectSeparator                                               |
| **FieldTrigger**     | —                                                     | Experimental. A field that opens a sheet, picker or panel: the fields' look, a value and description, a chevron that turns when open        |
| **SelectField**      | —                                                     | Labelled select from an `options` array; empty-string values allowed                                                                        |
| **SearchField**      | —                                                     | Search input with a magnifier and clear button; pairs with `useDebouncedSearch`                                                             |
| **Label**            | —                                                     | Form field label                                                                                                                            |
| **SegmentedControl** | default, pill; single select                          | SegmentedControl, SegmentedControlItem, SegmentedControlItemText with wrapping layout support                                               |
| **Toggle**           | default, outline                                      | ToggleText sub-component                                                                                                                    |
| **ToggleGroup**      | single, multiple                                      | Group of toggle items                                                                                                                       |

### Behaviors

| Behavior               | Notes                                                                                                                              |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| **useMultiSelection**  | Experimental checkbox selection and press props for custom UI                                                                      |
| **useSingleSelection** | Experimental radio or tab selection, roving focus and press props for custom UI                                                    |
| **useToggle**          | Experimental checkbox, switch or toggle-button state and press props for custom UI                                                 |
| **useDisclosure**      | Experimental show/hide state and trigger props for custom UI                                                                       |
| **useSlider**          | Experimental slider or range behavior: drag and tap gestures, keys, adjustable role, positions on the UI thread                    |
| **useCombobox**        | Experimental autocomplete behavior: filtering, combobox and listbox roles, keys, a spoken count, closing on blur                   |
| **useSwipeActions**    | Experimental swipe-to-reveal behavior: the gesture, snapping, an actions menu, focus that opens a side                             |
| **useReorder**         | Experimental drag-to-reorder behavior, with `useReorderRow` for each row: drag on the UI thread, move actions, keys, announcements |
| **useCarousel**        | Experimental paging behavior: a snapping scroll view, the slide in view, slides announced by place, `go`                           |
| **useRating**          | Experimental star rating behavior: adjustable role, keys, taps on stars, fractional fills read-only                                |
| **useHoldToRepeat**    | Experimental press that steps once and keeps stepping while held, faster after a second: a stepper's plus and minus                |
| **useStepper**         | Experimental tactile numeric stepper: clamping, float-safe stepping, hold-to-repeat, adjustable VoiceOver/keyboard and agent `set` |
| **useSteps**           | Experimental multi-step wizard and progress tracker: index, progress, `next`/`back`/`go`, `aria-current="step"` and agent control  |
| **useAmountInput**     | Experimental money entry: decimals and keyboard by currency, exact minor units, an agent's `set` held to the same rules            |
| **useFocusChain**      | Experimental Return-moves-to-next for a form: Next on each field, the submit key on the last, a multiline field skipped            |
| **AgentHidden**        | Experimental: keeps the controls inside it out of the agent bridge's reach                                                         |
| **AgentSection**       | Experimental: names a part of the screen, so a step tells two controls of one label apart: `Sign in > Email`                       |
| **AgentText**          | Experimental: tells agents the words of something that draws its own text, such as a chart from another library                    |
| **useAgentControl**    | Experimental: makes a new behavior's control readable and operable by agents                                                       |
| **installAgentBridge** | Experimental, from `@thewhileloop/whileui/agent`: agents read and operate every control, behind an optional guard                  |
| **agentTools**         | Experimental, from `@thewhileloop/whileui/agent`: the bridge's calls as model tools, for an app's own assistant                    |

### Display

| Component       | Variants                                                | Notes                                                                            |
| --------------- | ------------------------------------------------------- | -------------------------------------------------------------------------------- |
| **Card**        | padding (none, sm, default, lg), unstyled               | Compound: Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter  |
| **Surface**     | level (base, raised, overlay)                           | Shared radius, padding, border, shadow, and optional frosted treatment           |
| **Badge**       | default, secondary, destructive, outline, success       | BadgeText sub-component                                                          |
| **FAB**         | default, secondary, destructive, surface; sm/default/lg | Floating action button. `label` required; pass your own icon as children         |
| **Alert**       | default, destructive, success, warning, info            | A status message, transparent by default; `className` adds a surface or border   |
| **Avatar**      | sm, default, lg                                         | AvatarImage + AvatarFallback                                                     |
| **DataRow**     | default, compact                                        | DataRow, DataRowLeft/Center/Right, DataRowLabel/Description/Value; `onPress`     |
| **Fact**        | —                                                       | Experimental. A stored value at rest, its label above it, read as one element    |
| **IconTile**    | —                                                       | Experimental. A picture or icon on a tinted tile, its corner capped by the theme |
| **Pagination**  | —                                                       | "83 total · Previous · Page 2 of 4 · Next" under a paged list                    |
| **Separator**   | horizontal, vertical                                    | Themed divider                                                                   |
| **Progress**    | sm, default, lg                                         | Value-based progress bar with accessibility                                      |
| **Spinner**     | sm, default, lg                                         | ActivityIndicator wrapper                                                        |
| **Skeleton**    | pulse, shimmer                                          | Loading placeholder (pulse = opacity fade, shimmer = sweep)                      |
| **AspectRatio** | —                                                       | Maintain aspect ratio container                                                  |

### Layout

| Component       | Notes                                               |
| --------------- | --------------------------------------------------- |
| **Tabs**        | TabsList, TabsTrigger, TabsTriggerText, TabsContent |
| **Accordion**   | AccordionItem, AccordionTrigger, Content            |
| **Collapsible** | CollapsibleTrigger, CollapsibleContent              |
| **Container**   | Centred content column with a max width             |

### Overlays and menus

| Component        | Notes                                                |
| ---------------- | ---------------------------------------------------- |
| **Dialog**       | Modal dialog with Header, Footer, Title, Description |
| **AlertDialog**  | Confirmation dialog with Action/Cancel buttons       |
| **Popover**      | Position-aware popover (requires PortalHost)         |
| **Tooltip**      | Position-aware tooltip (requires PortalHost)         |
| **DropdownMenu** | DropdownMenuTrigger, Content, Item, Label, Separator |
| **ContextMenu**  | Long-press context menu                              |
| **HoverCard**    | Position-aware hover card (requires PortalHost)      |
| **Menubar**      | Horizontal menu bar                                  |

### Feedback

| Component | Notes                                                                  |
| --------- | ---------------------------------------------------------------------- |
| **Toast** | `useToast()`; `WhileUIProvider` renders the provider and the container |

## Blocks

### Auth (copy from the templates)

Copy from [`templates/auth/`](../templates/auth):

| Block                  | File                       | Description                           |
| ---------------------- | -------------------------- | ------------------------------------- |
| **SignInForm**         | `sign-in-form.tsx`         | Email/password sign in with callbacks |
| **SignUpForm**         | `sign-up-form.tsx`         | Registration form with callbacks      |
| **ForgotPasswordForm** | `forgot-password-form.tsx` | Password reset request                |
| **ResetPasswordForm**  | `reset-password-form.tsx`  | Set new password                      |
| **VerifyEmailForm**    | `verify-email-form.tsx`    | Email verification code input         |
| **SocialConnections**  | `social-connections.tsx`   | OAuth provider buttons                |
| **UserMenu**           | `user-menu.tsx`            | Profile dropdown for auth flows       |

### Navigation

| Block                 | Description                                                         |
| --------------------- | ------------------------------------------------------------------- |
| **AppShell**          | Layout shell with header/footer/bottomNav slots                     |
| **Header**            | Top app bar with back/actions                                       |
| **PageHeader**        | A screen's heading: kicker, title, mark, actions                    |
| **BottomNav**         | Tab-style bottom navigation bar                                     |
| **FloatingBottomNav** | Elevated bottom nav with safe area support                          |
| **SideNav**           | Experimental. The same places down the left edge, for a wide window |
| **useNavLayout**      | `bar` or `rail`: which navigation the window has room for (1024px)  |
| **TabBar**            | Top tab bar with indicator                                          |
| **DrawerMenu**        | Drawer with sections and items                                      |

### Layout

| Block                       | Description                                                            |
| --------------------------- | ---------------------------------------------------------------------- |
| **ActionBar**               | Sticky bottom action row with safe-area padding                        |
| **ConfirmActionSheet**      | Confirms a void, a removal or an undo; waits on an async confirm       |
| **Sheet**                   | Bottom sheet modal with header/content/footer slots                    |
| **FormModalScreen**         | Modal scaffold for forms; `dirty` asks before Cancel discards input    |
| **ContentSkeleton**         | Page/content placeholder with variants (list, card, generic)           |
| **PageSkeleton**            | Variant-based page layouts (dashboard, list, settings, card, generic)  |
| **ScreenSkeleton**          | Header slot/placeholder + PageSkeleton content in one block            |
| **ErrorBoundary**           | React ErrorBoundary that renders ErrorState by default                 |
| **EmptyState**              | Empty content placeholder                                              |
| **ErrorState**              | Error display with retry                                               |
| **LoadingState**            | In-flow loading placeholder for a section still fetching               |
| **LoadingScreen**           | LoadingState filling the screen, for a screen with no data yet         |
| **HeroScrollView**          | A screen led by a full-bleed picture; content rises over it on a sheet |
| **PullToRefreshScrollView** | Themed ScrollView with RefreshControl (useThemeColors for colors)      |
| **KeyboardAwareScreen**     | One screen-level keyboard policy for bottom-docked controls            |
| **KeyboardAwareScrollView** | Form scroll root that keeps the focused field above the keyboard       |
| **DockedInput**             | Safe-area-aware bottom dock that reports its complete height           |
| **SmartInput**              | Compose input with slots, variants, and optional rotating examples     |
| **SplashScreen**            | Branded splash (fade/scale/slide variants)                             |
| **MinimalSplash**           | Minimal monochrome splash                                              |
| **BrandedSplash**           | Splash with brand imagery                                              |

### Chat

| Block                 | Description                                                     |
| --------------------- | --------------------------------------------------------------- |
| **Chat**              | Opinionated messages, suggestions, and SmartInput composition   |
| **ChatConversation**  | Constrained conversation viewport that follows streaming output |
| **ChatMessageBubble** | Message bubble (user/assistant, big/small text)                 |
| **ChatSuggestions**   | One row of suggestion chips that scrolls and fades              |

### Profile and settings (copy from the templates)

Copy from [`templates/profile/`](../templates/profile):

| Block               | File                   | Description                         |
| ------------------- | ---------------------- | ----------------------------------- |
| **ProfileHeader**   | `profile-header.tsx`   | Profile header with stats           |
| **AccountCard**     | `account-card.tsx`     | Account summary card                |
| **SettingsSection** | `settings-section.tsx` | Section header with optional action |
| **SettingsItem**    | `settings-item.tsx`    | Row for toggles/links/settings      |

### Lists

| Block                | Description                         |
| -------------------- | ----------------------------------- |
| **ListItem**         | Title/subtitle row                  |
| **NotificationItem** | Notification row with metadata      |
| **TimelineFeed**     | Vertical feed with connecting lines |
| **SectionedList**    | Rows under a heading per section    |

### Commerce

| Block                | Description                                   |
| -------------------- | --------------------------------------------- |
| **ProductCard**      | Product card with badge/media                 |
| **PricingCard**      | Pricing tiers with feature list               |
| **CheckoutSummary**  | Cart summary with line items                  |
| **MetricCard**       | Stats/progress card for dashboards            |
| **SubscriptionCard** | Current plan card with manage/upgrade actions |
| **FeatureGate**      | Locked feature state with upgrade CTA         |
| **UsageBar**         | Quota meter with warning/exceeded states      |
| **PlanToggle**       | Monthly vs annual plan switcher               |
| **UpgradeBanner**    | Inline upgrade banner with action/dismiss     |

### Expo Router

From `@thewhileloop/whileui/expo-router`, for apps routed with expo-router.

| Export                  | Description                                                                        |
| ----------------------- | ---------------------------------------------------------------------------------- |
| **tabsFromRouter**      | The `Tabs` navigator's tabs for a WhileUI nav drawn as its `tabBar`, by route name |
| **focusedScreenLayout** | A navigator's `screenLayout` that hides screens out of view from agents            |
| **useTabBarPosition**   | `left` beside a `SideNav`, `bottom` otherwise: the navigator's `tabBarPosition`    |
| **FormModalRoute**      | `FormModalScreen` as a route, asking before any way of leaving discards input      |

### Charts

From `@thewhileloop/whileui/charts`, drawn with `react-native-svg` (an optional peer).
Each is one image to a screen reader, named by a summary of its data; see
[the reference](reference.md#charts).

| Block            | Description                                                     |
| ---------------- | --------------------------------------------------------------- |
| **LineChart**    | A series over time with a soft area and the latest value marked |
| **BarChart**     | Amounts above and below a zero baseline, one bar highlighted    |
| **DonutChart**   | Parts of a whole, with the total in the middle                  |
| **Sparkline**    | A trend in a line of text or a card corner                      |
| **ProgressRing** | A share as a ring, reported as a progress bar                   |

### Media

| Block          | Description                                                        |
| -------------- | ------------------------------------------------------------------ |
| **SmartImage** | Image with explicit loading, loaded, fallback, and error lifecycle |

### Markdown and code

From the optional subpaths `@thewhileloop/whileui/markdown` (needs `markdown-it`) and
`@thewhileloop/whileui/code`; see
[the reference](reference.md#optional-markdown-and-code).

| Block         | Description                                                                       |
| ------------- | --------------------------------------------------------------------------------- |
| **Markdown**  | Renders a model's or a user's Markdown; links and copying stay with the app       |
| **CodeBlock** | A code sample in the theme's monospace, with a language label and an actions slot |

### Date picker

The three date pickers come from `@thewhileloop/whileui/datepicker`, drawn with
`react-native-calendars` (an optional peer). `TimePickerModal` is in the root entry.

| Block                    | Description                                       |
| ------------------------ | ------------------------------------------------- |
| **DatePickerModal**      | Bottom sheet modal with calendar, compact trigger |
| **DatePickerInline**     | Inline calendar for forms or dashboards           |
| **DateRangePickerModal** | Range selection modal with period marking         |
| **TimePickerModal**      | Hour and minute wheels in the same bottom sheet   |
