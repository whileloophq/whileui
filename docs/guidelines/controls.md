# Controls

The control base, focus, touch targets, class overrides and composite widgets.

**Gate:** lint bans React Native's `Text`, `Pressable`, touchables, `Modal` and `Image`
outside the file that builds each replacement, in the library and the apps, and bans
`accessibilityState` and bare `outline-none` in library code.
`e2e/interaction-sweep.spec.ts` lists every control without a role, a name, a 24px target
or a focus ring. `packages/ui/src/lib/class-sweep.test.tsx` checks that a class beats the
token value, and `scripts/class-overrides.test.mjs` holds every file to the pattern.
`packages/ui/src/lib/touch-target-sweep.test.tsx` fails a recipe-sized control under 48dp.

Paths under `lib/`, `components/` and `blocks/` are relative to `packages/ui/src/`.

- **Render every control through the shared `Pressable` (`components/pressable`), never
  React Native's.** React Native's sets no role, so VoiceOver announces a plain view; on
  the web it is a Tab stop with or without a handler, ignores `focusable`, cannot be
  pressed with Enter or Space, and `hitSlop` does nothing, so a 20px control misses WCAG
  2.5.8's 24px. The shared one derives all of it from the handlers: with one it is a
  `button` (a caller's role wins), a Tab stop, ringed by `focusRing`
  (`focusIndicator="inset"` in a track) and at least 24px on web; without one it is plain
  content. State goes through `aria-checked`, `aria-selected` and `aria-expanded`. React
  Native Web presses on Space only for `button` and `menuitem`, so the base answers Space
  itself for `checkbox`, `switch`, `radio`, `tab`, `menuitemcheckbox`, `menuitemradio` and
  `option`. Native `hitSlop` stays explicit.
- **Focus indicators: `focusRing`, never bare `outline-none`.** `outline-none` alone
  leaves no focus indicator, a WCAG 2.4.7 failure axe cannot detect. `focusRing` removes
  the default and draws a themed `:focus-visible` ring, so a mouse click leaves none;
  `focusRingInset` drops the offset, for controls flush inside a track. Text fields use
  `focusField`: browsers treat every focus on a text field as keyboard focus, and an offset
  ring around a rounded field reads as a second border. A field's own border takes the ring
  colour; `Input` and `NumericInput` put it on their wrapper from focus state
  (`focusFieldWrapper`). A visually hidden input shows focus on its visible proxy, as
  `OTPInput` does with its cursor.
- **Small touch targets reach 48dp through `hitSlop`.** Keep the visual size; 48dp also
  clears iOS's 44pt. A control sized by `controlRecipe` passes
  `hitSlop={controlHitSlop(visual, size)}`, which works the slop out from the preset's
  height. A control sized by another token (a stepper, the checkbox box, a row at
  `touchTargetMinSize`, which is 44) passes `touchHitSlop(height)`; one sized by padding
  gets a `minHeight` from the recipe first. Never a fixed slop: 12 around an 18pt checkbox
  reaches only 42. A control sized only by classes carries its own. A caller's `hitSlop`
  is spread after and wins. A new token-sized control goes in the `MEASURED` list of
  `lib/touch-target-sweep.test.tsx`.
- **An icon inside a pressable joins its VoiceOver label.** Symptom: a button reads as
  ", Download". Cause: iOS joins each child's text with ", ", and an icon font glyph is
  text. Fix: `aria-hidden` on the icon or its wrapper. **Only `View` and `Text` map it**;
  on a `ScrollView` use `aria-hidden` for the web plus
  `importantForAccessibility="no-hide-descendants"` and `accessibilityElementsHidden`, as
  `TimePickerModal`'s wheels do. RNTL's name matching includes hidden text, so test that
  `queryByText` returns null for the glyph, not the name.
- **Spread a control's props onto the element that is the control.** Props spread onto an
  inner box leave a caller's `accessibilityLabel` naming nothing on web, while RNTL,
  which computes names from descendants, still passes. Test the prop on `getByRole(...)`.
- **React Native reads `aria-label` before `accessibilityLabel`.** A name a component
  builds in `aria-label` beats a caller's `accessibilityLabel`, though spread props come
  later. Build it only when the caller set neither, as `Checkbox` and `Switch` do with
  `leading` and a loading `Button` does with its hidden words.
- **A hidden view leaves the name with it.** iOS skips a view at zero opacity, so a
  loading `Button` whose children sit hidden under the spinner names itself from their
  words (`agentNameOf`). Transparent text instead leaves anything that is not text, such
  as an icon, drawn over the spinner.
- **iOS offers custom actions only on an accessibility element.** `accessibilityActions`
  on a plain container never reach VoiceOver's actions rotor, and TalkBack cannot focus
  it. Put them on an `accessible` view, as `Toast` does with its words, and keep buttons
  outside it, since it hides its descendants on iOS. Only a device or Maestro shows this;
  RNTL fires the action on any view.
- **A caller's class beats the component's token value.** Symptom: `rounded-full`,
  `h-20`, `bg-…` or `text-[17px]` on a control silently does nothing. Cause: the component
  sets radius, height, padding, fill or type size inline from tokens, and Uniwind applies
  inline style after `className`. Fix: pass every inline token style through
  `withoutClassOverrides(tokenStyle, className)` (`lib/class-overrides`) with the caller's
  raw `className`, not the merged string, which carries the component's own variant
  classes. The caller's `style` goes last. Platform- and state-prefixed classes do not
  override; `style` is the escape hatch for those. A radius or border class also drops the
  corners and sides a component sets one by one, and a sided class drops its own. A padding
  side class (`pt-0`, `ps-4`) drops the shorthand covering that side and writes its other
  sides back as longhands. A file whose token styles sit only on parts no caller can class
  says so on one line, `// class-overrides: none -- <reason>`. Keep a safe-area inset
  outside the helper: a padding class cannot add it back.
- **A custom size class such as `text-reading` loses to the type scale.** A size declared
  in an app's `@theme` (`--text-reading: 96px`) renders at body size on `Text` with no
  error: `text-<name>` could be a colour, so `withoutClassOverrides` treats only `text-xs`
  to `text-9xl` and `text-[Npx]` as sizes. Size from the scale (`size`, `variant`), or set
  a deliberate exception as a named style from the app's fonts or palette file.
- **Fields use `border-border bg-muted`,** not `border-input bg-background`, so they stay
  visible on light themes.
- **Never toggle font weight between states.** The width changes and the layout jumps.
  Differentiate by colour and keep `font-medium` constant.
- **A control with state must carry it on its `Pressable`, or agents see it twice.** The
  base `Pressable` registers every `onPress` with the agent bridge as something to press,
  unless it carries `aria-checked`, `aria-pressed`, `aria-expanded`, `aria-selected`,
  `aria-current` or a stateful role; the component that owns the state registers it with
  its meaning (`set`, `select`, `toggle`). Without its `aria-*`, a stateful control shows
  up as a button beside itself, and a screen reader misses its state. Gate:
  `lib/agent-control.test.tsx`.
- **Composite widgets take behaviour from `@rn-primitives`; single controls do not.**
  RadioGroup, SegmentedControl, ToggleGroup and Tabs need a roving Tab stop and arrow
  keys, which the primitives get from Radix on web; they render the shared `Pressable`
  through `asChild`. Checkbox, Switch, Toggle, Accordion and Collapsible need only a role,
  `aria-*` state and Space, which the base gives; those primitives' web builds rewrite DOM
  attributes in layout effects and click hidden duplicate triggers, risk for nothing.
  Arrow-key movement comes from `behavior/roving-focus` or a Radix primitive, never a
  hand-rolled key handler. Four traps when wiring one:
  (1) A Radix root spreads the child's `style` into an object, so a style array becomes
  numeric keys and the browser throws
  `Failed to set an indexed property on CSSStyleDeclaration` at boot; pass
  `StyleSheet.flatten(...)` to every primitive root.
  (2) React Native Web spreads its press handlers after the caller's, so Radix's `onClick`
  never runs and every activation arrives as `onPress`; a primitive whose web part passes
  no `onPress` (the tabs trigger) reads as plain content, so pass one.
  (3) Radix selects on arrow-key focus only while the key is down, and Playwright's
  `press` releases at once; hold the key (`e2e/keyboard-patterns.spec.ts` > `arrow`).
  (4) The primitives' `Slot` lets a child's prop win even when it is `undefined`, so an
  item that passes its own `disabled={disabled}` undoes a disabled group: merge the
  group's state from context (`groupDisabled || disabled`) before passing it down.
- **State goes through `aria-*`, never `accessibilityState`.** React Native Web does not
  turn `accessibilityState={{ checked }}` into `aria-checked`, so `checkbox`, `switch` and
  `radio` roles fail ARIA validation. React Native folds `aria-checked`, `aria-selected`,
  `aria-expanded`, `aria-disabled` and `aria-busy` into native state itself, and
  `disabled` wins.
- **Section headings need `accessibilityRole="header"`.** Dialog titles and menu section
  labels announce as plain text without it, and rotor navigation cannot find them.
- **Sweep, do not spot-check.** `e2e/interaction-sweep.spec.ts` visits every catalog
  screen and opens every overlay. A new catalog screen goes in `CATEGORIES`; a new overlay
  goes in `OVERLAYS`.
- **Press feedback uses `active:bg-state-pressed`, never `active:bg-accent`,** on menu
  items, triggers and icon buttons. The accent is the theme's brand colour, so it would
  paint every pressed item in it. The full list of press classes is in
  `packages/ui/AGENTS.md` > Component patterns.
