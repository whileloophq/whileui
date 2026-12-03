import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Platform, type TextInputKeyPressEvent } from 'react-native';
import { useAgentControl } from '../lib/agent-control';

/** One suggestion. */
export interface ComboboxOption {
  /** Identifies the option in `value`. */
  id: string;
  /** What the field shows once it is chosen, and what a screen reader says. */
  label: string;
  /** A second line, such as a region under a city. */
  description?: string;
  /** Shown but not chosen. @default false */
  disabled?: boolean;
}

export interface UseComboboxProps {
  /** Every option. The field filters them as the person types. */
  options: readonly ComboboxOption[];
  /** Names the field for screen readers and agents. */
  label: string;
  /**
   * The chosen option's ID, supplied by the caller, or `null` for none. Unless the caller
   * also holds `inputValue`, the field's text follows a change made from outside.
   */
  value?: string | null;
  /** The chosen ID at first, in uncontrolled mode. @default null */
  defaultValue?: string | null;
  /** Called with the chosen ID, or `null` when the text no longer matches it. */
  onValueChange?: (value: string | null) => void;
  /** The field's text, supplied by the caller, as when it searches a server. */
  inputValue?: string;
  /** Called on every keystroke and when a choice fills the field. */
  onInputValueChange?: (text: string) => void;
  /**
   * Whether an option matches the text. Ignores case and accents by default; return
   * `true` for every option when `options` arrive already filtered, as from a server.
   */
  filter?: (option: ComboboxOption, query: string) => boolean;
  /** The most suggestions shown at once. @default 6 */
  maxSuggestions?: number;
  /** The longest text it takes, from the keyboard or an agent. */
  maxLength?: number;
  /** Refuses typing, choosing and agent steps. @default false */
  disabled?: boolean;
}

export interface ComboboxInputProps {
  value: string;
  onChangeText: (text: string) => void;
  onFocus: () => void;
  onBlur: () => void;
  onKeyPress: (event: TextInputKeyPressEvent) => void;
  onSubmitEditing: () => void;
  editable: boolean;
  maxLength?: number;
  role: 'combobox';
  'aria-label': string;
  'aria-expanded': boolean;
  autoCorrect: false;
  autoComplete: 'off';
}

export interface ComboboxListProps {
  nativeID: string;
  role: 'listbox';
  'aria-label': string;
  /**
   * Web only: a press inside the list keeps focus in the field, as the combobox pattern
   * asks, so the field's blur means the person left it.
   */
  onMouseDown?: (event: { preventDefault: () => void }) => void;
}

export interface ComboboxOptionProps {
  nativeID: string;
  role: 'option';
  'aria-selected': boolean;
  disabled: boolean;
  onPress: () => void;
}

export interface Combobox {
  /** The field's text. */
  inputValue: string;
  /** The chosen option's ID, or `null`. */
  value: string | null;
  /** Whether the suggestions show. */
  open: boolean;
  /** The suggestions for the current text, at most `maxSuggestions`. */
  suggestions: ComboboxOption[];
  /** The suggestion the arrow keys are on, on the web. */
  activeId: string | null;
  /** Spread on the WhileUI `Input`. */
  getInputProps: () => ComboboxInputProps;
  /** Spread on the suggestions' container. */
  getListProps: () => ComboboxListProps;
  /** Spread on each suggestion's `Pressable`. */
  getOptionProps: (id: string) => ComboboxOptionProps;
  /** Chooses an option, as a press on it does. */
  select: (id: string) => void;
}

const fold = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const contains = (option: ComboboxOption, query: string) =>
  fold(option.label).includes(fold(query));

/**
 * Autocomplete behavior: a text field whose suggestions narrow as the person types. Spread
 * `getInputProps()` on a WhileUI `Input`, `getListProps()` on the list and
 * `getOptionProps(id)` on each suggestion. It supplies the combobox and listbox roles,
 * arrow keys, Enter and Escape on the web, a spoken count of suggestions, closing on blur,
 * and the agent registration.
 */
