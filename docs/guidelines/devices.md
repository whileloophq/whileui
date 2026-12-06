# Devices

Emulator storage, stale Android bundles, release packaging, and Maestro's timing traps.

**Gate:** the Maestro flows in `e2e/maestro/` against a release build; none of this is
visible to the unit or browser layers.

- **Native projects are generated, not tracked.** `ios` and `android` in each app under
  `apps/` come from `expo prebuild` and are gitignored. Never hand-edit them.
- **`pod install` needs a UTF-8 locale.** Symptom: "Unicode Normalization not appropriate
  for ASCII-8BIT". Run `expo run:ios` with `LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8`.
- **The agent bridge needs a debug build loading from Metro.** A release build embeds its
  bundle and has no dev server to join, and a debug binary older than a native dependency
  shows "native component is not registered". Build a fresh debug app with
  `expo run:<platform> --no-bundler` against the Metro you started.
- **Delete `ios/Pods` when switching an iOS app between release and debug builds.**
  Symptom: the debug build fails to link (`Sealable::Sealable()` undefined) or crashes at
  launch (a missing Hermes `CDPDebugAPI` symbol, or a segfault in `Props::Props`). Cause:
  the prebuilt frameworks switch flavour through `.last_build_configuration` markers in
  `ios/Pods`, and a marker can name the other flavour from the one on disk. Delete
  `ios/Pods` and rerun `expo run:ios`; patching one framework at a time moves the mismatch
  to the next.
- **Clear the generated bundle before an Android release build after a library-only
  change.** Symptom: the build reports success and ships the previous JavaScript bundle;
  `touch`ing an app file does not help. Cause: Gradle's `createBundleReleaseJsAndAssets`
  tracks only the app directory. Delete
  the app's `android/app/build/generated/assets/react` before building, and
  confirm the task did not report `UP-TO-DATE`.
- **Use one `adb`.** Symptom: the emulator shows `offline` partway through a Maestro run.
  Cause: two `adb` versions on `PATH` each restart a server of their own. Put
  `$ANDROID_HOME/platform-tools` first on `PATH`, export `ANDROID_HOME`,
  `adb kill-server`, and use only that one.
- **An emulator with a near-full data partition refuses release installs.** Symptom:
  "Requested internal only, but not enough space". Lower the low-storage threshold:
  `adb shell settings put global sys_storage_threshold_percentage 1` and
  `sys_storage_threshold_max_bytes 52428800`, then install, or give the AVD more storage.
- **ANR dialogs block Maestro.** Symptom: launcher or System UI "not responding" dialogs
  cover the app on a loaded emulator. Dismiss them with `adb shell input tap` and rerun
  one flow at a time.
- **An image's extension must match its encoding.** Expo's JS export accepts JPEG data
  named `.png`; AAPT rejects it during `assembleRelease`. Asset-change evidence includes a
  native release build.
- **End Maestro swipes above the bottom 5% of an iPhone screen.** iOS's home-indicator
  zone takes it, and the app sees a drag that went nowhere; `e2e/maestro/sheet-drag.yaml`
  ends every pull at 92%. Find a sheet's edge from a screenshot before swiping from it: a
  swipe that starts on the backdrop does nothing, since the backdrop is tap-only.
- **`launchApp: clearState: true` forgets which Metro a debug build loads from.** The
  app then asks the default port, 8081, and with another app's Metro there it runs that
  app's bundle and every later flow fails on the first screen. Run such flows last, or
  write the address back:
  `xcrun simctl spawn booted defaults write <bundle id> RCT_jsLocation localhost:<port>`.
- **A Maestro flow that sees only the home screen may be a SpringBoard crash, not the app.**
  Symptom: a flow fails to find text while the app is still running and the agent bridge
  still answers. Cause: SpringBoard can crash in `XCTAutomationSupport` when a Maestro
  session ends and restart on the home screen. Check `~/Library/Logs/DiagnosticReports`
  for a `SpringBoard-*.ips`, then rerun.
- **iOS shows a one-time "slide to type" card over the keyboard** the first time a flow
  types in a fresh simulator. Tap Continue once.
- **Scroll to text, not to an id, in Maestro.** Scrolling to an id often stops short.
- **On Android, scroll to something below the element you will tap.** Symptom:
  `scrollUntilVisible` passes, then the tap finds nothing. Cause: UIAutomator counts a
  view a few pixels into the screen as visible, so the field under it is still off screen.
- **Wait for a new screen before the first tap.** A tap on a screen that has just
  appeared can be lost. Wait for the target with `extendedWaitUntil` first.
- **After a stack pops, wait for the animation.** Until it ends the outgoing screen is
  still mounted, and a label both screens show matches the one leaving. Put
  `waitForAnimationToEnd` before the tap.
- **Releasing a long press fires the press.** A `Pressable` with `onPress` and no
  `onLongPress` runs `onPress` on release, so `longPressOn` navigates. Hold with it only
  where the next step expects that.
- **A field for a name, a code or a handle turns off autocorrect and spell-check.**
  Symptom: a flow types "Ama Mensah", taps the field again, types " Jr", and "Mensah" is
  gone. Cause: a tap beside a word iOS does not know selects it to offer replacements, so
  the next keystroke replaces it. Set `autoCorrect={false}` and `spellCheck={false}`.
- **Do not centre a scroll on a page with a sticky header.** Symptom: `scrollUntilVisible`
  with `centerElement` leaves the element under the header, still counted as visible, and
  the tap lands on the header. Leave centring off.
- **An empty multiline field on iOS is named by its label, then its placeholder.** Find it
  with `'Label.*'`; once it holds text, its text is its value and matches on its own.
- **A pressable row is one element, named by all its text.** "Jordan" does not match a
  row named "Jordan, Flat 3B, 12 March"; select it with a regex such as `'Jordan.*'`.
- **An emulator renders in software**, so its frame numbers describe the emulator, not
  the app. Performance claims need a release build on a phone.
