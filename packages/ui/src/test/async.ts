import { act } from './render';

/** A callback that returns a promise the test settles: `finish` or `fail`. */
export function pendingCallback() {
  const calls: { finish: () => void; fail: (error: Error) => void }[] = [];
  const callback = jest.fn(
    () =>
      new Promise<void>((resolve, reject) => {
        calls.push({ finish: resolve, fail: reject });
      })
  );
  return {
    callback,
    finish: () => act(async () => calls[calls.length - 1].finish()),
    fail: (error = new Error('Offline')) => act(async () => calls[calls.length - 1].fail(error)),
  };
}

/**
 * Lets a task pass. Jest fails the test on a rejection nobody handled by then, so a test
 * that ends with this proves the component caught it.
 */
export function nextTask() {
  return act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));
}
