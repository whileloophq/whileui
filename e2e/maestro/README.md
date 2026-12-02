# Native flows

Maestro drives a built app through the platform accessibility hierarchy, the same tree
VoiceOver and TalkBack read. A flow belongs here only when no cheaper layer can see the
defect (`docs/architecture.md` > Evidence model).

## What only this layer proves

- **Accessibility containment, on iOS.** `isAccessibilityElement` collapses descendants
  out of the accessibility tree, so a button inside an over-accessible panel is not there
  at all. Android groups children for TalkBack but keeps every node in the UIAutomator
  tree, so the same flow passes there either way: run the iOS flow when you change an
  overlay container. `overlay-reachability.yaml` opens every overlay family and asserts
  that each control inside is its own element.
- **The OS keyboard.**
  - `keyboard-dock.yaml`: the dock `KeyboardAwareScreen` keeps above the keyboard.
  - `keyboard-orientation.yaml`: the same in landscape; the showcase orientation must be
    `default`.
  - `otp.yaml`: code entry.
  - `autocomplete-keyboard.yaml`: taps the lowest suggestion with the keyboard up, which
    lands on a key if the list opened under it.
  - `sheet-keyboard.yaml`: types in a half- and a full-height sheet, then taps each footer
    button with the keyboard up.
  - `textarea-growth.yaml`: adds lines, then taps the field after the last one.
  - `focus-chain.yaml`: moves through a form with Return.
  - `focus-after-overlay.yaml`: types after a sheet closes, which must reach nothing.
  - `return-focus.yaml`: a sheet with `returnFocus` brings the keyboard back to the field
    it was opened from.
- **Android hardware back** dismissing the topmost overlay.
- **`RefreshControl`**, which React Native Web does not implement.

Two traps when judging a keyboard flow:

- `assertVisible` passes for a field the keyboard covers, because the keyboard is another
  window and the field is still in the hierarchy. Judge by a `takeScreenshot` that shows
  the keyboard.
- With the simulator's hardware keyboard connected, no software keyboard appears. Turn it
  off under I/O > Keyboard > Toggle Software Keyboard.

`overlay-reachability.yaml` and `alert-dialog.yaml` clear the app's state, which makes a
debug build forget its Metro address, so run them last (`docs/guidelines/devices.md`).

## Running

The flows run against a built app on a booted simulator or emulator, not against Metro.

```bash
cd apps/showcase/catalog && bunx expo run:ios   # or run:android
bun run test:native                             # every flow, iOS then Android
maestro --platform ios test e2e/maestro         # one platform
```

Largest system text is not part of the suite, because it changes the device for every
later flow. Run it on its own, then put the size back:

```bash
# iOS simulator; the default content size is large.
xcrun simctl ui booted content_size accessibility-extra-extra-extra-large
maestro test e2e/maestro/keyboard-dock.yaml
xcrun simctl ui booted content_size large

# Android emulator
adb shell settings put system font_scale 1.3
maestro --platform android test e2e/maestro/keyboard-dock.yaml
adb shell settings put system font_scale 1.0
```

## Requirements

- **Android:** the SDK, an AVD and JDK 17 or later.
- **iOS:** the Xcode version React Native 0.88 requires for `pod install`.

`expo prebuild` generates the native projects, which are gitignored; the showcase stays a
managed Expo app.

## Writing a flow

Assert what a user or a screen reader can perceive: visible text, labels, reachability.
A flow that passes whether or not the fix is present reports coverage that does not
exist, so revert the fix once and watch the flow fail.
