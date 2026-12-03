# Overlays

Backdrops, overlay names, nested portals, Escape, lists inside a drawer, and toasts.

**Gate:** `packages/ui/src/parts/overlay-host.test.tsx`,
`packages/ui/src/components/toast/toast.test.tsx`, `e2e/overlays.spec.ts`,
`e2e/menus.spec.ts`, and the Maestro flows `alert-dialog`, `overlay-reachability`,
`nested-overlays`, `drawer-lifecycle`, `scroll-ownership` and `sheet-drag`. The
interaction sweep fails a modal overlay with no accessible name; its `UNNAMED` list is
empty and stays that way. An overlay change also owes the iOS run in `AGENTS.md` > Device
runs.

Paths under `lib/`, `components/` and `blocks/` are relative to `packages/ui/src/`.

- **Overlay containers are a `View` panel beside an `OverlayBackdrop`, never Pressables.**
  `parts/overlay-backdrop` is the only backdrop: render it as the panel's sibling,
  underneath it, so the panel needs no `onPress` to swallow taps. It handles three traps
  a Pressable backdrop falls into. A Pressable defaults to `accessible: true`, and on iOS
  an accessible view is one element whose descendants vanish, so VoiceOver reaches the
  dialog as one element and none of its buttons; only iOS shows this, and RNTL, React
  Native Web and Android all keep the descendants (`e2e/maestro/alert-dialog.yaml` fails
  without the fix). A press stays alive while the finger stays inside the view, and a
  backdrop's bounds are the whole screen, so scrolling a half-height sheet would close it
  (`useTapOnly`; the Android Maestro run shows it). And React Native Web makes every
  backdrop a Tab stop.
- **Host every overlay on `parts/overlay-host`, never a bare `Modal`.** Symptom: a Select or
  Popover inside a Dialog or Sheet shows nothing on device; on web it shows but sits
  outside the `aria-modal` dialog and its focus trap, and one Escape closes both layers
  because Radix acts on `keydown` and React Native Web on `keyup`. Cause: the content
  portals to the app-root `PortalHost`, under the native Modal window. Fix: nested content
  reads `useOverlayPortalTarget()` and registers with `useNestedOverlay()` so back and
  Escape close it before the host. React Native Web's `zIndex: 9999` is not the web cause;
  its portal root is `z-index: 0`, so later siblings paint above it anyway.
- **Name every overlay by its title.** React Native Web's `Modal` is the `role="dialog"`
  element and has no name of its own, so a screen reader announces only "dialog". A title component
  inside the host calls `useOverlayTitleId()` and renders with that `nativeID`; the host
  points `aria-labelledby` at it only while it is mounted, so the reference never dangles.
  An overlay that renders its own title inside the same component as the host (the
  pickers, `ConfirmActionSheet`) passes `label` instead, because the hook cannot see a host
  its own component renders. An overlay with no title is named another way: the menus
  by their trigger (`aria-labelledby` its `nativeID`, or the content's `label`), and
  `DrawerMenu` by its `label`, "Menu" by default. Radix draws the web dialog for
  `Popover` and the Select listbox, and the primitives pass it no `aria-*`: their
  `.web.tsx` content names it through `lib/radix-content-name`, from inside.
- **An overlay with a dim backdrop animates the backdrop and the panel separately**
  through `useOverlayPresence`, with `animationType="none"` on the host. A `slide` Modal
  moves its backdrop with the panel, so the dim layer visibly rises from the bottom.
- **`Escape` does nothing while a modal animates in.** React Native Web arms the handler
  from `onShow`, which fires when the entry animation ends. Tests wait for animations to
  settle; users press it again.
- **A virtualized list's later rows can be missing from the iOS accessibility tree.**
  Symptom: VoiceOver and Maestro reach a `DrawerMenu`'s first eight entries and none
  after, though all are drawn. Cause: a `SectionList` mounts rows past
  `initialNumToRender` in a later batch, and on iOS those rows did not reach the
  accessibility tree until the list scrolled. Fix: a short list renders every row up front
  (`initialNumToRender` = rows, counting section headers and footers). Only iOS shows it;
  RNTL renders the same first batch, so a test that queries the last row catches it.
- **Never a caret without a keyboard.** Symptom: after a `Sheet` closes, the field that
  was focused before it opened shows its caret and focus ring but no keyboard, and typing
  still goes into it. Cause: the Modal's window takes the keyboard, and iOS notes the
  focused field as the Modal is presented and hands focus back to it on dismissal.
  Blurring the field as the Modal mounts is too late: iOS then gives focus back with the
  keyboard. Fix:
  `OverlayHost` holds the Modal back one frame while it blurs the field behind it
  (`useReleaseFocusBehind`), and closes the keyboard as the overlay starts to close.
  Nothing looks focused behind an overlay or after it; the person taps the field to type
  again, as after a system sheet that took the keyboard. A sheet or dialog opened mid-form
  that should hand the field back passes `returnFocus`: the host keeps the field it
  released and focuses it once the overlay has gone (iOS: the Modal's `onDismiss`;
  elsewhere the next frame), a real focus that brings the keyboard. Portal overlays
  (`Select`'s web listbox, `Popover`) close the keyboard on open. Gate:
  `lib/keyboard-lift.test.tsx` and the Maestro flows `focus-after-overlay`, which fails without
  the hold, and `return-focus`.
- **A worklet copies everything it captures to the UI thread.** See
  the entry in `docs/guidelines/tooling.md`, which holds the rule
  and the lint note.
- **A toast raised in a form's `onSave` waits for the modal to leave.** Symptom: the app
  calls `router.back()` and then `toast()` before `onSave` resolves, so the toast enters
  while the modal slides away, two things moving at once. Fix: `FormModalRoute` takes a
  hold (`lib/toast-hold`) when Save starts and releases it on unmount, on a failed save, or
  a second after a save the route stayed open for; `ToastProvider` queues toasts while any
  hold is active. Gate: `packages/ui/src/expo-router.test.tsx`; the timing against the iOS modal shows
  only on a device.
- **`ToastContainer` finds the bottom bars by where they are, not by what they are.** A
  `BottomNav` drawn inside a catalog card is not the app's chrome, so a bar reports itself
  (`lib/bottom-chrome`) only when `measureInWindow` puts its bottom within the home
  indicator's inset of the window's bottom edge. It is measured on layout, so a bar that
  moves without a layout change, as inside a scroll view, keeps its first answer. Jest's
  `measureInWindow` is one shared mock that never calls back: `components/toast/toast.test.tsx`
  gives it an implementation to test placement.
