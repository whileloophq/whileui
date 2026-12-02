import { useCallback, useEffect, useRef } from 'react';

/** What the chain needs from a field: the ref every WhileUI text field forwards. */
export interface FocusChainTarget {
  focus: () => void;
}

export type FocusChainSubmitKey = 'done' | 'go' | 'send' | 'search';

export interface UseFocusChainProps {
  /**
   * Runs when the person presses Return in the last field, such as the form's save. The
   * keyboard closes either way. Leave it out in a `FormModalRoute`, whose Save does the
   * saving: calling the save from here skips the route's own, and its discard guard then
   * stops the leave that follows.
   */
  onSubmit?: () => void | Promise<void>;
  /** The last field's Return key. @default 'done' */
  submitKey?: FocusChainSubmitKey;
}

export interface FocusChainFieldOptions {
  /**
   * The field takes several lines, as a `Textarea` does: Return keeps adding a line and
   * the chain sets no key on it. The field before it still moves here with Next.
   * @default false
   */
  multiline?: boolean;
}

/** Spread on a WhileUI text field: `Input`, `Textarea`, `NumericInput`, `AmountInput`. */
export interface FocusChainFieldProps {
  ref: (node: FocusChainTarget | null) => void;
  returnKeyType?: 'next' | FocusChainSubmitKey;
  submitBehavior?: 'submit' | 'blurAndSubmit';
  onSubmitEditing?: () => void;
}

export interface FocusChain<K extends string> {
  /** The props that put the field named `key` in the chain. */
  field: (key: K, options?: FocusChainFieldOptions) => FocusChainFieldProps;
  /** Focuses the field named `key`, as after a failed save. */
  focus: (key: K) => void;
}

/**
 * Return in one field moves to the next, for a form of several fields: each field but the
 * last shows Next and keeps the keyboard up while focus moves on; the last shows
 * `submitKey`, closes the keyboard and runs `onSubmit`. `order` names the fields on screen,
 * in the order a person fills them. Leave out a field the form hides, so the field before
 * it shows `submitKey` rather than Next; a named field missing when Return is pressed is
 * skipped.
 *
 * On iOS a number or decimal pad has no Return key, so the chain moves into such a field
 * but not out of it; the person taps the next field. Agents set text directly and are
 * unaffected.
 */
export function useFocusChain<K extends string>(
  order: readonly K[],
  { onSubmit, submitKey = 'done' }: UseFocusChainProps = {}
): FocusChain<K> {
  const nodes = useRef(new Map<K, FocusChainTarget>());
  const refs = useRef(new Map<K, (node: FocusChainTarget | null) => void>());
  const submit = useRef(onSubmit);
  useEffect(() => {
    submit.current = onSubmit;
  });

  const focus = useCallback((key: K) => nodes.current.get(key)?.focus(), []);

  const field = useCallback(
    (key: K, { multiline = false }: FocusChainFieldOptions = {}): FocusChainFieldProps => {
      let ref = refs.current.get(key);
      if (!ref) {
        ref = (node) => {
          if (node) nodes.current.set(key, node);
          else nodes.current.delete(key);
        };
        refs.current.set(key, ref);
      }
      if (multiline) return { ref };
      const index = order.indexOf(key);
      const later = index < 0 ? [] : order.slice(index + 1);
      if (later.length === 0) {
        return {
          ref,
          returnKeyType: submitKey,
          submitBehavior: 'blurAndSubmit',
          onSubmitEditing: () => void submit.current?.(),
        };
      }
      return {
        ref,
        returnKeyType: 'next',
        // The keyboard stays up while focus moves, so it does not drop and rise again.
        submitBehavior: 'submit',
        onSubmitEditing: () => {
          const next = later.find((candidate) => nodes.current.has(candidate));
          if (next) nodes.current.get(next)?.focus();
          else void submit.current?.();
        },
      };
    },
    [order, submitKey]
  );

  return { field, focus };
}
