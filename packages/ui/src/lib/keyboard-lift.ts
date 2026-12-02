import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Dimensions,
  Keyboard,
  Platform,
  TextInput,
  type HostInstance,
  type KeyboardEvent,
  type ViewInstance,
} from 'react-native';
import {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useMotionPolicy } from './motion-policy';

/**
 * Close to the curve iOS moves its keyboard on, which its events name only as
 * `keyboard`: a private curve no public API exposes.
 */
const KEYBOARD_EASING = Easing.bezier(0.17, 0.59, 0.4, 0.77);

/** Where the keyboard is going, and over how many milliseconds. */
export interface KeyboardMove {
  /** The keyboard's height above the bottom of the screen once it is there; 0 when hidden. */
  height: number;
  /** 0 to jump there at once. */
  duration: number;
}

/**
 * Reads a keyboard event into the move a surface above the keyboard makes with it, by the
 * keyboard's full height above the bottom of the screen. iOS
 * says how long its keyboard takes, and the surface takes as long; Android says only
 * once the keyboard is there, so the surface follows over `fallbackDuration`. With
 * motion reduced or off, the surface jumps.
 */
export function keyboardMove(
  event: KeyboardEvent | undefined,
  shown: boolean,
  {
    fallbackDuration,
    animate,
    screenHeight,
  }: { fallbackDuration: number; animate: boolean; screenHeight: number }
): KeyboardMove {
  // Android reports the keyboard's height less the navigation bar it covers, while a
  // surface drawn edge to edge reaches the bottom of the screen: from the keyboard's top
  // edge, the whole of it. iOS reports both the same.
  const { height: reported, screenY } = event?.endCoordinates ?? { height: 0, screenY: 0 };
  const fromTop = screenY > 0 ? screenHeight - screenY : 0;
  const height = shown && event ? Math.max(0, reported, fromTop) : 0;
  if (!animate) return { height, duration: 0 };
  const duration = event?.duration && event.duration > 0 ? event.duration : fallbackDuration;
  return { height, duration };
}

/**
 * What a surface that lifts itself above the keyboard tells the scroll views inside it.
 * They stop avoiding the keyboard themselves, which would count it twice, and register a
 * reveal the surface runs on the focused field once it has finished moving.
 */
export interface KeyboardAvoider {
  register: (reveal: (node: ViewInstance) => void) => () => void;
}

export const KeyboardAvoiderContext = createContext<KeyboardAvoider | null>(null);

/** The surface around this component that already lifts it above the keyboard, if any. */
export function useKeyboardAvoider(): KeyboardAvoider | null {
  return useContext(KeyboardAvoiderContext);
}

/**
 * The keyboard's height as a shared value that moves with the keyboard, for a surface that
 * lifts itself above it: the panel of a sheet, the column a dialog centres in. It moves
 * on the keyboard's own duration where the platform gives one, and jumps when motion is
 * reduced. `onSettled` runs once the surface has arrived and laid out, which is when the
 * focused field can be measured where it now is.
 *
 * Every update is one animation on the UI thread; nothing here re-renders per frame.
 */
export function useKeyboardLift({
  enabled,
  onSettled,
}: {
  enabled: boolean;
  onSettled?: () => void;
}): SharedValue<number> {
  const motion = useMotionPolicy();
  const animate = motion.animationsEnabled && !motion.reduceMotion;
  const fallbackDuration = motion.durations.normal;
  const lift = useSharedValue(0);
  const settledRef = useRef(onSettled);
  useEffect(() => {
    settledRef.current = onSettled;
  });
  // Two frames: one for the last animated value to reach the layout, one for the layout to
  // reach the views a measurement reads.
  const settle = useCallback(() => {
    requestAnimationFrame(() => requestAnimationFrame(() => settledRef.current?.()));
  }, []);

  useEffect(() => {
    if (!enabled || Platform.OS === 'web') return;
    const move = (event: KeyboardEvent | undefined, shown: boolean) => {
      const next = keyboardMove(event, shown, {
        fallbackDuration,
        animate,
        screenHeight: Dimensions.get('screen').height,
      });
      if (next.duration === 0) {
        lift.set(next.height);
        settle();
        return;
      }
      lift.set(
        withTiming(next.height, { duration: next.duration, easing: KEYBOARD_EASING }, (done) => {
          'worklet';
          if (done) scheduleOnRN(settle);
        })
      );
    };
    // A keyboard already up when the surface opens is where the surface starts.
    if (Keyboard.isVisible()) lift.set(Keyboard.metrics()?.height ?? 0);
    const ios = Platform.OS === 'ios';
    const shown = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', (event) =>
      move(event, true)
    );
    const hidden = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', (event) =>
      move(event, false)
    );
    return () => {
      shown.remove();
      hidden.remove();
      lift.set(0);
    };
  }, [enabled, animate, fallbackDuration, lift, settle]);

  return lift;
}

