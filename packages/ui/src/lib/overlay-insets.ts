import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { VisualTokens } from './visual-tokens';

export interface OverlayInsets {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

/**
 * Collision padding for anything that floats: popovers, dropdowns, context menus. Without
 * it a panel near an edge is only clamped to the viewport, flush against the screen edge on
 * the web and under the notch or home indicator on a device. It is the safe area plus a
 * margin; callers can override it per instance.
 */
export function useOverlayInsets(visual: VisualTokens): OverlayInsets {
  const safeArea = useSafeAreaInsets();
  const margin = visual.surfacePaddingSm;

  return {
    top: safeArea.top + margin,
    bottom: safeArea.bottom + margin,
    left: safeArea.left + margin,
    right: safeArea.right + margin,
  };
}
