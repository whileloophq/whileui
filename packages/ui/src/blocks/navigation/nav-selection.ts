import { Platform } from 'react-native';
import { useSingleSelection, type SingleSelection } from '../../behavior/single-selection';

/**
 * On the web an app's navigation is a `navigation` landmark around its `tablist`, named as
 * the bar is so several on a page stay apart, and a screen reader reaches it from the
 * landmarks list as on any site. iOS and Android have no landmarks, and a named view
 * around the tabs would be read twice on Android; there the tabs are the whole story.
 */
export function navLandmark(label: string | undefined): {
  role?: 'navigation';
  'aria-label'?: string;
} {
  return Platform.OS === 'web' ? { role: 'navigation', 'aria-label': label } : {};
}

/**
 * The behavior every app navigation shares, whatever it looks like: its items are tabs
 * named by the bar's label, and a second press on the tab showing returns its stack to the
 * top. A bottom bar and a side rail drawing the same items give agents the same control.
 */
export function useNavSelection({
  items,
  value,
  onValueChange,
  label,
  orientation,
}: {
  items: readonly { key: string; label: string }[];
  value: string;
  onValueChange: (key: string) => void;
  label?: string;
  orientation?: 'horizontal' | 'vertical';
}): SingleSelection {
  return useSingleSelection({
    items: items.map((item) => ({ id: item.key, label: item.label })),
    role: 'tab',
    orientation,
    label,
    value,
    onValueChange,
    reselect: true,
  });
}