/**
 * Bottom padding that keeps a view's content above the keyboard: the keyboard's height less
 * the screen below the view, measured in the window. React Native's `KeyboardAvoidingView`
 * compares its position in its parent with the keyboard's on screen, so under a header it
 * falls short by the header's height. Put `ref` and `onLayout` on the view, add `style`.
 */
export function useKeyboardClearance({
  enabled,
  extra = 0,
  onSettled,
}: {
  enabled: boolean;
  /** Added while the keyboard is up, for a bar of the app's own over the view's bottom. */
  extra?: number;
  onSettled?: () => void;
}): {
  ref: React.RefObject<ViewInstance | null>;
  onLayout: () => void;
  style: ReturnType<typeof useAnimatedStyle>;
} {
  const ref = useRef<ViewInstance>(null);
  const [below, setBelow] = useState(0);
  const onLayout = useCallback(() => {
    ref.current?.measureInWindow((_x, y, _width, height) =>
      setBelow(Math.max(0, Dimensions.get('screen').height - (y + height)))
    );
  }, []);
  const lift = useKeyboardLift({ enabled, onSettled });
  const style = useAnimatedStyle(() => ({
    paddingBottom: lift.value > 0 ? Math.max(0, lift.value - below) + extra : 0,
  }));
  return { ref, onLayout, style };
}

/**
 * For a surface that lifts itself above the keyboard: the lift, and the avoider to provide
 * to its content through `KeyboardAvoiderContext`. Once the surface has arrived, the
 * focused field is revealed in whichever registered scroll view holds it.
 */
export function useKeyboardAvoidingSurface(enabled: boolean): {
  lift: SharedValue<number>;
  avoider: KeyboardAvoider;
} {
  const reveals = useRef(new Set<(node: ViewInstance) => void>());
  const avoider = useMemo<KeyboardAvoider>(
    () => ({
      register: (reveal) => {
        reveals.current.add(reveal);
        return () => {
          reveals.current.delete(reveal);
        };
      },
    }),
    []
  );
  const revealFocused = useCallback(() => {
    const field = focusedField();
    if (field) reveals.current.forEach((reveal) => reveal(field));
  }, []);
  const lift = useKeyboardLift({ enabled, onSettled: revealFocused });
  return { lift, avoider };
}

/**
 * The native text field that has focus now, if any. Always null on the web, where the
 * browser owns focus, the keyboard, and giving focus back after a dialog.
 */
export function focusedField(): HostInstance | null {
  if (Platform.OS === 'web') return null;
  return TextInput.State.currentlyFocusedInput() ?? null;
}

/**
 * A bottom panel's padding below its content and its height limits while the keyboard is
 * `lift` points tall. The panel keeps its content's size and rises by the part of the
 * keyboard that its own bottom padding does not already cover, and never past `topLimit`,
 * so a header stays on screen and the content scrolls instead. Its floor rises with it: a
 * panel held at its floor would otherwise give the padding its content's room. A panel
 * that fills the screen (`ceiling` null) keeps its top where it is and gives up height at
 * the bottom.
 */
export function liftedPanelFrame({
  lift,
  bottomPadding,
  ceiling,
  floor,
  topLimit,
}: {
  lift: number;
  bottomPadding: number;
  ceiling: number | null;
  floor: number;
  topLimit: number;
}): { paddingBottom: number; maxHeight?: number; minHeight?: number } {
  'worklet';
  const raise = Math.max(0, lift - bottomPadding);
  const paddingBottom = bottomPadding + raise;
  if (ceiling === null) return { paddingBottom };
  return {
    paddingBottom,
    maxHeight: Math.min(ceiling + raise, topLimit),
    minHeight: Math.min(floor + raise, topLimit),
  };
}
