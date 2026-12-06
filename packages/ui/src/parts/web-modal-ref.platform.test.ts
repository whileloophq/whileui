import { renderHook } from '../test/render';
import type * as NativeModal from './web-modal-ref';
import { useWebModalRef } from './web-modal-ref.web';
import type * as WebModal from './web-modal-ref.web';

type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

const modalPair: Same<typeof NativeModal, typeof WebModal> = true;

test('web modal semantics keep the native ref signature', () => {
  expect(modalPair).toBe(true);
});

test('disconnects the MutationObserver on ref(null) without relying on React 19 ref cleanup', async () => {
  const observe = jest.fn();
  const disconnect = jest.fn();
  const realObserver = (globalThis as { MutationObserver?: unknown }).MutationObserver;
  class FakeObserver {
    observe = observe;
    disconnect = disconnect;
  }
  (globalThis as { MutationObserver?: unknown }).MutationObserver = FakeObserver;

  try {
    const attrs = new Map<string, string>([
      ['role', 'dialog'],
      ['aria-modal', 'true'],
    ]);
    const node = {
      getAttribute: (name: string) => attrs.get(name) ?? null,
      setAttribute: (name: string, value: string) => attrs.set(name, value),
      removeAttribute: (name: string) => attrs.delete(name),
    };

    const { result, unmount } = await renderHook(() => useWebModalRef());
    // Simulate react-native-web mergeRefs: ignores return value and calls ref(null) on detach.
    result.current?.(node);
    expect(observe).toHaveBeenCalledTimes(1);
    expect(disconnect).toHaveBeenCalledTimes(0);

    result.current?.(null);
    expect(disconnect).toHaveBeenCalledTimes(1);

    // Also disconnects if unmounted directly while attached.
    result.current?.(node);
    await unmount();
    expect(disconnect).toHaveBeenCalledTimes(2);
  } finally {
    (globalThis as { MutationObserver?: unknown }).MutationObserver = realObserver;
  }
});
