import { useLayoutEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { useAgentChoiceGroup } from '../lib/agent-control';

/** One step in a multi-step flow or progress tracker. */
export interface StepItem {
  /** Identifies the step in `value`, `go(id)` and `getStepProps(id)`. */
  id: string;
  /** What the step is called, for screen readers and agents. */
  label: string;
  /** Refuses jumping directly to this step. @default false */
  disabled?: boolean;
}

export type StepStatus = 'complete' | 'current' | 'upcoming';

export interface UseStepsProps {
  /** Ordered steps in the flow. */
  steps: readonly StepItem[];
  /** Names the step list for screen readers and agents, such as "Checkout steps". */
  label: string;
  /** Current step ID, supplied by the caller. Omit for uncontrolled mode. */
  value?: string;
  /** Initial step ID in uncontrolled mode. Defaults to the first step's ID. */
  defaultValue?: string;
  /** Called with the next step ID when moving forward, back or jumping directly. */
  onValueChange?: (id: string) => void;
  /**
   * Whether users and agents may jump directly to steps by pressing them. Set `false` for a
   * read-only progress tracker whose state moves via `next()` / `back()` or controlled `value`.
   * @default true
   */
  interactive?: boolean;
}

/** Spread on the steps' container. */
export interface StepsGroupProps {
  role: 'group';
  'aria-label': string;
}

/** Spread on each step's `Pressable` (interactive) or `View` (read-only). */
export interface StepControlProps {
  'aria-current'?: 'step' | false;
  'aria-selected'?: boolean;
  disabled?: boolean;
  onPress?: () => void;
}

export interface Steps {
  /** Current step ID, or `undefined` when `steps` is empty. */
  current: string | undefined;
  /** Zero-based index of the current step, or `-1` when `steps` is empty. */
  index: number;
  /** Total number of steps. */
  count: number;
  /** Progress from `0` (first step) to `1` (last step). */
  progress: number;
  /** True on the first step or when `steps` is empty. */
  isFirst: boolean;
  /** True on the last step or when `steps` is empty. */
  isLast: boolean;
  /** Whether a step is before (`complete`), at (`current`), or after (`upcoming`) the current one. */
  statusOf: (id: string) => StepStatus;
  /** Jumps to a non-disabled step ID. */
  go: (id: string) => void;
  /** Advances to the next non-disabled step. */
  next: () => void;
  /** Returns to the previous non-disabled step. */
  back: () => void;
  getGroupProps: () => StepsGroupProps;
  getStepProps: (id: string) => StepControlProps;
}

/**
 * Experimental. Multi-step wizard and progress tracker behavior: tracks current step,
 * completion status, progress fraction, `next`/`back`/`go` navigation, `aria-current="step"`,
 * and agent registration while the caller draws any indicator or stage layout.
 */
export function useSteps({
  steps,
  label,
  value: controlled,
  defaultValue,
  onValueChange,
  interactive = true,
}: UseStepsProps): Steps {
  const fallback = steps[0]?.id;
  const [internal, setInternal] = useState<string | undefined>(defaultValue ?? fallback);
  const raw = controlled ?? internal ?? fallback;
  const resolvedIndex = steps.findIndex((step) => step.id === raw);
  const index = resolvedIndex >= 0 ? resolvedIndex : steps.length > 0 ? 0 : -1;
  const current = index >= 0 ? steps[index]?.id : undefined;
  const count = steps.length;
  const progress = count <= 1 ? (count === 1 ? 1 : 0) : index / (count - 1);
  const isFirst = index <= 0;
  const isLast = count === 0 || index >= count - 1;

  const latest = useRef({
    steps,
    index,
    current,
    controlled: controlled !== undefined,
    onValueChange,
  });
  useLayoutEffect(() => {
    latest.current = {
      steps,
      index,
      current,
      controlled: controlled !== undefined,
      onValueChange,
    };
  });

  function go(id: string) {
    const cur = latest.current;
    const nextIndex = cur.steps.findIndex((step) => step.id === id);
    if (nextIndex < 0) return;
    if (cur.steps[nextIndex]?.disabled) return;
    if (id === cur.current) return;
    latest.current = { ...cur, index: nextIndex, current: id };
    if (!cur.controlled) setInternal(id);
    cur.onValueChange?.(id);
  }

  function next() {
    const cur = latest.current;
    for (let i = cur.index + 1; i < cur.steps.length; i += 1) {
      const candidate = cur.steps[i];
      if (candidate && !candidate.disabled) {
        go(candidate.id);
        return;
      }
    }
  }

  function back() {
    const cur = latest.current;
    for (let i = cur.index - 1; i >= 0; i -= 1) {
      const candidate = cur.steps[i];
      if (candidate && !candidate.disabled) {
        go(candidate.id);
        return;
      }
    }
  }

  useAgentChoiceGroup({
    kind: 'steps',
    label: () => label,
    value: current,
    choose: interactive ? go : undefined,
    choices: steps,
  });

  function statusOf(id: string): StepStatus {
    const stepIndex = steps.findIndex((step) => step.id === id);
    if (stepIndex < 0 || index < 0) return 'upcoming';
    if (stepIndex < index) return 'complete';
    if (stepIndex === index) return 'current';
    return 'upcoming';
  }

  function getGroupProps(): StepsGroupProps {
    return {
      role: 'group',
      'aria-label': label,
    };
  }

  function getStepProps(id: string): StepControlProps {
    const step = steps.find((entry) => entry.id === id);
    const disabled = step?.disabled ?? false;
    const isCurrent = id === current;
    // Every step carries the state on Pressable so none registers as a loose button:
    // the steps group owns them all in the agent tree.
    const currentState =
      Platform.OS === 'web'
        ? { 'aria-current': isCurrent ? ('step' as const) : (false as const) }
        : { 'aria-selected': isCurrent };

    if (!interactive) return currentState;

    return {
      ...currentState,
      disabled,
      onPress() {
        if (!disabled) go(id);
      },
    };
  }

  return {
    current,
    index,
    count,
    progress,
    isFirst,
    isLast,
    statusOf,
    go,
    next,
    back,
    getGroupProps,
    getStepProps,
  };
}
