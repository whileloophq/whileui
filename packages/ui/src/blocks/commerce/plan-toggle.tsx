import { View, type ViewProps } from 'react-native';
import { Badge, BadgeText } from '../../components/badge';
import {
  SegmentedControl,
  SegmentedControlItem,
  SegmentedControlItemText,
} from '../../components/segmented-control';

export type PlanToggleValue = 'monthly' | 'annual';

export interface PlanToggleProps extends ViewProps {
  /** The chosen billing period. */
  value: PlanToggleValue;
  monthlyLabel?: string;
  annualLabel?: string;
  annualDiscount?: string;
  /** Called with the period the user chose. Without it the toggle is read-only. */
  onValueChange?: (value: PlanToggleValue) => void;
  className?: string;
}

/**
 * A billing-period chooser: a two-segment `SegmentedControl`, so it is a radio group with
 * one Tab stop and the arrow keys, sized and themed like every other segmented control.
 */
export function PlanToggle({
  value,
  monthlyLabel = 'Monthly',
  annualLabel = 'Annual',
  annualDiscount,
  onValueChange,
  ...props
}: PlanToggleProps) {
  return (
    <SegmentedControl
      value={value}
      onValueChange={(next) => onValueChange?.(next as PlanToggleValue)}
      disabled={!onValueChange}
      wrap={false}
      size="compact"
      // The group's name, so a screen reader says what the two choices are for.
      accessibilityLabel="Billing period"
      {...props}
    >
      <SegmentedControlItem value="monthly">
        <SegmentedControlItemText>{monthlyLabel}</SegmentedControlItemText>
      </SegmentedControlItem>
      <SegmentedControlItem value="annual">
        <View className="flex-row items-center gap-2">
          <SegmentedControlItemText>{annualLabel}</SegmentedControlItemText>
          {annualDiscount ? (
            <Badge variant="success">
              <BadgeText>{annualDiscount}</BadgeText>
            </Badge>
          ) : null}
        </View>
      </SegmentedControlItem>
    </SegmentedControl>
  );
}
