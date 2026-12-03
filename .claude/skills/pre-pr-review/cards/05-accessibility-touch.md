# Accessibility and touch

## Perspective

WhileUI ships to phones and to browsers. A 32px tap target, an icon button with no name, a
swipe action with no alternative, or an overlay that traps neither focus nor the back key
are the defects users hit first and report least. This card checks that every interactive
element is reachable by finger, keyboard, screen reader and the Android back key, on all
three targets. The mechanics live in `docs/guidelines/controls.md` and
`docs/guidelines/overlays.md`; this card asks whether the diff follows them.

## Review process

1. **Find every new interactive element:** button, pressable, input, drawer, sheet, menu
   item, swipe action.
2. **Check size, name, state, dismissal and alternative** for each.
3. **Check both input models:** touch (role, name, `hitSlop`) and keyboard and pointer on
   web (visible focus, Tab order, `Escape`).

## Touch targets

Platform minimums differ; one universal number is wrong.

| Target  | Minimum interactive area                                                         |
| ------- | -------------------------------------------------------------------------------- |
| iOS     | 44 × 44 pt or more                                                               |
| Android | 48 × 48 dp or more                                                               |
| Web     | WCAG 2.2 AA target size (24 CSS px or more); design 44 CSS px for touch controls |

Keep the visual size; reach the minimum with `hitSlop` (`controlHitSlop` beside
`controlRecipe`, `touchHitSlop` for other token sizes) or padding.

## Key questions

- Does every control render through the shared `Pressable` (`components/pressable`), not
  React Native's? It derives the role, the Tab stop, the focus ring and the 24px web target
  from the handlers. A caller's explicit role still wins.
- Does the effective touch area clear 44pt on iOS and 48dp on Android? Visually smaller
  controls (Checkbox `h-5`, Switch `h-7`) carry `hitSlop`.
- Is any overlay container built from `Pressable`s? A panel is a `View` beside one
  `OverlayBackdrop` (`parts/overlay-backdrop`), never a tap-to-dismiss `Pressable`: on iOS an
  accessible `Pressable` hides every button inside it. RNTL finds the descendants either
  way, so only the iOS Maestro run shows it (`AGENTS.md` > Device runs).
- Do section headings (dialog titles, menu labels) carry `accessibilityRole="header"`?
- Icon-only button: does its name say what the button _does_?
- Is state carried by `aria-checked`, `aria-selected`, `aria-expanded` or `aria-current`,
  and is an active state shown by colour, never by font weight? `accessibilityState` is
  banned by lint.
- Overlay: hosted on `parts/overlay-host`, named by its title, focus moved in on open,
  `Escape` closes on web, Android back closes it, scroll locked behind it?
- Is the hidden state truly inert, not just `opacity: 0`?
- Inputs: a label besides the placeholder; focus shown with `focusField`, never bare
  `outline-none`?
- Controls: focus shown with `focusRing` (`focusRingInset` inside a track)?
- Does any drag or swipe action have an equivalent single-pointer path? WCAG 2.2 requires
  one unless dragging is essential. Ask at design time, not as a retrofit.
- Does the layout survive right-to-left? Logical start and end spacing, mirrored
  direction for swipes, drawers and directional icons.
- Does it survive large text? Fixed-height controls, OTP cells, dialog and sheet layout
  are where font scaling breaks first.
- Text: no `leading-none` on labels (it clips ascenders); does anything that can overflow
  at 320px truncate or wrap?

## Red flags

- React Native's `Pressable` or a touchable imported in a component (lint bans it).
- `h-8 w-8` or `h-10 w-10` icon buttons with no `hitSlop`.
- A `Pressable` used as an overlay backdrop or panel.
- A `Pressable` containing only an icon and no name.
- `accessibilityState` anywhere, or bare `outline-none`.
- `opacity: 0` as an overlay's hidden state.
- An overlay with no Android back handler and no `Escape` path.
- Font weight toggled on an active nav item (`docs/guidelines/controls.md`).
- A swipe-only destructive action with no button equivalent.
- Hardcoded `marginLeft` or `left` for something that should mirror in right-to-left.

## Green flags

- The `DrawerMenu` pattern: dialog role, focus on open, `Escape` and back key, delayed
  inert flip.
- Controls sized by `--ui-control-height-*` rather than ad-hoc classes.
- An icon button whose `label` prop is required rather than optional.

## Codebase-specific patterns

- `packages/ui/AGENTS.md` > Component patterns, and `docs/guidelines/controls.md`: the
  shared `Pressable`, `aria-*` state, `focusRing`, touch minimums and colour-only active
  state.
- `docs/architecture.md` > Accessibility and input: the release matrix (VoiceOver,
  TalkBack, keyboard-only browser, right-to-left, large text) that `stable` status
  requires.
- Automated accessibility scanning is a defect detector, not a conformance certificate. A
  clean scan does not close a finding from this card.
