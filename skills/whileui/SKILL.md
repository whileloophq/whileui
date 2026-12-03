---
name: whileui
description: Build React Native screens with WhileUI (@thewhileloop/whileui) for iOS, Android and web — setup, picking components, theming, and checking the result. Use when a project depends on @thewhileloop/whileui or the user asks for WhileUI UI.
---

# WhileUI

WhileUI is a React Native component library styled with Uniwind (Tailwind v4) and themed
through a typed token contract. One component tree serves iOS, Android and React Native
Web.

## Read the docs for the installed version

Never rely on memory for props; the installed package ships its own docs:

- `node_modules/@thewhileloop/whileui/dist/agent/llms.txt` — rules, the composition
  grammar and every component, one page. Read this first.
- `dist/agent/llms-components.txt` — each component's API section.
- With the MCP server (`claude mcp add whileui -- npx -y @thewhileloop/whileui-mcp`):
  `list_components`, `get_component_docs`, `get_theme_tokens`, `get_guide`.

## Setup traps

These fail silently — no build error, just an unstyled or broken app:

- `metro.config.js` must wrap the config with `withWhileUIMetro` from
  `@thewhileloop/whileui/metro`, as the outermost wrapper. Without it, icon fonts never
  load on iOS and Android.
- `global.css` sits at the app root, is imported in `App.tsx`, and — when installed from
  npm — contains `@import '@thewhileloop/whileui/whileui.css';` after Tailwind and Uniwind.
  Without that line every component renders unstyled. `npx @thewhileloop/whileui init`
  sets an Expo app up; `npx @thewhileloop/whileui doctor` checks one.
- Wrap the root in `WhileUIProvider` once: it renders `PortalHost`, the motion policy and
  toasts. Providers the app's portalled overlays read go outside it.
- A custom theme defines every colour token in both light and dark, or components fall
  back to unstyled values.

## Composing screens

With no design to match, follow the composition grammar in `llms.txt`. In short: one
page canvas with flat sections; a `Surface` only where grouping means something;
hierarchy through `Text` variants, not ad-hoc font sizes; one primary action per region;
long content inside `Container`.

Parts that are easy to get wrong by hand; use these instead:

- A list in a card is `<Card flush>` holding `DataRow`s directly, divided by
  `border-t border-border`, with each row's chevron inside its `DataRow`. No `Stack` gap
  between rows: a pressed row then stops short of the next divider. `className="p-0"`
  lets a pressed row paint square corners over the card.
- An icon-only button is `Button size="icon"` (`outline` or `ghost` for a quiet one); an
  icon-only on/off, such as a theme switch, is `Toggle size="icon"`. Never a `Pressable`
  sized by hand: the padding meant for a label clips the icon.
- expo-router's tab bar is `BottomNav safeArea`, fed by `tabsFromRouter`; no wrapper view
  and no `insets.bottom` of your own. Tabs keep their place when left; decide with the
  user whether they should, and set `popToTopOnBlur: true` if not. Every `Stack` under a
  tab exports `unstable_settings = { anchor: 'index' }`, or a link straight into it
  leaves the linked screen as the stack's top, and the tab returns to it. The app's one main
  action goes in the bar as `action`, not in a floating button over the content. On a
  wide window draw a `SideNav` instead (`useNavLayout()`), with `useTabBarPosition()` as
  the navigator's `tabBarPosition`.
- Every screen has a way out that does not depend on finishing it: a code screen offers a
  new code and a different address, and a full-screen `ErrorState` takes a
  `secondaryAction` that leaves, not only `onRetry`.
- A money field is `AmountInput`, `size="field"` when it is one field among others;
  arithmetic goes through `amountToMinor`. A labelled text field is `LabeledField` (or
  `FormField` with `FormLabel`), never a `Text` drawn above an `Input`.
- Confirm a void, a removal, an undo or a discard with `ConfirmActionSheet`, its
  description saying what changes for whom, its `onConfirm` async so the sheet waits and
  shows a failure. Never an inline "Are you sure?" row. A button that records a fact
  ("Mark £12.53 as paid to Ash") says it in full and needs no second step. A write the
  person can see and correct gets an Undo toast, not a question.
