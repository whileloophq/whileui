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
  underneath it, so the panel needs no `onPress` to swallow taps. A Pressable backdrop
  falls into three traps. It defaults to `accessible: true`, and on iOS an accessible
  view hides its descendants, so VoiceOver reaches the dialog as one element and none of
  its buttons; only iOS shows this (`e2e/maestro/alert-dialog.yaml`). A press stays alive
  while the finger stays inside the view, and a backdrop covers the screen, so scrolling a
  half-height sheet would close it (`useTapOnly`; the Android Maestro run shows it). And
  React Native Web makes it a Tab stop.
- **Host every overlay on `parts/overlay-host`, never a bare `Modal`.** Symptom: a Select or
  Popover inside a Dialog or Sheet shows nothing on device; on web it sits outside the
  `aria-modal` dialog and its focus trap, and one Escape closes both layers because Radix
  acts on `keydown` and React Native Web on `keyup`. Cause: the content portals to the
  app-root `PortalHost`, under the native Modal window. Fix: nested content reads
  `useOverlayPortalTarget()` and registers with `useNestedOverlay()` so back and Escape
  close it before the host.
- **Name every overlay by its title.** React Native Web's `Modal` is the `role="dialog"`
  element and has no name of its own, so a screen reader announces only "dialog". A title
  component inside the host calls `useOverlayTitleId()` and renders with that `nativeID`;
  the host points `aria-labelledby` at it only while it is mounted. An overlay that renders
  its title in the same component as the host (the pickers, `ConfirmActionSheet`) passes
  `label` instead, because the hook cannot see a host its own component renders. An
  overlay with no title is named another way: the menus by their trigger
  (`aria-labelledby` its `nativeID`, or the content's `label`), and `DrawerMenu` by its
  `label`, "Menu" by default. Radix draws the web dialog for `Popover` and the Select
  listbox with no `aria-*`, so their `.web.tsx` content names it through
  `lib/radix-content-name`.
- **Only the active web modal has `aria-modal`.** React Native Web removes the `dialog`
  role from covered modals. The modal ref removes their `aria-modal` attribute too, and
  restores it when the dialog becomes active again. Gate: `e2e/overlays.spec.ts`.
- **An overlay with a dim backdrop animates the backdrop and the panel separately**
  through `useOverlayPresence`, with `animationType="none"` on the host. A `slide` Modal
  moves the dim layer up with the panel.
- **`Escape` does nothing while a modal animates in.** React Native Web arms the handler
  from `onShow`, which fires when the entry animation ends. Tests wait for animations to
  settle.
- **A virtualized list's later rows can be missing from the iOS accessibility tree.**
  Symptom: VoiceOver and Maestro reach a `DrawerMenu`'s first eight entries and none
  after, though all are drawn. Cause: rows past `initialNumToRender` mount in a later
  batch, which iOS does not add to the accessibility tree until the list scrolls. Fix: a
  short list renders every row up front (`initialNumToRender` = rows, counting section
  headers and footers). RNTL renders the same first batch, so a test that queries the
  last row catches it.
- **Never a caret without a keyboard.** Symptom: after a `Sheet` closes, the field that
  was focused before it opened shows its caret and focus ring but no keyboard, and typing
  still goes into it. Cause: the Modal's window takes the keyboard, and iOS hands focus
  back to the field noted when the Modal was presented; blurring it as the Modal mounts
  is too late. Fix: `OverlayHost` holds the Modal back one frame while it blurs the field
  behind it (`useReleaseFocusBehind`), and closes the keyboard as the overlay starts to
  close. A sheet or dialog opened mid-form that should hand the field back passes
  `returnFocus`: the host focuses the released field once the overlay has gone, which
  brings the keyboard. Portal overlays (`Select`'s web listbox, `Popover`) close the
  keyboard on open. Gate: `lib/keyboard-lift.test.tsx` and the Maestro flows
  `focus-after-overlay`, which fails without the hold, and `return-focus`.
- **A toast raised in a form's `onSave` waits for the modal to leave.** Symptom: the app
  calls `router.back()` and then `toast()` before `onSave` resolves, so the toast enters
  while the modal slides away. Fix: `FormModalRoute` takes a hold (`lib/toast-hold`) when
  Save starts and releases it on unmount, on a failed save, or a second after a save the
  route stayed open for; `ToastProvider` queues toasts while any hold is active. Gate:
  `packages/ui/src/expo-router.test.tsx`; the timing against the iOS modal shows only on a
  device.
- **`ToastContainer` finds the bottom bars by where they are, not by what they are.** A
  bar reports itself (`lib/bottom-chrome`) only when `measureInWindow` puts its bottom
  within the home indicator's inset of the window's bottom edge, so a `BottomNav` inside a
  card does not count. A Chat composer can also sit directly above a reported bottom bar
  or the keyboard. Chrome is measured on layout, so a bar that moves without a layout
  change, as inside a scroll view, keeps its first answer. Jest's `measureInWindow` never
  calls back, so `components/toast/toast.test.tsx` gives it an implementation to test
  placement.
