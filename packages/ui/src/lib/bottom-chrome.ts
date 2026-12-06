import {
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
} from 'react';
import { Dimensions, type LayoutChangeEvent, type ViewInstance } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

// The bars along the screen's bottom edge, each by how far up from that edge it reaches.
// `ToastContainer` clears bottom bars and any composer directly above them.

interface MeasuredBar {
  depth: number;
  gap: number;
  tolerance: number;
  composer: boolean;
  keyboardHeight: number;
}

const bars = new Map<object, MeasuredBar>();
const listeners = new Set<() => void>();
let tallest = 0;

function publish(): void {
  let edge = 0;
  for (const bar of bars.values()) {
    if (!bar.composer && bar.gap <= bar.tolerance) edge = Math.max(edge, bar.depth);
  }
  let next = edge;
  for (const bar of bars.values()) {
    if (bar.composer && bar.gap <= Math.max(edge, bar.keyboardHeight) + bar.tolerance) {
      next = Math.max(next, bar.depth);
    }
  }
  if (next === tallest) return;
  tallest = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function readTallest(): number {
  return tallest;
}

/** How far up from the bottom edge the tallest bar reaches, in points; 0 when none is mounted. */
export function useBottomChromeHeight(): number {
  return useSyncExternalStore(subscribe, readTallest, readTallest);
}

/**
 * How far above the bottom edge a bar's own bottom may sit and still be bottom chrome,
 * past the home indicator's inset: a floating nav is lifted a little off the edge.
 */
const EDGE_SLACK = 24;

/**
 * Reports a bar to the registry while its bottom sits at the screen's bottom edge. The
 * same nav drawn inside a card, as a catalog draws one, is somewhere else and reports
 * nothing. Put `ref` and `onLayout` on the bar's outermost view; `onLayout` calls the one
 * passed in first.
 */
export function useReportBottomChrome(
  onLayout?: (event: LayoutChangeEvent) => void,
  { composer = false, keyboardHeight = 0 } = {}
): {
  ref: RefObject<ViewInstance | null>;
  onLayout: (event: LayoutChangeEvent) => void;
} {
  const ref = useRef<ViewInstance>(null);
  // Read without the hook, which throws outside a provider: a bar works without one.
  const insetBottom = useContext(SafeAreaInsetsContext)?.bottom ?? 0;
  const [key] = useState(() => ({}));
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      bars.delete(key);
      publish();
    };
  }, [key]);

  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => {
      onLayout?.(event);
      ref.current?.measureInWindow((_x, top, _width, height) => {
        if (!mounted.current) return;
        const windowHeight = Dimensions.get('window').height;
        const gap = windowHeight - (top + height);
        if (height > 0 && gap >= -1) {
          bars.set(key, {
            depth: windowHeight - top,
            gap,
            tolerance: insetBottom + EDGE_SLACK,
            composer,
            keyboardHeight,
          });
        } else {
          bars.delete(key);
        }
        publish();
      });
    },
    [composer, insetBottom, key, keyboardHeight, onLayout]
  );

  return { ref, onLayout: handleLayout };
}
