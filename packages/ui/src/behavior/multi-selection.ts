import { useLayoutEffect, useRef, useState } from 'react';
import { useAgentChoiceGroup } from '../lib/agent-control';

/** One selectable item. */
export interface MultiSelectionItem {
  /** Identifies the item in `value` and `getItemProps`. */
  id: string;
  /**
   * What the item is called, for agents and for `items` lookups. Its accessible name
   * comes from its own words, so a description beside the label is heard and voice
   * control can say what it sees; an item that shows no words takes an `aria-label`.
   */
  label: string;
  /** Refuses presses and agent actions on this item. @default false */
  disabled?: boolean;
}

export interface UseMultiSelectionProps {
  /** Every item the user can choose from, including ones not on screen yet. */
  items: readonly MultiSelectionItem[];
  /** Names the group for agents that read the screen through `@thewhileloop/whileui/agent`. */
  label?: string;
  /** Selected IDs supplied by the caller. Omit for uncontrolled selection. */
  value?: readonly string[];
  /** Initial selected IDs in uncontrolled mode. @default [] */
  defaultValue?: readonly string[];
  /** Called with the next selection, ordered by when items were selected. */
  onValueChange?: (value: string[]) => void;
}

const EMPTY: readonly string[] = [];

/** Spread on the container. */
export interface MultiSelectionGroupProps {
  role: 'group';
  'aria-label'?: string;
}

/** Spread on each item's `Pressable`. */
export interface MultiSelectionItemProps {
  role: 'checkbox';
  'aria-checked': boolean;
  disabled: boolean;
  onPress: () => void;
}

export interface MultiSelection {
  /** Currently selected IDs, ordered by when they were chosen. */
  selected: readonly string[];
  /** Toggles an ID on or off, as a press on its item does. */
  toggle: (id: string) => void;
  getGroupProps: () => MultiSelectionGroupProps;
  getItemProps: (id: string) => MultiSelectionItemProps;
}

/** Checkbox behavior for independently selectable items in a caller-owned layout. */
export function useMultiSelection({
  items,
  label,
  value,
  defaultValue = EMPTY,
  onValueChange,
}: UseMultiSelectionProps): MultiSelection {
  const [internalValue, setInternalValue] = useState<readonly string[]>(defaultValue);
  const selected = value ?? internalValue;

  // Presses and agent steps read the latest selection here, so two toggles before a
  // re-render both count. Only handlers and the layout effect write it.
  const latest = useRef({ selected, items, controlled: value !== undefined, onValueChange });
  useLayoutEffect(() => {
    latest.current = { selected, items, controlled: value !== undefined, onValueChange };
  });

  function toggle(id: string) {
    const current = latest.current;
    const item = current.items.find((entry) => entry.id === id);
    if (!item) throw new Error(`No item "${id}".`);
    if (item.disabled) throw new Error(`"${item.label}" is disabled.`);
    const next = current.selected.includes(id)
      ? current.selected.filter((entry) => entry !== id)
      : [...current.selected, id];
    latest.current = { ...current, selected: next };
    if (!current.controlled) setInternalValue(next);
    current.onValueChange?.(next);
  }

  useAgentChoiceGroup({
    kind: 'multi-selection',
    label: () => label,
    value: selected,
    multiple: true,
    choose: toggle,
    choices: items,
  });

  function getGroupProps(): MultiSelectionGroupProps {
    return {
      role: 'group',
      ...(label ? { 'aria-label': label } : null),
    };
  }

  function getItemProps(id: string): MultiSelectionItemProps {
    const item = items.find((entry) => entry.id === id);
    const disabled = item?.disabled ?? false;

    return {
      role: 'checkbox',
      'aria-checked': selected.includes(id),
      disabled,
      onPress() {
        if (!disabled) toggle(id);
      },
    };
  }

  return { selected, toggle, getGroupProps, getItemProps };
}
