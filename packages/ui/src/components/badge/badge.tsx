import { createContext, useContext, useMemo } from 'react';
import { View, type ViewProps, type TextProps } from 'react-native';
import { Text } from '../text';
import { cn } from '../../lib/cn';
import { withoutClassOverrides } from '../../lib/class-overrides';
import { tv, type VariantProps } from '../../lib/tv';
import { useVisualTokens } from '../../lib/visual-tokens';
import { typographyStyle } from '../../lib/recipes';

interface BadgeContextValue {
  variant: VariantProps<typeof badgeVariants>['variant'];
}

const BadgeContext = createContext<BadgeContextValue>({
  variant: 'default',
});

const badgeVariants = tv({
  base: 'inline-flex items-center',
  variants: {
    variant: {
      default: 'bg-primary',
      secondary: 'bg-secondary',
      destructive: 'bg-destructive',
      outline: 'border-border bg-transparent',
      success: 'bg-success',
      warning: 'bg-warning',
      info: 'bg-info',
      soft: 'bg-primary-soft',
      'soft-secondary': 'bg-secondary-soft',
      'soft-destructive': 'bg-destructive-soft',
      'soft-success': 'bg-success-soft',
      'soft-warning': 'bg-warning-soft',
      'soft-info': 'bg-info-soft',
    },
  },
  defaultVariants: {
    variant: 'default',
  },
});

const badgeTextVariants = tv({
  base: 'font-semibold',
  variants: {
    variant: {
      default: 'text-primary-foreground',
      secondary: 'text-secondary-foreground',
      destructive: 'text-destructive-foreground',
      outline: 'text-foreground',
      success: 'text-success-foreground',
      warning: 'text-warning-foreground',
      info: 'text-info-foreground',
      soft: 'text-foreground',
      'soft-secondary': 'text-foreground',
      'soft-destructive': 'text-foreground',
      'soft-success': 'text-foreground',
      'soft-warning': 'text-foreground',
      'soft-info': 'text-foreground',
    },
  },
  defaultVariants: {
    variant: 'default',
  },
});

export interface BadgeProps extends ViewProps, VariantProps<typeof badgeVariants> {}

export interface BadgeTextProps extends TextProps, VariantProps<typeof badgeTextVariants> {}

function Badge({ className, variant = 'default', children, style, ...props }: BadgeProps) {
  const visual = useVisualTokens();
  const contextValue = useMemo(() => ({ variant }), [variant]);
  return (
    <BadgeContext.Provider value={contextValue}>
      <View
        className={cn(badgeVariants({ variant }), className)}
        style={[
          withoutClassOverrides(
            {
              borderRadius: visual.badgeRadius,
              paddingHorizontal: visual.badgePaddingX,
              paddingVertical: visual.badgePaddingY,
              ...(variant === 'outline' ? { borderWidth: visual.borderWidthHairline } : null),
            },
            className
          ),
          style,
        ]}
        {...props}
      >
        {children}
      </View>
    </BadgeContext.Provider>
  );
}

function BadgeText({ className, variant: variantProp, style, ...props }: BadgeTextProps) {
  const context = useContext(BadgeContext);
  const visual = useVisualTokens();
  const variant = variantProp ?? context.variant;

  return (
    <Text
      className={cn(badgeTextVariants({ variant }), className)}
      style={[withoutClassOverrides(typographyStyle(visual, 'caption'), className), style]}
      {...props}
    />
  );
}

Badge.displayName = 'Badge';
BadgeText.displayName = 'BadgeText';

export { Badge, BadgeText, badgeVariants, badgeTextVariants };
