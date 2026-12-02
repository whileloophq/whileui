import { useCallback, useRef, useState } from 'react';

/** What a failure says when the error it threw carries no message. */
export const FAILED_MESSAGE = 'That did not go through. Try again.';

export type AsyncCallback = () => void | Promise<void>;

function messageOf(caught: unknown) {
  return caught instanceof Error && caught.message ? caught.message : FAILED_MESSAGE;
}

/**
 * Calls a caller's callback that may be async and never lets it fail unhandled: a throw or
 * a rejection is swallowed, for a callback whose caller shows its own failure.
 */
export function settle(callback: AsyncCallback | undefined) {
  try {
    void Promise.resolve(callback?.()).catch(() => undefined);
  } catch {
    // The caller shows why it failed.
  }
}

/**
 * Runs a caller's async callback for a button. While its promise runs, `pending` names the
 * action and a second `run` is refused, even in the same frame. A resolve clears it and calls
 * `done`; a throw or a rejection clears it and keeps the message in `error`. A plain return
 * counts as done at once. `reset` forgets both, and the outcome of a promise still running.
 */
export function usePendingAction<Key extends string = string>() {
  const [pending, setPending] = useState<Key | null>(null);
  const [error, setError] = useState<string | null>(null);
  const running = useRef(false);
  const generation = useRef(0);

  const run = useCallback((key: Key, callback: AsyncCallback | undefined, done?: () => void) => {
    if (running.current) return;
    const started = generation.current;
    const fail = (caught: unknown) => {
      if (started !== generation.current) return;
      running.current = false;
      setPending(null);
      setError(messageOf(caught));
    };
    setError(null);
    let result: void | Promise<void>;
    try {
      result = callback?.();
    } catch (caught) {
      fail(caught);
      return;
    }
    if (!(result instanceof Promise)) {
      done?.();
      return;
    }
    running.current = true;
    setPending(key);
    result.then(() => {
      if (started !== generation.current) return;
      running.current = false;
      setPending(null);
      done?.();
    }, fail);
  }, []);

  // Safe during render: it only sets this component's own state, as a latch does.
  const reset = useCallback(() => {
    generation.current += 1;
    running.current = false;
    setPending(null);
    setError(null);
  }, []);

  return { pending, error, run, reset };
}
