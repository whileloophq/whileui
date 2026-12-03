import React from 'react';
import { View, type ViewInstance, type ViewProps } from 'react-native';
import { withoutClassOverrides } from '../../lib/class-overrides';
import { cn } from '../../lib/cn';
import { useVisualTokens } from '../../lib/visual-tokens';
import { tv, type VariantProps } from '../../lib/tv';
import type { ForwardRefComponent } from '../../lib/ref-types';

const progressVariants = tv({
  base: 'h-3 w-full overflow-hidden bg-muted',
  variants: {
    size: {
      sm: 'h-1.5',
      default: 'h-3',
      lg: 'h-5',
    },
  },
  defaultVariants: {
    size: 'default',
  },
});

export interface ProgressProps extends ViewProps, VariantProps<typeof progressVariants> {
  /** Percent done, 0 to 100. Outside that it is clamped; a value that is not finite is 0. */
  value?: number;
  indicatorClassName?: string;
}

const Progress: ForwardRefComponent<ViewInstance, ProgressProps> = React.forwardRef(
  ({ className, value = 0, size, indicatorClassName, style, ...props }, ref) => {
    // A value still loading can arrive as NaN, which drew a full bar announced as NaN.
    const clampedValue = Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 0;
    const { trackRadius } = useVisualTokens();

    return (
      <View
        ref={ref}
        className={cn(progressVariants({ size }), className)}
        style={[withoutClassOverrides({ borderRadius: trackRadius }, className), style]}
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: 100, now: clampedValue }}
        // A progress bar announcing "60 percent" of nothing is not useful, and a
        // progressbar with no name fails WCAG 4.1.2. Callers should say what is
        // progressing; this is the floor, not the answer.
        accessibilityLabel="Progress"
        {...props}
      >
        <View
          className={cn('h-full bg-primary', indicatorClassName)}
          style={[
            withoutClassOverrides({ borderRadius: trackRadius }, indicatorClassName),
            { width: `${clampedValue}%` },
          ]}
        />
      </View>
    );
  }
);

Progress.displayName = 'Progress';

export { Progress, progressVariants };
