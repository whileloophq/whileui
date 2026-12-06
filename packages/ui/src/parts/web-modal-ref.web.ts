import { useCallback, useEffect, useRef, type RefCallback } from 'react';

interface DialogNode {
  getAttribute(name: string): string | null;
  setAttribute(name: string, value: string): void;
  removeAttribute(name: string): void;
}

interface ModalObserver {
  observe(node: DialogNode, options: { attributes: true; attributeFilter: string[] }): void;
  disconnect(): void;
}

type ObserverConstructor = new (update: () => void) => ModalObserver;

/**
 * React Native Web keeps aria-modal on lower modals after removing their dialog role,
 * and its `mergeRefs` discards React 19 ref cleanup functions. Track the observer per
 * host so `ref(null)` and unmount always disconnect it.
 */
export function useWebModalRef(): RefCallback<unknown> | undefined {
  const observerRef = useRef<ModalObserver | null>(null);

  useEffect(
    () => () => {
      observerRef.current?.disconnect();
      observerRef.current = null;
    },
    []
  );

  return useCallback((instance: unknown) => {
    observerRef.current?.disconnect();
    observerRef.current = null;
    if (!instance) return;
    // React Native Web forwards the DOM node through Modal's ref.
    const node = instance as DialogNode;
    const sync = () => {
      if (node.getAttribute('role') === 'dialog') {
        if (node.getAttribute('aria-modal') !== 'true') node.setAttribute('aria-modal', 'true');
      } else if (node.getAttribute('aria-modal') !== null) {
        node.removeAttribute('aria-modal');
      }
    };
    sync();
    const Observer = (globalThis as unknown as { MutationObserver?: ObserverConstructor })
      .MutationObserver;
    if (!Observer) return;
    const observer = new Observer(sync);
    observer.observe(node, { attributes: true, attributeFilter: ['role', 'aria-modal'] });
    observerRef.current = observer;
  }, []);
}
