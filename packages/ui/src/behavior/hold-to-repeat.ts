import { useEffect, useLayoutEffect, useRef } from 'react';

/** How long a press is held before it repeats, then how often, then how often once held long. */
const DELAY_MS = 400;
const INTERVAL_MS = 90;
const FAST_INTERVAL_MS = 40;
/** Repeats before it speeds up: about a second of holding. */
const FAST_AFTER = 10;

export interface UseHoldToRepeatProps {
  /** One step, such as adding one; called once per press, and over and over while held. */
  onStep: () => void;
  /** Stops a hold under way and refuses new ones, as at a bound. @default false */
  disabled?: boolean;
}

/** Spread on a `Pressable`. */
export interface HoldToRepeatProps {
  onPressIn: () => void;
  onPressOut: () => void;
  onPress: () => void;
}

/**
 * Experimental. A press that steps once, and keeps stepping while held, faster after about
 * a second: a stepper's plus and minus. Spread the result on a `Pressable`. It stops when
 * `disabled` turns true, as at a bound, since a control disabled mid-press may never hear
 * the press end. Screen readers and keyboards press once per step, which needs nothing
 * from here.
 */
export function useHoldToRepeat({
  onStep,
  disabled = false,
}: UseHoldToRepeatProps): HoldToRepeatProps {
  // Each repeat runs the latest `onStep`, which reads the value the last one rendered.
  const latest = useRef(onStep);
  useLayoutEffect(() => {
    latest.current = onStep;
  });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Set once a hold has stepped, so the press that ends it does not step again.
  const repeated = useRef(false);

  const stop = () => {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
  };

  useEffect(() => {
    if (disabled) stop();
  }, [disabled]);
  useEffect(() => stop, []);

  return {
    onPressIn: () => {
      stop();
      if (disabled) return;
      repeated.current = false;
      let count = 0;
      const tick = () => {
        repeated.current = true;
        count += 1;
        latest.current();
        timer.current = setTimeout(tick, count >= FAST_AFTER ? FAST_INTERVAL_MS : INTERVAL_MS);
      };
      timer.current = setTimeout(tick, DELAY_MS);
    },
    onPressOut: stop,
    onPress: () => {
      if (!repeated.current) latest.current();
      repeated.current = false;
    },
  };
}
