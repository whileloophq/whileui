import { useSingleSelection, type SingleSelection } from '../../behavior/single-selection';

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
