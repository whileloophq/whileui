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
  React Native's.** React Native's sets no role, so VoiceOver announces a plain view;
  React Native Web makes it a Tab stop whether or not it has a handler and ignores
  `focusable`, and without a role it is a `<div tabindex="0">` that Enter and Space cannot
  press; `hitSlop` does nothing in a browser, so a 20px control misses WCAG 2.5.8's 24px.
  The shared one derives all of it from the handlers: with one it is a `button` (a caller's
  role wins), a Tab stop, ringed by `focusRing` (`focusIndicator="inset"` in a track) and
  at least 24px on web; without one it is plain content. State goes through
  `aria-checked`, `aria-selected` and `aria-expanded`. React Native Web presses on Space
  only for `button` and `menuitem`, so the base answers Space itself for `checkbox`,
  `switch`, `radio`, `tab`, `menuitemcheckbox`, `menuitemradio` and `option`. Native
  `hitSlop` stays explicit.
- **Focus indicators: `focusRing`, never bare `outline-none`.** `outline-none` alone
  removes the browser's outline and leaves no focus indicator at all, a WCAG 2.4.7 failure
  that axe cannot detect. `focusRing` removes the default and draws a themed `:focus-visible` ring in one class;
  `focusRingInset` is the same without the offset, for controls flush inside a track.
  `:focus-visible`, not `:focus`, so a mouse click does not leave a ring behind. Text
  fields use `focusField`: browsers treat every focus on a text field as keyboard focus, so
  a `:focus-visible` ring fires on a tap, and an offset ring around a rounded field reads
  as a second, squarer border. A field shows focus as the platforms do, with its own border
  taking the ring colour; `Input` and `NumericInput` put it on their wrapper from focus
  state (`focusFieldWrapper`). A visually hidden input is the other exemption: its visible
  proxy shows the focus, as `OTPInput` does with its cursor.
