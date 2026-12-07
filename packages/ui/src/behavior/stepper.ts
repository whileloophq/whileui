import { useLayoutEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { parseAgentNumber, useAgentControl } from '../lib/agent-control';
import { useHoldToRepeat, type HoldToRepeatProps } from './hold-to-repeat';

function decimalPlaces(value: number) {
  const [, fraction] = String(value).split('.');
  return fraction ? fraction.length : 0;
}

/** Float-safe addition (`0.1 + 0.2 === 0.3`), rounded to the finer of `baseline` and `step`. */
function stepFrom(baseline: number, delta: -1 | 1, step: number) {
  const places = Math.max(decimalPlaces(step), decimalPlaces(baseline));
  return Number((baseline + delta * step).toFixed(places));
}

function clamp(value: number, min: number, max: number | undefined) {
  const aboveMin = Math.max(min, value);
  return max === undefined ? aboveMin : Math.min(max, aboveMin);
}

export interface UseStepperProps {
  /** Current value, supplied by the caller. Omit for uncontrolled mode. */
  value?: number;
  /** Starting value in uncontrolled mode. Defaults to `min` (0 when omitted). */
  defaultValue?: number;
  /** Called with the next clamped value after a tap, hold, key, swipe or agent step. */
  onValueChange?: (value: number) => void;
  /** Lowest allowed value. @default 0 */
  min?: number;
  /** Highest allowed value. Omit for no upper bound. */
  max?: number;
  /** Amount added or subtracted per step. @default 1 */
  step?: number;
  /** Names the stepper for screen readers and agents, such as "Guests" or "Quantity". */
  label: string;
  /** Spoken value text for screen readers (`aria-valuetext`). Defaults to `String(value)`. */
  formatValue?: (value: number) => string;
  /** Disables both buttons, keyboard/swipe adjustments and agent steps. @default false */
  disabled?: boolean;
}

/** Spread on the stepper's outer container: one adjustable control to screen readers and keyboards. */
export interface StepperGroupProps {
  accessible: true;
  accessibilityRole: 'adjustable';
  'aria-label': string;
  'aria-valuemin': number;
  'aria-valuemax'?: number;
  'aria-valuenow': number;
  'aria-valuetext': string;
  'aria-disabled'?: boolean;
  accessibilityActions: { name: 'increment' | 'decrement' }[];
  onAccessibilityAction: (event: { nativeEvent: { actionName: string } }) => void;
  tabIndex?: 0 | -1;
  onKeyDown?: (event: { nativeEvent: { key: string }; preventDefault(): void }) => void;
}

/** Spread on the minus or plus `Pressable`. Hidden from screen readers and Tab order, which use the group. */
export interface StepperButtonProps extends HoldToRepeatProps {
  role: 'none';
  disabled: boolean;
  tabIndex: -1;
  'aria-hidden': true;
}

export interface Stepper {
  /** Current clamped value. */
  value: number;
  /** False when disabled or already at `min`. */
  canDecrement: boolean;
  /** False when disabled or already at `max`. */
  canIncrement: boolean;
  /** Steps down by `step`, clamped to `min`. */
  decrement: () => void;
  /** Steps up by `step`, clamped to `max`. */
  increment: () => void;
  /** Sets the value directly, clamped to `[min, max]`. */
  set: (next: number) => void;
  getGroupProps: () => StepperGroupProps;
  getDecrementProps: () => StepperButtonProps;
  getIncrementProps: () => StepperButtonProps;
}

/**
 * Experimental. Tactile numeric stepper behavior for caller-drawn quantity pills and
 * counters: float-safe stepping, hold-to-repeat on minus and plus, iOS VoiceOver adjustable
 * swipe actions, Web arrow, Home and End keys, and agent `set(n)` registration.
 */
export function useStepper({
  value: controlled,
  defaultValue,
  onValueChange,
  min = 0,
  max,
  step = 1,
  label,
  formatValue,
  disabled = false,
}: UseStepperProps): Stepper {
  const [internal, setInternal] = useState(() => clamp(defaultValue ?? min, min, max));
  const value = clamp(controlled ?? internal, min, max);
  const canDecrement = !disabled && value > min;
  const canIncrement = !disabled && (max === undefined || value < max);

  const latest = useRef({
    value,
    min,
    max,
    step,
    disabled,
    controlled: controlled !== undefined,
    onValueChange,
  });
  useLayoutEffect(() => {
    latest.current = {
      value,
      min,
      max,
      step,
      disabled,
      controlled: controlled !== undefined,
      onValueChange,
    };
  });

  function commit(nextRaw: number) {
    const cur = latest.current;
    if (cur.disabled) return;
    const next = clamp(nextRaw, cur.min, cur.max);
    if (next === cur.value) return;
    latest.current = { ...cur, value: next };
    if (!cur.controlled) setInternal(next);
    cur.onValueChange?.(next);
  }

  function decrement() {
    const cur = latest.current;
    commit(stepFrom(cur.value, -1, cur.step));
  }

  function increment() {
    const cur = latest.current;
    commit(stepFrom(cur.value, 1, cur.step));
  }

  const minusHold = useHoldToRepeat({ onStep: decrement, disabled: !canDecrement });
  const plusHold = useHoldToRepeat({ onStep: increment, disabled: !canIncrement });

  useAgentControl({
    kind: 'stepper',
    label,
    read: () => ({
      value,
      min,
      ...(max !== undefined ? { max } : null),
      step,
      ...(disabled ? { disabled: true } : null),
    }),
    actions: disabled
      ? {}
      : {
          set: (input) => {
            const next = parseAgentNumber(input);
            if (!Number.isFinite(next)) {
              throw new Error(`"${label}" takes a number.`);
            }
            if (next < min || (max !== undefined && next > max)) {
              const range = max !== undefined ? `from ${min} to ${max}` : `at least ${min}`;
              throw new Error(`"${label}" must be ${range}.`);
            }
            if (next === latest.current.value) return 'unchanged';
            commit(next);
          },
        },
  });

  function getGroupProps(): StepperGroupProps {
    const onKeyDown: StepperGroupProps['onKeyDown'] = (event) => {
      if (disabled) return;
      const key = event.nativeEvent.key;
      if (key === 'ArrowUp' || key === 'ArrowRight' || key === '+') increment();
      else if (key === 'ArrowDown' || key === 'ArrowLeft' || key === '-') decrement();
      else if (key === 'Home') commit(min);
      else if (key === 'End' && max !== undefined) commit(max);
      else return;
      event.preventDefault();
    };
    return {
      accessible: true,
      accessibilityRole: 'adjustable',
      'aria-label': label,
      'aria-valuemin': min,
      ...(max !== undefined ? { 'aria-valuemax': max } : null),
      'aria-valuenow': value,
      'aria-valuetext': formatValue ? formatValue(value) : String(value),
      ...(disabled ? { 'aria-disabled': true } : null),
      accessibilityActions: [{ name: 'increment' }, { name: 'decrement' }],
      onAccessibilityAction: (event) => {
        if (event.nativeEvent.actionName === 'increment') increment();
        else if (event.nativeEvent.actionName === 'decrement') decrement();
      },
      ...(Platform.OS === 'web' ? { tabIndex: disabled ? -1 : 0, onKeyDown } : null),
    };
  }

  return {
    value,
    canDecrement,
    canIncrement,
    decrement,
    increment,
    set: commit,
    getGroupProps,
    getDecrementProps: () => ({
      ...minusHold,
      role: 'none',
      disabled: !canDecrement,
      tabIndex: -1,
      'aria-hidden': true,
    }),
    getIncrementProps: () => ({
      ...plusHold,
      role: 'none',
      disabled: !canIncrement,
      tabIndex: -1,
      'aria-hidden': true,
    }),
  };
}
