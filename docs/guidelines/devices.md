# Devices

Emulator storage, stale Android bundles, release packaging, and Maestro's timing traps.

**Gate:** the Maestro flows in `e2e/maestro/` against a release build; none of this is
visible to the unit or browser layers.

- **Native projects are generated, not tracked.** `apps/showcase/*/ios` and `android`
  come from `expo prebuild` and are gitignored. Never hand-edit them.
- **`pod install` needs a UTF-8 locale.** Symptom: it fails with "Unicode Normalization
  not appropriate for ASCII-8BIT" when the shell has none. Run `expo run:ios` with `LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8`.
- **The agent bridge needs a debug build loading from Metro.** A release build embeds its
  bundle and has no dev server to join, and a debug binary older than a native dependency
  shows "native component is not registered". Build a fresh debug app with
  `expo run:<platform> --no-bundler` against the Metro you started.
- **Delete `ios/Pods` when switching an iOS app between release and debug builds.**
  Symptom: the debug build fails to link (`Sealable::Sealable()` undefined) or crashes at
  launch (a missing Hermes `CDPDebugAPI` symbol, or a segfault in `Props::Props`). The
  prebuilt React core, Hermes and
  dependency frameworks switch flavour through `.last_build_configuration` markers in
  `ios/Pods`, and a marker can name the other flavour from the one on disk. Delete
  `ios/Pods` (generated) and rerun `expo run:ios`; patching one framework at a time moves
  the mismatch to the next.
- **Clear the generated bundle before an Android release build after a library-only
  change.** Symptom: the build keeps a stale JavaScript bundle. Gradle's `createBundleReleaseJsAndAssets` tracks the app directory by
  content, so `expo run:android --variant release` after a library-only edit reports
  success and ships the previous bundle; `touch`ing an app file does not help. Delete
  `apps/showcase/<app>/android/app/build/generated/assets/react` before building, and
  confirm the task did not report `UP-TO-DATE`.
- **Use one `adb`.** Symptom: the emulator shows `offline` partway through a Maestro run.
  Cause: two `adb` versions on `PATH` each restart a server of their own version. Put `$ANDROID_HOME/platform-tools` first on
  `PATH`, export `ANDROID_HOME`, `adb kill-server`, and use only that one.
- **An emulator with a near-full data partition refuses release installs.** Symptom:
  "Requested internal only, but not enough space", because Android refuses installs below
  its low-storage threshold. Lower it:
  `adb shell settings put global sys_storage_threshold_percentage 1` and
  `sys_storage_threshold_max_bytes 52428800`, then install, or give the AVD more storage.
- **ANR dialogs block Maestro.** Symptom: launcher or System UI "not responding" dialogs
  cover the app on a loaded emulator. Dismiss them with `adb shell input tap` and rerun
  one flow at a time.
- **Android release packaging validates an image's bytes against its extension.** Expo's
  JS export accepts JPEG data named `.png`; AAPT rejects it during `assembleRelease`. Keep
  the extension aligned with the encoding, and include a native release build in
  asset-change evidence.
- **End Maestro swipes above the bottom 5% of an iPhone screen.**
  iOS's home-indicator zone takes it, and the app sees a drag that went nowhere.
  `e2e/maestro/sheet-drag.yaml` ends every pull at 92%. Find a sheet's edge from a
  screenshot first: a half-height sheet's top sits near 61% of the screen, so a swipe from
  56% lands on the backdrop, which is tap-only by design.
- **`launchApp: clearState: true` forgets which Metro a debug build loads from.** The
  address lives in the app's own defaults, so after a flow that clears state the app asks
  the default port, 8081. With another app's Metro there, it runs that app's bundle and
  every later flow fails on the first screen. Run such flows last, or write the address
  back: `xcrun simctl spawn booted defaults write <bundle id> RCT_jsLocation localhost:<port>`.
- **iOS shows a one-time "slide to type" card over the keyboard** the first time a flow
  types in a fresh simulator. It covers the lower half of the screen; tap Continue once.
- **Scroll to text, not to an id, in Maestro.** Scrolling to an id often stops short; the
  sheet flows scroll to the button by its text.
- **Wait for a new screen before the first tap.** A tap on a screen that has just
  appeared can be lost: right after a sign-in lands, a tab tapped at once does not switch.
  Wait for the target with
  `extendedWaitUntil` before the first tap on a new screen.
- **After a stack pops, wait for the animation.** Until it ends the outgoing screen is
  still mounted, and a label both screens show matches the one leaving: the tap goes
  nowhere. Put `waitForAnimationToEnd` before the tap.
- **Releasing a long press fires the press.** A `Pressable` with `onPress` and no
  `onLongPress` runs `onPress` on release, so `longPressOn` navigates. Hold with it only
  where the next step expects that.
- **A pressable row is one element, named by all its text.** "Jordan" does not match a
  row named "Jordan, Flat 3B, 12 March"; select it with a regex such as `'Jordan.*'`.
- **An emulator renders in software**, so its frame numbers describe the emulator, not
  the app. Performance claims need a release build on a phone.