- A form is a modal route on `FormModalRoute` (or a `Sheet` for a field or two), with
  `dirty` while it holds unsaved input. Never an inline form kept open by a tab screen's
  state: the tab stays mounted, so the form is still open when the person comes back.
- A stored value at rest is a `Fact`, its label above it.
- A toast is for an outcome the person cannot see from where they are, with an action that
  goes to it ("Invoice sent", View). No success toast when the result is on screen: the
  updated card or the new row says it. What must stay, such as a failure to fix or a
  warning to read, goes inline beside what it is about, never in a toast.
  `ToastContainer` sits at the bottom, above WhileUI's bottom bars and the keyboard by
  itself; never pad it by hand.
- A field that opens a sheet, a picker or a panel is `FieldTrigger` with
  `useDisclosure().getTriggerProps()` spread on it, never a `Pressable` styled to look
  like a field.

## Matching a design

When you are given a reference — a mockup, a screenshot, a design file — it wins over the
composition grammar, which is the default for a screen with no design. Measure sizes,
shapes, spacing and type from the reference and reproduce them.

- A class on a WhileUI component beats the value it takes from the theme for the same
  property: `rounded-full`, `h-[78px]`, `bg-…` and `text-[60px]` apply as written. For a
  `web:`, `ios:` or `active:` override, pass `style`, which always comes last.
- Put the design's colours in the theme first (`themeFromSeeds`, with `overrides` for the
  rest), so dialogs, sheets and pickers come out in the brand without per-part styling. A
  design with a light look only calls `Uniwind.setTheme('light')` at startup.
- Load each weight of the design's font and wrap the app in `<FontProvider value={map}>`;
  every WhileUI part that draws words follows it. A headline face goes in `'font-display'`
  (display and heading text) and a code face in `'font-mono'`, not in a weight's slot.
- Build a control the library does not draw on `Pressable`. A row of tabs of your own is
  one Tab stop with `useRovingFocus` and `rovingTabIndex`; one choice among several is a
  `ToggleGroup type="single"` shaped with classes.
- A phone-only design still needs a wide layout: keep the phone composition up to tablet
  width, and above about 1024 compose for the width with React Native's
  useWindowDimensions. A phone column on a desktop screen is a defect.
- White text on a photo needs a scrim behind it to stay readable. A decorative
  `expo-image` takes `accessibilityLabel=""` so the web gets an empty `alt`.
- Give every `Dialog` and `Sheet` a title: it is the dialog's accessible name.

### From a reference to WhileUI

Pick from this table instead of searching the docs; read a component's API section only
for the ones you use.

| In the mockup                                                       | Use                                                                                  | Shape it with                                                                                    |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| One choice in a row: chips, segments, swatches, sizes, option cards | `ToggleGroup type="single"`, which is a radio group with one Tab stop and arrow keys | classes on each `ToggleGroupItem`, chosen by comparing `value`; `disabled` for a sold-out option |
| Two or three options in one pill                                    | `SegmentedControl`                                                                   | classes on the root, items and item text                                                         |
| On or off: save, favourite, follow                                  | `Toggle` (exposes its pressed state)                                                 | classes                                                                                          |
| Rows that expand and collapse                                       | `Accordion`                                                                          | classes on trigger and content                                                                   |
| A panel over the screen                                             | `Dialog` (centred) or `Sheet` (from an edge), always with a title                    | classes on the content                                                                           |
| Text field                                                          | `Input`, with a visible label                                                        | classes; give an error message its own text and tie it to the field                              |
| Search                                                              | `SearchField`                                                                        | classes                                                                                          |
| Word of an outcome out of sight                                     | `useToast()` under `WhileUIProvider` (announced to screen readers)                   |                                                                                                  |
| Your own tab bar or nav row                                         | `Pressable` items with `useRovingFocus`                                              | classes                                                                                          |
| Anything else that is pressed                                       | `Pressable` with a role and a name                                                   | classes                                                                                          |
| Motion that loops                                                   | check `useMotionPolicy().reduceMotion` and hold it still                             |                                                                                                  |

### Work in this order

1. Theme and fonts first: the palette into the theme, every weight loaded, `FontProvider`.
2. Check all screens at both widths in one pass, next to the references, with the
   accessibility audit, and fix everything that pass finds before looking again.