export function useCombobox({
  options,
  label,
  value: controlledValue,
  defaultValue = null,
  onValueChange,
  inputValue: controlledInput,
  onInputValueChange,
  filter = contains,
  maxSuggestions = 6,
  maxLength,
  disabled = false,
}: UseComboboxProps): Combobox {
  const listId = `combobox-${useId().replace(/:/g, '')}`;
  const [internalValue, setInternalValue] = useState<string | null>(defaultValue);
  const value = controlledValue === undefined ? internalValue : controlledValue;
  const chosen = options.find((option) => option.id === value);
  const chosenLabel = chosen?.label ?? '';
  const [internalInput, setInternalInput] = useState(chosenLabel);
  // Text that still reads as the old choice follows a new one: a value an owner set or
  // cleared, or options that arrived after it. Text the person typed stays theirs.
  const [shownLabel, setShownLabel] = useState(chosenLabel);
  if (chosenLabel !== shownLabel) {
    setShownLabel(chosenLabel);
    if (internalInput === shownLabel) setInternalInput(chosenLabel);
  }
  const inputValue = controlledInput ?? internalInput;
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const query = inputValue.trim();
  const suggestions =
    query === '' ? [] : options.filter((option) => filter(option, query)).slice(0, maxSuggestions);
  const showing = open && query !== '';
  const activeId = showing ? (suggestions[activeIndex]?.id ?? null) : null;

  const latest = useRef({ options, value, onValueChange, onInputValueChange });
  useLayoutEffect(() => {
    latest.current = { options, value, onValueChange, onInputValueChange };
  });

  function setText(text: string) {
    if (controlledInput === undefined) setInternalInput(text);
    latest.current.onInputValueChange?.(text);
  }

  function setChosen(id: string | null) {
    if (controlledValue === undefined) setInternalValue(id);
    latest.current.onValueChange?.(id);
  }

  function type(text: string) {
    setText(text);
    setOpen(true);
    setActiveIndex(-1);
    // Text that no longer reads as the chosen option un-chooses it.
    const current = latest.current;
    const label = current.options.find((option) => option.id === current.value)?.label;
    if (current.value !== null && text !== label) setChosen(null);
  }

  function select(id: string) {
    const option = latest.current.options.find((entry) => entry.id === id);
    if (!option || option.disabled) return;
    setText(option.label);
    setChosen(id);
    setOpen(false);
    setActiveIndex(-1);
  }

  // How many suggestions there are, spoken as they change. The web's live region is the
  // component's to draw; iOS and Android are told here.
  const count = showing ? suggestions.length : -1;
  useEffect(() => {
    if (Platform.OS === 'web' || count < 0) return undefined;
    const timer = setTimeout(() => {
      AccessibilityInfo.announceForAccessibility(
        count === 0 ? 'No suggestions' : `${count} ${count === 1 ? 'suggestion' : 'suggestions'}`
      );
    }, 400);
    return () => clearTimeout(timer);
  }, [count]);

  function move(by: 1 | -1) {
    if (suggestions.length === 0) return;
    setOpen(true);
    setActiveIndex((index) => {
      for (let step = 1; step <= suggestions.length; step += 1) {
        const next = (index + by * step + suggestions.length * 2) % suggestions.length;
        if (!suggestions[next]!.disabled) return next;
      }
      return index;
    });
  }

  useAgentControl({
    kind: 'combobox',
    label,
    read: () => ({
      text: inputValue,
      value: chosen ? { id: chosen.id, label: chosen.label } : null,
      suggestions: suggestions.map(({ id, label: optionLabel, disabled: off }) => ({
        id,
        label: optionLabel,
        ...(off ? { disabled: true } : null),
      })),
      expanded: showing,
      ...(maxLength === undefined ? null : { maxLength }),
      ...(disabled ? { disabled: true } : null),
    }),
    actions: {
      // Typing, as a person does: the suggestions follow the text.
      set: (text) => {
        if (disabled) throw new Error(`"${label}" is disabled.`);
        if (maxLength !== undefined && String(text).length > maxLength) {
          throw new Error(`"${label}" takes at most ${maxLength} characters.`);
        }
        type(String(text));
      },
      // Any option, as a person could reach it by typing its name.
      select: (id) => {
        if (disabled) throw new Error(`"${label}" is disabled.`);
        const option = options.find((entry) => entry.id === String(id));
        if (!option) {
          throw new Error(`No option "${String(id)}". Type with set(text) to see suggestions.`);
        }
        if (option.disabled) throw new Error(`"${option.label}" is disabled.`);
        select(option.id);
      },
    },
  });

  function getInputProps(): ComboboxInputProps {
    return {
      value: inputValue,
      onChangeText: type,
      onFocus: () => setOpen(true),
      // Pressing a suggestion never blurs the field: the web list keeps focus in it, and a
      // tap on iOS and Android leaves it focused. A blur is the person leaving.
      onBlur: () => setOpen(false),
      onKeyPress: (event) => {
        const key = event.nativeEvent.key;
        if (key === 'ArrowDown') move(1);
        else if (key === 'ArrowUp') move(-1);
        else if (key === 'Escape' && showing) setOpen(false);
        else return;
        (event as unknown as { preventDefault?: () => void }).preventDefault?.();
      },
      onSubmitEditing: () => {
        if (activeId) select(activeId);
      },
      editable: !disabled,
      ...(maxLength === undefined ? null : { maxLength }),
      role: 'combobox',
      'aria-label': label,
      'aria-expanded': showing,
      autoCorrect: false,
      autoComplete: 'off',
      // The web's combobox pattern points the field at its list and its active option.
      ...(Platform.OS === 'web'
        ? {
            'aria-controls': listId,
            'aria-autocomplete': 'list',
            'aria-activedescendant': activeId ? `${listId}-${activeId}` : undefined,
          }
        : null),
    };
  }

  function getOptionProps(id: string): ComboboxOptionProps {
    const option = options.find((entry) => entry.id === id);
    return {
      nativeID: `${listId}-${id}`,
      role: 'option',
      'aria-selected': id === value,
      disabled: option?.disabled ?? false,
      onPress: () => select(id),
    };
  }

  return {
    inputValue,
    value,
    open: showing,
    suggestions,
    activeId,
    getInputProps,
    getListProps: () => ({
      nativeID: listId,
      role: 'listbox',
      'aria-label': `${label} suggestions`,
      ...(Platform.OS === 'web'
        ? { onMouseDown: (event: { preventDefault: () => void }) => event.preventDefault() }
        : null),
    }),
    getOptionProps,
    select,
  };
}
