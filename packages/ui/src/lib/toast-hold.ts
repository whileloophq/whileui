// Toasts wait while something else on screen is moving, so only one thing moves at a time:
// a form route that is saving and about to slide away holds them until it has gone.
// Module state rather than context, so a hold works whether or not the app has a
// `ToastProvider`, and from a route that sits outside it.

let holds = 0;
const listeners = new Set<() => void>();

function notify(): void {
  listeners.forEach((listener) => listener());
}

/**
 * Holds new toasts back until the returned function runs; `ToastProvider` queues them and
 * shows them when the last hold is released. Releasing twice counts once.
 */
export function holdToasts(): () => void {
  holds += 1;
  notify();
  let released = false;
  return () => {
    if (released) return;
    released = true;
    holds -= 1;
    notify();
  };
}

/** True while any hold is active. */
export function toastsHeld(): boolean {
  return holds > 0;
}

/** Calls `listener` when a hold is taken or released; returns the unsubscribe. */
export function subscribeToastHolds(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