3. Repeat step 2 until nothing visible differs that you can fix. Two or three passes are
   normal; a tenth means you are measuring pixels the reference cannot settle.

Icon names: search the icon set's glyph map instead of guessing, for example
`grep -o '"[a-z-]*arrow[a-z-]*"' node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/glyphmaps/Feather.json`.

## Controls

- Build a custom control on WhileUI's `Pressable`, never React Native's. With a press
  handler it is a button, a Tab stop with a focus ring, and a 24px target on web; pass
  `role` and `aria-checked`, `aria-selected` or `aria-expanded` for anything else.
  Without a handler it is plain content.
- Never put a control inside another. A checkbox, switch or radio with text beside it
  takes `label` (and `description`) — `Checkbox`, `Switch`, `RadioGroupItem` — instead of
  sitting in a pressable row. A row that leads with an avatar passes it as `leading`.
- One prop vocabulary: overlays are `open` / `onOpenChange`; selections are `value` /
  `onValueChange`; checkable controls are `checked` / `onCheckedChange`.
- A menu item's press handler runs and the menu closes; there is no close call to add.
- A screen with text fields scrolls in `KeyboardAwareScrollView`, never React Native's
  plain scroll view: a field cannot move itself above the keyboard, only its scroll view
  can. A composer docked to the bottom uses `KeyboardAwareScreen` with `DockedInput`.
- A form of several fields chains them with `useFocusChain(['email', 'name'], { onSubmit })`
  and spreads `chain.field('email')` on each field, so Return shows Next and moves on; a
  `Textarea` takes `chain.field('note', { multiline: true })`. A field in a `Sheet` or
  `Dialog` needs nothing more: the surface rises above the keyboard, footer included.

## New behaviors

Reuse a behavior before writing one: `useToggle` (on/off), `useSingleSelection` (one of
many, radios or tabs), `useMultiSelection` (several), `useDisclosure` (show/hide), each
returning props to spread on a `Pressable` while you draw everything. For a behavior none
of them is (a slider, a rating), follow the recipe in the reference's "Writing a
behavior": controlled `value` / `onValueChange`, props for the control, then
`useAgentControl` with a `kind`, a `label`, a `read()` of what a person sees and actions
that state the result wanted, so agents can operate it too. Call a hook in the component
that draws its control: one called above a condition that hides the control registers it
for agents anyway.

## Images

When an app uses pictures, they read as designed only as one set:

- Three sizes: one hero per key screen, objects on tinted tiles (`IconTile`) leading
  rows (about 40dp), and objects in empty states (about 120dp) through `EmptyState`'s
  `icon`, never its default placeholder. Line icons stay for tab bars and utility buttons.
- One render recipe for the set (material, light, angle, palette, transparent background),
  with real proportions and materials and the brand colour as a detail.
- A tile tint per object, taken from its own colours and contrasting with them: a pale
  wash in a light theme, a deep one in a dark theme.
- Crop each object to its drawn outline and pad all to one margin, so a slim object and a
  wide one read at the same size.
- Picture fixed vocabularies only (categories, kinds, states). What people type stays text,
  and an unknown value falls back to a neutral object.
- A hero object may rise out of its card's edge; it never covers text.

## Theming

Build a palette from three colours with `themeFromSeeds`, render it with
`themePresetToCss`, and check any palette — generated or hand-written — with
`checkThemeContrast` (all from `@thewhileloop/whileui/core`). Seeds are kept as given;
a failing brand colour is reported, never changed, so show the user the failures. An app
with several looks writes them into one file with `themePresetsToCss`, as
`<name>-light` and `<name>-dark`, and names every one in the Metro config's extra themes.

## Check your work

Do not report a screen as done from reading code. Run the app on the web
(`npx expo start --web`) and look at it: the rendered screen, its accessibility tree
(every control needs a role and a name), and the console. With a reference, screenshot
each screen at a phone width (390) and a desktop width (1280) and compare them with it
side by side. Check light and dark when the design has both. Press each row and button
once on a phone: a pressed state that stops short of the row's edge or squares a rounded
corner is a composition error, and only a screenshot shows it.