- **Small touch targets reach 48dp through `hitSlop`.** Keep the visual size; 48dp also
  clears iOS's 44pt. A control sized by `controlRecipe` passes
  `hitSlop={controlHitSlop(visual, size)}` beside it, which works the slop out from the
  preset's height, so a preset with short controls stays reachable. A control sized by
  another token (a stepper, the checkbox box, a row at `touchTargetMinSize`, which is
  iOS's 44) passes `touchHitSlop(height)`; one sized by padding gets a `minHeight` from the
  recipe first, so its slop is known. A 44pt row is short of 48dp on Android, and a fixed
  slop does not fit every size: 12 around an 18pt checkbox reaches only 42. A control sized
  only by classes carries its own.
  A caller's `hitSlop` wins: it is spread after. A new token-sized control goes in the
  `MEASURED` list of `lib/touch-target-sweep.test.tsx`.
- **An icon inside a pressable joins its VoiceOver label.** Symptom: a button reads as
  ", Download". Cause: iOS builds a pressable's label by joining each child's text with
  ", ", and an icon font glyph is text; only children with `accessibilityElementsHidden`
  are skipped. Fix: `aria-hidden` on the icon or its wrapper; React Native maps it to the
  iOS and Android props and React Native Web emits it as is. **Only `View` and `Text` map
  it** (`View.js`); a `ScrollView` passes it through untranslated, so hide a scroll view's
  contents with `aria-hidden` for the web and
  `importantForAccessibility="no-hide-descendants"` plus `accessibilityElementsHidden` for
  Android and iOS, as `TimePickerModal`'s wheels do. RNTL's name matching includes hidden
  text, so test that the glyph is unreachable (`queryByText` returns null), not
  the name.
- **Spread a control's props onto the element that is the control.** Props spread onto an
  inner box leave a caller's `accessibilityLabel` naming nothing on web. RNTL computes
  names from descendants and passes anyway; a browser reads the element's own
  `aria-label`. Test the prop on `getByRole(...)`, not the computed name.
- **React Native reads `aria-label` before `accessibilityLabel`.** A name a component
  builds in `aria-label` silently beats a caller's `accessibilityLabel`, though spread
  props come later. Build it only when the caller set neither, as `Checkbox` and `Switch`
  do with `leading` and a loading `Button` does with its hidden words.
- **A hidden view leaves the name with it.** iOS skips a view at zero opacity, so a
  loading `Button` whose children sit hidden under the spinner names itself from their
  words (`agentNameOf`). Transparent text instead leaves anything that is not text, such
  as an icon, drawn over the spinner.
- **iOS offers custom actions only on an accessibility element.** `accessibilityActions`
  on a plain container never reach VoiceOver's actions rotor, and TalkBack cannot focus
  it either. Put them on an `accessible` view, as `Toast` does with its words; an
  accessible view hides its descendants on iOS, so keep buttons outside it. Only a device
  or Maestro shows this; RNTL fires the action on any view.
- **A caller's class beats the component's token value.** Symptom: `rounded-full`,
  `h-20`, `bg-…` or `text-[17px]` on a control silently does nothing, and a design's pills
  render as the theme's rounded rectangles, with no warning. Cause: the component sets radius, height, padding, fill or type size inline
  from tokens, and Uniwind applies inline style after `className`. Fix: pass every inline
  token style through `withoutClassOverrides(tokenStyle, className)` (`lib/class-overrides`)
  with the caller's raw `className`; the merged string carries the component's own
  variant classes and would drop tokens nobody overrode. The caller's `style` goes last in
  the array. Platform- and state-prefixed classes deliberately do not override; `style` is
  the escape hatch for those. A radius or border class also drops the corners and sides a
  component sets one by one (a sheet's top corners), and a sided class drops its own. A
  padding side class (`pt-0`, `ps-4`) drops the shorthand covering that side and writes the
  shorthand's other sides back as longhands, logical ones after `ps-` or `pe-`. A
  file whose token styles sit only on parts no caller can class says so on one line,
  `// class-overrides: none -- <reason>`. Keep a safe-area inset outside the helper: a
  padding class cannot add the home indicator's inset back.
- **A custom size class such as `text-reading` loses to the type scale.** A theme size
  declared in an app's `@theme` (`--text-reading: 96px`) renders at body size on `Text`
  with no error, because `withoutClassOverrides` reads class names and `text-<name>` could
  as well be a colour, so it only treats `text-xs` to `text-9xl` and `text-[Npx]` as sizes.
  Size from the scale (`size`, `variant`), or set a deliberate exception as a named style
  from the app's fonts or palette file.
- **Fields use `border-border bg-muted`.** Inputs, selects and labelled fields use
  `border-border bg-muted`, not `border-input bg-background`, so they stay visible on light
  themes.
- **Never toggle font weight between states.** It changes the width and the layout jumps.
  Differentiate by colour and keep `font-medium` constant. This is the one statement of
  the rule; the component contract and the review cards link here.
- **A control with state must carry it on its `Pressable`, or agents see it twice.** The
  base `Pressable` registers every `onPress` with the agent bridge as something to press,
  unless it carries `aria-checked`, `aria-pressed`, `aria-expanded`, `aria-selected`,
  `aria-current` or a stateful role; the component that owns the state registers it with
  its meaning (`set`, `select`, `toggle`). A new stateful control without its `aria-*`
  shows up as a button beside itself, and a screen reader misses its state too. Gate:
  `lib/agent-control.test.tsx`.
- **Composite widgets take behaviour from `@rn-primitives`; single controls do not.**
  RadioGroup, SegmentedControl, ToggleGroup and Tabs need a roving Tab stop and arrow
  keys, which the primitives get from Radix on web; they render the shared `Pressable`
  through `asChild`. Checkbox, Switch, Toggle, Accordion and Collapsible need only a role, `aria-*`
  state and Space, which the base gives; the checkbox, accordion and collapsible
  primitives' web builds rewrite DOM attributes in layout effects and click hidden
  duplicate triggers, so they would add risk for nothing. Four traps when wiring one:
  (1) a Radix root spreads the child's `style` into an object, so a style array becomes
  numeric keys and the browser throws
  `Failed to set an indexed property on CSSStyleDeclaration` at boot; pass `StyleSheet.flatten(...)` to every primitive root.
  (2) React Native Web spreads its own press handlers after the caller's, so Radix's
  `onClick` never runs and every activation arrives as `onPress`; a primitive whose web
  part passes no `onPress` (the tabs trigger) leaves the base treating it as plain
  content, so pass one. (3) Radix selects on arrow-key focus only while the key is down,
  and Playwright's `press` releases at once, so in Chromium nothing selects; hold the key
  (`e2e/keyboard-patterns.spec.ts` > `arrow`). Arrow-key movement in a composite comes from
  `behavior/roving-focus` or a Radix primitive, never a hand-rolled key handler.
  (4) The primitives' `Slot` lets a child's prop win even when it is `undefined`, so an
  item that passes its own `disabled={disabled}` undoes a disabled group: merge the
  group's state from context (`groupDisabled || disabled`) before passing it down.
- **State goes through `aria-*`, never `accessibilityState`.** React Native Web does not
  turn `accessibilityState={{ checked }}` into `aria-checked`, so `role="checkbox"`,
  `"switch"` and `"radio"` fail ARIA validation. Write the `aria-*` form only: React Native
  folds `aria-checked`, `aria-selected`, `aria-expanded`, `aria-disabled` and `aria-busy`
  into native accessibility state itself, and `disabled` wins.
- **Section headings need `accessibilityRole="header"`.** Dialog titles and menu section
  labels announce as plain text without it, and rotor navigation cannot find them.
- **Sweep, do not spot-check.** `e2e/interaction-sweep.spec.ts` visits every catalog
  screen, then opens every overlay, so a defect on a screen or in a menu no
  per-component test visits still fails. A new catalog screen goes in `CATEGORIES`; a new
  overlay goes in `OVERLAYS`.
- **Press feedback uses `active:bg-state-pressed`, never `active:bg-accent`,** on menu
  items, triggers and icon buttons. The accent is a brand colour the theme chooses, so a
  teal accent would paint every pressed menu item teal. The full list of press classes is
  in `packages/ui/AGENTS.md` > Component patterns.
