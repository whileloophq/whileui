import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Platform, type LayoutChangeEvent } from 'react-native';
import {
  useExclusiveGestures,
  usePanGesture,
  useTapGesture,
  type ComposedGesture,
} from 'react-native-gesture-handler';
import { Easing, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { parseAgentNumber, useAgentControl } from '../lib/agent-control';
import { useMotionPolicy } from '../lib/motion-policy';

export interface UseSliderProps {
  /** Every thumb's value, supplied by the caller: one for a slider, two for a range. */
  value?: readonly number[];
  /** Every thumb's value at first, in uncontrolled mode. @default [min] */
  defaultValue?: readonly number[];
  /** Called while a thumb moves, each time it lands on a new step. */
  onValueChange?: (value: number[]) => void;
  /** Called once a drag, tap, key press or agent step has finished moving a thumb. */
  onValueCommit?: (value: number[]) => void;
  /** @default 0 */
  min?: number;
  /** @default 100 */
  max?: number;
  /** The distance between values a thumb can rest on. @default 1 */
  step?: number;
  /** Refuses touches, keys and agent steps. @default false */
  disabled?: boolean;
  /** Names the slider for screen readers and agents. */
  label: string;
  /** Names each thumb of a range, such as "Minimum price". Defaults to `label`. */
  thumbLabels?: readonly string[];
  /** How a value is spoken and shown, such as a currency. @default String */
  formatValue?: (value: number) => string;
}

export interface SliderThumbProps {
  accessible: true;
  accessibilityRole: 'adjustable';
  'aria-label': string;
  'aria-valuemin': number;
  'aria-valuemax': number;
  'aria-valuenow': number;
  'aria-valuetext': string;
  'aria-disabled'?: boolean;
  accessibilityActions: { name: 'increment' | 'decrement' }[];
  onAccessibilityAction: (event: { nativeEvent: { actionName: string } }) => void;
  tabIndex?: 0 | -1;
  onKeyDown?: (event: { nativeEvent: { key: string }; preventDefault(): void }) => void;
}

export interface Slider {
  /** Every thumb's value as rendered. */
  values: number[];
  /**
   * Every thumb's position from 0 to 1 along the track, on the UI thread: it follows a
   * finger without a render. Position thumbs and fills from it with `useAnimatedStyle`.
   */
  fractions: SharedValue<number[]>;
  /** Put on the track with a `GestureDetector`: drag a thumb, or tap to move the nearest. */
  trackGesture: ComposedGesture;
  /** Put on the track: its width turns a touch into a value. */
  onTrackLayout: (event: LayoutChangeEvent) => void;
  /** Spread on each thumb's `View`: the adjustable role, its value, and its keys. */
  getThumbProps: (index: number) => SliderThumbProps;
}

/** The decimal places `value` is written with, `1e-7` and `1.5e-7` included. */
function decimalsOf(value: number) {
  const [mantissa = '', exponent = '0'] = String(value).split('e');
  const fraction = mantissa.split('.')[1]?.length ?? 0;
  return Math.max(0, fraction - Number(exponent));
}

// Keys on the web, as the WAI-ARIA slider pattern asks: arrows a step, Page keys a tenth.
const KEY_STEPS: Record<string, number> = {
  ArrowRight: 1,
  ArrowUp: 1,
  ArrowLeft: -1,
  ArrowDown: -1,
};

/**
 * Slider behavior, one thumb or a range: spread `getThumbProps(i)` on each thumb, put
 * `trackGesture` and `onTrackLayout` on the track, and draw everything from `fractions`.
 * It supplies dragging and tapping, keys on the web, the adjustable role for screen
 * readers, and the agent registration. An agent's value is rounded to the step, as a drag
 * rounds it, and its thumb glides there, so a person sees what changed.
 */
export function useSlider({
  value,
  defaultValue,
  onValueChange,
  onValueCommit,
  min = 0,
  max = 100,
  step = 1,
  disabled = false,
  label,
  thumbLabels,
  formatValue = String,
}: UseSliderProps): Slider {
  const [internal, setInternal] = useState<number[]>(() => [...(defaultValue ?? [min])]);
  const values = value ? [...value] : internal;
  const span = max - min;
  // The grid runs from `min` by `step` and ends at `max`, so a value has the places of all
  // three: 1.5 on a grid from 0.5 by 1 must not round to 2.
  const places = Math.max(decimalsOf(min), decimalsOf(step), decimalsOf(max));
  // The last whole step, below `max` where the steps fall short of it: 9 on 0 to 10 by 3.
  // `max` is on the grid too, as the slider pattern's End key asks; whole steps alone would
  // leave it out of reach.
  const lastStep = min + Math.floor(span / step + 1e-9) * step;
  const pastLastStep = Number(lastStep.toFixed(places)) < max;

  const snap = (input: number) => {
    'worklet';
    const stepped = Math.min(
      lastStep,
      Math.max(min, Math.round((input - min) / step) * step + min)
    );
    const nearest = Math.abs(max - input) < Math.abs(input - stepped) ? max : stepped;
    return Number(nearest.toFixed(places));
  };
  const toFraction = (input: number) => {
    'worklet';
    return span === 0 ? 0 : (input - min) / span;
  };

  const width = useSharedValue(0);
  const fractions = useSharedValue(values.map(toFraction));
  const dragging = useSharedValue(-1);
  const moved = useSharedValue(false);
  const motion = useMotionPolicy();
  // The values an agent's step asked for, which glide in rather than jump, as a hand moves
  // a thumb. Any other change of value jumps.
  const glideTo = useRef<string | undefined>(undefined);

  // Handlers run after the render that made them; they read the latest values here.
  const latest = useRef({ values, value, onValueChange, onValueCommit });
  useLayoutEffect(() => {
    latest.current = { values, value, onValueChange, onValueCommit };
  });

  // The rendered values place the thumbs, except while a finger holds one. Each release
  // counts too: an owner that refused or clamped the drag may hold the value it had, and
  // the thumb has to come back from where the finger let go.
  const key = values.join(',');
  const [releases, setReleases] = useState(0);
  useEffect(() => {
    const gliding = glideTo.current === key && motion.animationsEnabled;
    glideTo.current = undefined;
    if (dragging.get() !== -1) return;
    const target = key.split(',').map((v) => toFraction(Number(v)));
    fractions.set(
      gliding
        ? withTiming(target, {
            duration: motion.durations.normal,
            easing: Easing.out(Easing.cubic),
            // The policy's choice, which holds over the system setting either way.
            reduceMotion: motion.reanimatedReduceMotion,
          })
        : target
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` stands for the values
  }, [key, releases]);

  /** Moves thumb `index` to `next`, kept between its neighbours, as a person moves it. */
  function place(index: number, next: number, commit: boolean) {
    glideTo.current = undefined;
    const current = latest.current;
    const lower = index > 0 ? current.values[index - 1]! : min;
    const upper = index < current.values.length - 1 ? current.values[index + 1]! : max;
    const kept = Math.min(upper, Math.max(lower, snap(next)));
    const updated = [...current.values];
    const changed = updated[index] !== kept;
    updated[index] = kept;
    if (changed) {
      latest.current = { ...current, values: updated };
      if (current.value === undefined) setInternal(updated);
      current.onValueChange?.(updated);
    }
    if (commit) current.onValueCommit?.(latest.current.values);
  }

  function release() {
    setReleases((count) => count + 1);
    latest.current.onValueCommit?.(latest.current.values);
  }

  const nearest = (fraction: number) => {
    'worklet';
    const positions = fractions.get();
    let best = 0;
    positions.forEach((position, index) => {
      // Ties go to the later thumb, so a range's thumbs can be pulled apart from the top.
      if (Math.abs(position - fraction) <= Math.abs(positions[best]! - fraction)) best = index;
    });
    return best;
  };
  const fractionAt = (x: number) => {
    'worklet';
    return width.get() === 0 ? 0 : Math.min(1, Math.max(0, x / width.get()));
  };

  const pan = usePanGesture({
    enabled: !disabled,
    // Sideways only, so a vertical swipe across the slider still scrolls the screen.
    activeOffsetX: [-4, 4],
    failOffsetY: [-8, 8],
    onBegin: (event) => {
      'worklet';
      dragging.set(nearest(fractionAt(event.x)));
      moved.set(false);
    },
    onUpdate: (event) => {
      'worklet';
      const index = dragging.get();
      if (index < 0) return;
      const positions = fractions.get();
      const lower = index > 0 ? positions[index - 1]! : 0;
      const upper = index < positions.length - 1 ? positions[index + 1]! : 1;
      const next = snap(min + fractionAt(event.x) * span);
      const fraction = Math.min(upper, Math.max(lower, toFraction(next)));
      if (fraction === positions[index]) return;
      const updated = [...positions];
      updated[index] = fraction;
      fractions.set(updated);
      moved.set(true);
      scheduleOnRN(place, index, min + fraction * span, false);
    },
    onFinalize: () => {
      'worklet';
      dragging.set(-1);
      if (moved.get()) scheduleOnRN(release);
    },
  });

  const tap = useTapGesture({
    enabled: !disabled,
    onDeactivate: (event) => {
      'worklet';
      if (event.canceled) return;
      const fraction = fractionAt(event.x);
      scheduleOnRN(place, nearest(fraction), min + fraction * span, true);
    },
  });

  const trackGesture = useExclusiveGestures(pan, tap);

  const onTrackLayout = (event: LayoutChangeEvent) => {
    width.set(event.nativeEvent.layout.width);
  };

  const bigStep = Math.max(1, Math.round(span / step / 10));
  function nudge(index: number, steps: number) {
    if (disabled) return;
    const current = latest.current.values[index]!;
    // From `max` past the last whole step, a step down lands on that step.
    const from = current === max && pastLastStep ? lastStep + step : current;
    place(index, from + steps * step, true);
  }

  useAgentControl({
    kind: 'slider',
    label,
    read: () => ({
      value: values.length === 1 ? values[0] : values,
      text: values.map(formatValue).join(' – '),
      min,
      max,
      step,
      ...(disabled ? { disabled: true } : null),
    }),
    actions: {
      set: (...args) => {
        const takes =
          values.length === 1
            ? `a value from ${min} to ${max}, rounded to steps of ${step}`
            : `${values.length} values from ${min} to ${max}, rounded to steps of ${step}, lowest first`;
        if (disabled) throw new Error(`"${label}" is disabled.`);
        const asked = args.map(parseAgentNumber);
        const fits = (input: number) => Number.isFinite(input) && input >= min && input <= max;
        if (asked.length !== values.length || !asked.every(fits)) {
          throw new Error(`"${label}" takes ${takes}.`);
        }
        // Rounded to the step, as a drag rounds it, then checked for order.
        const next = asked.map(snap);
        if (!next.every((input, index) => index === 0 || input >= next[index - 1]!)) {
          throw new Error(`"${label}" takes ${takes}.`);
        }
        const to = next.join(',');
        // Rounded to where the thumb is already, as a drag that small would leave it.
        if (to === key) return 'unchanged';
        glideTo.current = to;
        latest.current = { ...latest.current, values: next };
        if (value === undefined) setInternal(next);
        onValueChange?.(next);
        onValueCommit?.(next);
      },
    },
  });

  function getThumbProps(index: number): SliderThumbProps {
    const now = values[index] ?? min;
    const onKeyDown: SliderThumbProps['onKeyDown'] = (event) => {
      const keyName = event.nativeEvent.key;
      const steps = KEY_STEPS[keyName];
      if (steps !== undefined) nudge(index, steps);
      else if (keyName === 'PageUp') nudge(index, bigStep);
      else if (keyName === 'PageDown') nudge(index, -bigStep);
      else if (keyName === 'Home') place(index, min, true);
      else if (keyName === 'End') place(index, max, true);
      else return;
      event.preventDefault();
    };
    return {
      accessible: true,
      accessibilityRole: 'adjustable',
      'aria-label': thumbLabels?.[index] ?? label,
      'aria-valuemin': min,
      'aria-valuemax': max,
      'aria-valuenow': now,
      'aria-valuetext': formatValue(now),
      ...(disabled ? { 'aria-disabled': true } : null),
      accessibilityActions: [{ name: 'increment' }, { name: 'decrement' }],
      onAccessibilityAction: (event) =>
        nudge(index, event.nativeEvent.actionName === 'increment' ? 1 : -1),
      ...(Platform.OS === 'web' ? { tabIndex: disabled ? -1 : 0, onKeyDown } : null),
    };
  }

  return { values, fractions, trackGesture, onTrackLayout, getThumbProps };
}
