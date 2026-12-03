import { useCallback, useState } from 'react';
import { useAgentSwitch } from '../lib/agent-control';

export interface UseDisclosureProps {
  /** Whether the content shows, supplied by the caller. Omit for uncontrolled. */
  open?: boolean;
  /** Whether it shows at first, in uncontrolled mode. @default false */
  defaultOpen?: boolean;
  /** Called with the next state on every press or agent step. */
  onOpenChange?: (open: boolean) => void;
  /** Refuses presses and agent steps. @default false */
  disabled?: boolean;
  /**
   * Names the disclosure for agents, read when one asks, so it may be a function of what
   * the trigger later renders. Its accessible name comes from the trigger's words.
   */
  label?: string | (() => string | undefined);
  /**
   * The content opens where it is, under the trigger, not in an overlay: an agent step
   * may open it to look for a control inside, and puts it back if the control is not
   * there. @default false
   */
  inPlace?: boolean;
}

/** Spread on the trigger's `Pressable`. */
export interface DisclosureTriggerProps {
  'aria-expanded': boolean;
  disabled: boolean;
  onPress: () => void;
}

export interface Disclosure {
  open: boolean;
  /** Opens or closes, as a press on the trigger does. */
  toggle: () => void;
  getTriggerProps: () => DisclosureTriggerProps;
}

/**
 * Show/hide behavior for a caller-drawn disclosure, such as a "Show details" row: spread
 * `getTriggerProps()` on a WhileUI `Pressable` and render the content while `open`. It
 * supplies the expanded state, the activation and the agent registration.
 */
export function useDisclosure({
  open: controlled,
  defaultOpen = false,
  onOpenChange,
  disabled = false,
  label,
  inPlace = false,
}: UseDisclosureProps): Disclosure {
  const [internal, setInternal] = useState(defaultOpen);
  const open = controlled ?? internal;

  // Stable between renders that change nothing it reads, so a context built on it holds.
  const toggle = useCallback(() => {
    if (disabled) return;
    if (controlled === undefined) setInternal(!open);
    onOpenChange?.(!open);
  }, [controlled, disabled, open, onOpenChange]);

  useAgentSwitch({
    kind: 'disclosure',
    label: () => (typeof label === 'function' ? label() : label),
    on: open,
    disabled,
    flip: toggle,
    state: 'open',
    opensInPlace: inPlace,
  });

  function getTriggerProps(): DisclosureTriggerProps {
    return { 'aria-expanded': open, disabled, onPress: toggle };
  }

  return { open, toggle, getTriggerProps };
}
