import { useState } from 'react';
import { Platform } from 'react-native';
import { parseAgentNumber, useAgentControl } from '../lib/agent-control';

export interface UseRatingProps {
  /** The rating, supplied by the caller; 0 for none. In read-only mode it may be fractional. */
  value?: number;
  /** The rating at first, in uncontrolled mode. @default 0 */
  defaultValue?: number;
  /** Called with the rating a tap, a key, a swipe or an agent gave. */
  onValueChange?: (value: number) => void;
  /** The number of stars. @default 5 */
  max?: number;
  /** Names the rating for screen readers and agents, such as "Rate this class". */
  label: string;
  /** Shows a rating, such as an average, without taking one. @default false */
  readOnly?: boolean;
  /** Refuses taps, keys and agent steps. @default false */
  disabled?: boolean;
}

export interface RatingGroupProps {
  accessible: true;
  accessibilityRole: 'adjustable' | 'image';
  'aria-label': string;
  'aria-valuemin'?: number;
  'aria-valuemax'?: number;
  'aria-valuenow'?: number;
  'aria-valuetext'?: string;
  'aria-disabled'?: boolean;
  accessibilityActions?: { name: 'increment' | 'decrement' }[];
  onAccessibilityAction?: (event: { nativeEvent: { actionName: string } }) => void;
  tabIndex?: 0 | -1;
  onKeyDown?: (event: { nativeEvent: { key: string }; preventDefault(): void }) => void;
}

export interface Rating {
  value: number;
  /** How much of star `n` (from 1) is filled, from 0 to 1: draw it from this. */
  fillOf: (star: number) => number;
  /** Spread on the stars' row: one control to a screen reader and a keyboard. */
  getGroupProps: () => RatingGroupProps;
  /** Spread on star `n`'s pressable: a tap there gives `n`. Out of the Tab order and hidden from readers, which use the group. */
  getStarProps: (star: number) => {
    onPress?: () => void;
    disabled: boolean;
    tabIndex: -1;
    'aria-hidden': true;
  };
}

/**
 * Star rating behavior: one adjustable control a screen reader swipes up and down and the
 * web moves with the arrow keys, Home and End, with a tap on a star for touch. Read-only, it
 * shows a fractional rating, such as an average, as an image named by it.
 */
export function useRating({
  value: controlled,
  defaultValue = 0,
  onValueChange,
  max = 5,
  label,
  readOnly = false,
  disabled = false,
}: UseRatingProps): Rating {
  const [internal, setInternal] = useState(defaultValue);
  const value = Math.min(max, Math.max(0, controlled ?? internal));
  const words = (stars: number) =>
    `${Number.isInteger(stars) ? stars : stars.toFixed(1)} of ${max} stars`;

  function rate(next: number) {
    if (readOnly || disabled) return;
    const kept = Math.min(max, Math.max(0, Math.round(next)));
    if (kept === value) return;
    if (controlled === undefined) setInternal(kept);
    onValueChange?.(kept);
  }

  useAgentControl({
    kind: 'rating',
    label,
    read: () => ({
      value,
      max,
      ...(readOnly ? { readOnly: true } : null),
      ...(disabled ? { disabled: true } : null),
    }),
    actions:
      readOnly || disabled
        ? {}
        : {
            set: (input) => {
              const next = parseAgentNumber(input);
              if (!Number.isInteger(next) || next < 0 || next > max) {
                throw new Error(`"${label}" takes a whole number from 0 to ${max}.`);
              }
              if (next === value) return 'unchanged';
              rate(next);
            },
          },
  });

  function getGroupProps(): RatingGroupProps {
    if (readOnly) {
      return {
        accessible: true,
        accessibilityRole: 'image',
        'aria-label': `${label}: ${words(value)}`,
      };
    }
    const onKeyDown: RatingGroupProps['onKeyDown'] = (event) => {
      const key = event.nativeEvent.key;
      if (key === 'ArrowRight' || key === 'ArrowUp') rate(value + 1);
      else if (key === 'ArrowLeft' || key === 'ArrowDown') rate(value - 1);
      else if (key === 'Home') rate(0);
      else if (key === 'End') rate(max);
      else return;
      event.preventDefault();
    };
    return {
      accessible: true,
      accessibilityRole: 'adjustable',
      'aria-label': label,
      'aria-valuemin': 0,
      'aria-valuemax': max,
      'aria-valuenow': value,
      'aria-valuetext': value === 0 ? 'Not rated' : words(value),
      ...(disabled ? { 'aria-disabled': true } : null),
      accessibilityActions: [{ name: 'increment' }, { name: 'decrement' }],
      onAccessibilityAction: (event) =>
        rate(value + (event.nativeEvent.actionName === 'increment' ? 1 : -1)),
      ...(Platform.OS === 'web' ? { tabIndex: disabled ? -1 : 0, onKeyDown } : null),
    };
  }

  return {
    value,
    fillOf: (star) => Math.min(1, Math.max(0, value - (star - 1))),
    getGroupProps,
    getStarProps: (star) => ({
      ...(readOnly ? null : { onPress: () => rate(star) }),
      disabled: readOnly || disabled,
      tabIndex: -1,
      'aria-hidden': true,
    }),
  };
}
