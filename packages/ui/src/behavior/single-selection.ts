import { useState } from 'react';
import { Platform } from 'react-native';
import { useAgentChoiceGroup } from '../lib/agent-control';
import { rovingTabIndex, useRovingFocus, type RovingFocus } from './roving-focus';

/** One choice. */
export interface SingleSelectionItem {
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

export interface UseSingleSelectionProps {
  /** Every item the user can choose from. */
  items: readonly SingleSelectionItem[];
  /**
   * `radio` for a choice among options, `tab` for switching between views: the roles a
   * screen reader announces, and the state each carries (`checked`, `selected`).
   * @default 'radio'
   */
  role?: 'radio' | 'tab';
  /** Which arrow keys move between items on the web. @default 'horizontal' */
  orientation?: 'horizontal' | 'vertical';
  /** Names the group for screen readers and for agents. */
  label?: string;
  /** The chosen ID, supplied by the caller. Omit for uncontrolled selection. */
  value?: string;
  /** The chosen ID at first, in uncontrolled mode. */
  defaultValue?: string;
  /** Called with the ID a press or an agent chose. */
  onValueChange?: (value: string) => void;
  /**
   * A press on the chosen item is an action of its own, as on a navigation bar, where it
   * returns the tab's stack to the top. An agent's `select` of it then calls
   * `onValueChange` as the press does, instead of being refused as unchanged.
   * @default false
   */
  reselect?: boolean;
}

/**
 * The role of a group of tabs. iOS gives VoiceOver its tab bar, "Groups, tab, 3 of 5", only
 * for `tabbar`; `tablist`, the role the web and Android read, gives it nothing there, so
 * each tab was a bare word.
 */
export const TAB_GROUP_ROLE = Platform.OS === 'ios' ? 'tabbar' : 'tablist';

/** Spread on the container. */
export interface SingleSelectionGroupProps {
  ref: RovingFocus['ref'];
  accessibilityRole: 'radiogroup' | typeof TAB_GROUP_ROLE;
  'aria-label'?: string;
  onKeyDown?: NonNullable<RovingFocus['keyboardProps']>['onKeyDown'];
}

/** Spread on each item's `Pressable`. */
export interface SingleSelectionItemProps {
  accessibilityRole: 'radio' | 'tab';
  'aria-checked'?: boolean;
  'aria-selected'?: boolean;
  disabled: boolean;
  tabIndex: 0 | -1 | undefined;
  onPress: () => void;
}

export interface SingleSelection {
  /** The chosen ID, if any. */
  selected: string | undefined;
  /** Chooses an ID, as a press on its item does. */
  select: (id: string) => void;
  getGroupProps: () => SingleSelectionGroupProps;
  getItemProps: (id: string) => SingleSelectionItemProps;
}

/**
 * One-of-many behavior for a caller-drawn radio group or tab bar: spread `getGroupProps()`
 * on the container and `getItemProps(id)` on each WhileUI `Pressable`. It supplies the
 * roles, the chosen state, one Tab stop with arrow keys between items on the web, the
 * activation, and the agent registration; the caller owns every pixel.
 */
export function useSingleSelection({
  items,
  role = 'radio',
  orientation = 'horizontal',
  label,
  value,
  defaultValue,
  onValueChange,
  reselect = false,
}: UseSingleSelectionProps): SingleSelection {
  const [internalValue, setInternalValue] = useState(defaultValue);
  const selected = value ?? internalValue;
  const { ref, keyboardProps } = useRovingFocus(
    `[role="${role}"]:not([aria-disabled="true"])`,
    orientation
  );
  // The chosen item is the Tab stop; with none chosen, the first that can be chosen.
  const tabStop = items.some((item) => item.id === selected)
    ? selected
    : items.find((item) => !item.disabled)?.id;

  function select(id: string) {
    if (value === undefined) setInternalValue(id);
    onValueChange?.(id);
  }

  useAgentChoiceGroup({
    kind: role === 'tab' ? 'tabs' : 'radio-group',
    label: () => label,
    value: selected,
    choose: select,
    reselect,
    choices: items,
  });

  function getGroupProps(): SingleSelectionGroupProps {
    return {
      ref,
      accessibilityRole: role === 'tab' ? TAB_GROUP_ROLE : 'radiogroup',
      'aria-label': label,
      ...keyboardProps,
    };
  }

  function getItemProps(id: string): SingleSelectionItemProps {
    const item = items.find((entry) => entry.id === id);
    const disabled = item?.disabled ?? false;
    const chosen = selected === id;
    return {
      accessibilityRole: role,
      ...(role === 'tab' ? { 'aria-selected': chosen } : { 'aria-checked': chosen }),
      disabled,
      tabIndex: rovingTabIndex(id === tabStop),
      onPress() {
        if (!disabled) select(id);
      },
    };
  }

  return { selected, select, getGroupProps, getItemProps };
}
