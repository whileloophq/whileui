# Keyboard

Keyboard avoidance in native sheets, docked inputs, and the simulator's hardware keyboard.

**Gate:** `blocks/layout/keyboard-aware-scroll-view.test.tsx`,
`lib/keyboard-lift.test.tsx`, `behavior/focus-chain.test.tsx`,
`components/textarea/textarea.test.tsx`; `e2e/keyboard-dock.spec.ts`; the Maestro
flows `keyboard-dock`, `keyboard-orientation`, `otp`, `autocomplete-keyboard`,
`sheet-keyboard`, `textarea-growth`, `focus-chain`, `focus-after-overlay` and
`return-focus`.

Paths under `lib/`, `components/` and `blocks/` are relative to `packages/ui/src/`.

- **`KeyboardAvoidingView` misjudges the keyboard inside a native iOS sheet.** Symptom:
  in a `pageSheet` modal or a stack screen presented as a modal, the focused lower field
  stays under the keyboard. Cause: neither layout nor `measureInWindow` includes where iOS
  placed the sheet. Fix: forms scroll in `KeyboardAwareScrollView`, whose native scroll
  view measures in window coordinates. Never nest it in `KeyboardAwareScreen`.
- **`KeyboardAvoidingView` under a header falls short by the header.** Symptom: a
  composer or a field near the end of a page stays under the keyboard on a screen with a
  header. Cause: the view compares its position relative to its parent with the
  keyboard's position on screen. Fix: `Chat` and `KeyboardAwareScrollView` on Android
  measure their bottom in the window and pad by the keyboard's overlap
  (`useKeyboardClearance`). Never wrap a scroll root in `KeyboardAvoidingView` on Android.
  Gate: `return-focus` types in the search at the end of the Overlays tab and reads the
  result under it.
- **The OS lifts the focused field, not what opens under it.** Symptom: an
  autocomplete's suggestions open under the keyboard. Causes: React Native's
  `scrollResponderScrollNativeHandleToKeyboard` assumes its scroll view starts at the top
  of the screen, so under a header it stops short; and a fast typist fills the list before
  `keyboardDidShow`, while `Keyboard.metrics()` is still empty. Fix:
  `useRevealAboveKeyboard` (`lib/keyboard-reveal.ts`) measures the scroll view in the
  window, and reveals on layout and again when the keyboard has shown.
- **A sheet that only scrolls its content leaves its footer under the keyboard.** Symptom:
  a half-height `Sheet` disappears behind the keyboard, field and footer included; a
  full-height one hides its footer. Cause: the panel stays pinned to the bottom of the
  screen. Fix: `Sheet`, `Dialog`, `AlertDialog` and the `Select` sheet lift themselves
  with `useKeyboardLift` (`lib/keyboard-lift.ts`) on the keyboard's own duration, jumping
  when motion is reduced, and cap a sheet's height below the status bar so its header
  stays and the content scrolls. Gate: `sheet-keyboard` taps each footer button with the
  keyboard up.
- **Android's keyboard height leaves out the navigation bar it covers.** A surface drawn
  edge to edge rises short by the bar. `keyboardMove` takes the larger of the reported
  height and the distance from the keyboard's top edge to the bottom of the screen. Gate:
  `lib/keyboard-lift.test.tsx`, and `sheet-keyboard` on Android.
- **Inside a surface that lifts itself, a scroll view must not avoid the keyboard too.**
  iOS takes a scroll view's keyboard inset from where it is before the surface moves, so
  the keyboard counts twice. `KeyboardAvoiderContext` turns off
  `automaticallyAdjustKeyboardInsets`, the Android frame, `KeyboardAwareScreen` and
  `Chat`'s avoidance inside it; the surface reveals the focused field once it has arrived.
  Gate: `lib/keyboard-lift.test.tsx`.
- **iOS reveals the caret once, when the keyboard opens.** Symptom: a `Textarea` that
  grows past the keyboard puts each new line under it. Fix: a growing field asks its scroll
  view to keep its bottom in sight on every content-size change while focused
  (`useRevealWhileGrowing`). Gate: `textarea-growth` taps the field after the last line;
  under the keyboard, the tap types a key.
- **A popover opened below its trigger counts the keyboard as its bottom edge.** The
  keyboard is part of its collision insets, so it moves up above the keyboard its own
  field raises.
- **A docked bar drops the home indicator's inset while the keyboard is up.** The keyboard
  covers that zone, so keeping the inset stands the bar a gap above the keys, as
  `DockedInput` and `SmartInput` avoid. Judge it by `keyboard-orientation`'s screenshot.
- **The iOS number and decimal pads have no Return key.** `useFocusChain` moves into such
  a field and not out of it. Put a number field last where the order allows.
- **Reboot the simulator before judging focus from code.** Symptom: `autoFocus` and
  `focus()` show a caret and no keyboard while a tap on a field still raises it. A long
  simulator session causes it; `xcrun simctl shutdown` and `boot` clear it.
- **A dock pinned to the bottom edge ignores a `KeyboardAvoidingView`'s padding.**
  `DockedInput` is `absolute bottom-0`, so `KeyboardAwareScreen` shortens itself instead,
  on iOS (`behavior="height"`) and on Android, where the window no longer resizes for the
  keyboard.
- **A keyboard check proves nothing with the simulator's hardware keyboard connected.**
  No software keyboard appears, so a flow passes with nothing covered. Turn it off with
  I/O > Keyboard > Toggle Software Keyboard and confirm the keyboard is in the screenshot.
- **A hidden text field needs opacity above 0.01 on iOS** or it stops taking touches and
  leaves the accessibility tree; `OTPInput`'s field is 0.011.
- **The browser cannot check native keyboard offsets.** The browser suite checks only
  that a docked field is inside the viewport, at the bottom, reached by Tab and ringed;
  keyboard avoidance owes a Maestro flow.
