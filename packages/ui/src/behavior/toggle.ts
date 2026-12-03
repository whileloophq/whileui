import { useCallback, useState } from 'react';
import { Platform } from 'react-native';
import { useAgentSwitch } from '../lib/agent-control';

export interface UseToggleProps {
  /**
   * `checkbox`, `switch`, or `button` for a toggle button: the role a screen reader
   * announces, and how the state is exposed (`checked`, or `pressed`). @default 'checkbox'
   */
  role?: 'checkbox' | 'switch' | 'button';
  /** The state, supplied by the caller. Omit for an uncontrolled control. */
  checked?: boolean;
  /** The state at first, in uncontrolled mode. @default false */
  defaultChecked?: boolean;
  /** Called with the next state on every press or agent step. */
  onCheckedChange?: (checked: boolean) => void;
  /** Refuses presses and agent steps. @default false */
  disabled?: boolean;
  /**
   * Names the control for agents. Its accessible name still comes from its visible words
   * or the caller's `aria-label`, so a description beside the label is still heard.
   */
  label?: string;
}

/** Spread on the control's `Pressable`. */
export interface ToggleControlProps {
  accessibilityRole: 'checkbox' | 'switch' | 'button';
  'aria-checked'?: boolean;
  'aria-pressed'?: boolean;
  'aria-selected'?: boolean;
  disabled: boolean;
  onPress: () => void;
}

export interface ToggleState {
  checked: boolean;
  /** Flips the state, as a press does. */
  toggle: () => void;
  getToggleProps: () => ToggleControlProps;
}

/**
 * On/off behavior for a caller-drawn checkbox, switch or toggle button: spread
 * `getToggleProps()` on a WhileUI `Pressable`. It supplies the role, the state, the
 * activation and the agent registration; the caller owns every pixel.
 */
export function useToggle({
  role = 'checkbox',
  checked: controlled,
  defaultChecked = false,
  onCheckedChange,
  disabled = false,
  label,
}: UseToggleProps): ToggleState {
  const [internal, setInternal] = useState(defaultChecked);
  const checked = controlled ?? internal;

  // Stable between renders that change nothing it reads, so a context built on it holds.
  const toggle = useCallback(() => {
    if (disabled) return;
    if (controlled === undefined) setInternal(!checked);
    onCheckedChange?.(!checked);
  }, [controlled, disabled, checked, onCheckedChange]);

  useAgentSwitch({
    // Controlled with nothing to change it, it is drawn for show, as a box inside a row
    // that is the real control: like a Button with no `onPress`, it registers nothing.
    inert: controlled !== undefined && onCheckedChange === undefined,
    kind: role === 'button' ? 'toggle' : role,
    label: () => label,
    on: checked,
    disabled,
    flip: toggle,
    state: role === 'button' ? 'pressed' : 'checked',
  });

  function getToggleProps(): ToggleControlProps {
    const state =
      role === 'button'
        ? // A toggle button is pressed on web and selected on native. React Native has no
          // `aria-pressed` and folds `aria-selected` into the native state, but a browser
          // rejects `aria-selected` on a button, so it is left off on the web.
          {
            'aria-pressed': checked,
            ...(Platform.OS === 'web' ? null : { 'aria-selected': checked }),
          }
        : { 'aria-checked': checked };
    return { accessibilityRole: role, ...state, disabled, onPress: toggle };
  }

  return { checked, toggle, getToggleProps };
}
