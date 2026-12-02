import type React from 'react';
import { View } from 'react-native';
import { Text } from '../text';

/**
 * The text half of a labelled `Checkbox` or `Switch`. It renders inside the control's own
 * pressable, so the row is one element: a screen reader reads one checkbox named by
 * this text, and pressing the text toggles it. A label composed beside the control is
 * either a second element or, wrapped in another pressable, a checkbox inside a checkbox.
 */
export function ControlLabel({
  label,
  description,
  leading,
}: {
  label: string;
  description?: string;
  leading?: React.ReactNode;
}) {
  const text = (
    <View className="min-w-0 flex-1 gap-0.5">
      <Text variant="label">{label}</Text>
      {description ? <Text variant="caption">{description}</Text> : null}
    </View>
  );
  if (!leading) return text;
  return (
    <View className="min-w-0 flex-1 flex-row items-center gap-3">
      {/* Decorative: the label already names the control. */}
      <View aria-hidden>{leading}</View>
      {text}
    </View>
  );
}
