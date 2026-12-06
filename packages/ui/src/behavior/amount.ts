import { useState } from 'react';
import { Platform, type TextInputProps } from 'react-native';
import { acceptAmountText, amountToMinor, currencyDecimals } from '../core/amount';
import { useAgentControl } from '../lib/agent-control';

export interface UseAmountInputProps {
  /** The ISO 4217 code, such as `EUR` or `JPY`: it sets the decimals, keyboard and placeholder. */
  currency: string;
  /** The amount as typed, such as `"12.50"`: decimal text, as money APIs take it. */
  value?: string;
  /** The amount at first, in uncontrolled mode. @default '' */
  defaultValue?: string;
  /** Called with the text on every accepted keystroke or agent step. */
  onValueChange?: (text: string) => void;
  /** Takes a minus sign, for an adjustment or a refund. @default false */
  signed?: boolean;
  /** Names the field for screen readers and agents, such as "Amount in EUR". */
  label: string;
  /** Refuses typing and agent steps. @default false */
  disabled?: boolean;
}

/** Spread on a WhileUI `Input`. */
export interface AmountFieldProps {
  value: string;
  onChangeText: (text: string) => void;
  inputMode: NonNullable<TextInputProps['inputMode']>;
  keyboardType: NonNullable<TextInputProps['keyboardType']>;
  placeholder: string;
  editable: boolean;
  'aria-label': string;
}

export interface AmountInput {
  /** The text in the field. */
  text: string;
  /** The amount in the currency's minor unit, such as cents, or `null` while it is not one. */
  minor: number | null;
  /** The currency's decimal places: 2 for euros, 0 for yen. */
  decimals: number;
  getInputProps: () => AmountFieldProps;
}

/**
 * Money entry: the currency's decimals, the keyboard that types them, and the minor units
 * the app does arithmetic in. A comma is the decimal point, as the decimal pad types one in
 * much of the world. A keystroke past the currency's decimals is refused, so yen takes
 * none. Agents `set` the amount as decimal text, held to the same rules.
 */
export function useAmountInput({
  currency,
  value: controlled,
  defaultValue = '',
  onValueChange,
  signed = false,
  label,
  disabled = false,
}: UseAmountInputProps): AmountInput {
  const [internal, setInternal] = useState(defaultValue);
  const text = controlled ?? internal;
  const decimals = currencyDecimals(currency);
  const accept = (raw: string) => acceptAmountText(raw, decimals, signed);

  function change(next: string) {
    if (controlled === undefined) setInternal(next);
    onValueChange?.(next);
  }

  useAgentControl({
    kind: 'amount-field',
    label,
    read: () => ({
      value: text,
      minor: amountToMinor(text, decimals),
      currency,
      decimals,
      ...(disabled ? { disabled: true } : null),
    }),
    actions: {
      set: (input) => {
        if (disabled) throw new Error(`"${label}" is disabled.`);
        const next = accept(String(input).trim());
        if (next === null) {
          const places = decimals ? `at most ${decimals} decimals` : 'no decimals';
          throw new Error(
            `"${label}" takes an amount in ${currency} with ${places}${signed ? '' : ', not below zero'}.`
          );
        }
        if (next === text) return 'unchanged';
        change(next);
      },
    },
  });

  // Neither iOS number pad has a minus key; Android's `numeric` keyboard is signed already.
  const keyboard: Pick<AmountFieldProps, 'inputMode' | 'keyboardType'> = signed
    ? {
        inputMode: 'text',
        keyboardType: Platform.OS === 'ios' ? 'numbers-and-punctuation' : 'numeric',
      }
    : decimals
      ? { inputMode: 'decimal', keyboardType: 'decimal-pad' }
      : { inputMode: 'numeric', keyboardType: 'number-pad' };

  return {
    text,
    minor: amountToMinor(text, decimals),
    decimals,
    getInputProps: () => ({
      value: text,
      onChangeText: (raw) => {
        const next = accept(raw);
        if (next !== null && !disabled) change(next);
      },
      ...keyboard,
      placeholder: decimals ? `0.${'0'.repeat(decimals)}` : '0',
      editable: !disabled,
      'aria-label': label,
    }),
  };
}
