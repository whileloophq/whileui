import React from 'react';
import {
  View,
  type ViewInstance,
  type ViewProps,
  type TextInstance,
  type TextProps,
} from 'react-native';
import { Text } from '../text';
import { Surface } from '../surface';
import { cn } from '../../lib/cn';
import { withoutClassOverrides } from '../../lib/class-overrides';
import { tv, type VariantProps } from '../../lib/tv';
import type { FrostedSurfaceProps } from '../../parts/frosted-surface';
import { useVisualTokens } from '../../lib/visual-tokens';
import { surfaceRadius, typographyStyle, type ShadowTier } from '../../lib/recipes';
import type { ForwardRefComponent } from '../../lib/ref-types';

const cardVariants = tv({
  base: 'border border-border bg-card',
  variants: {
    padding: {
      none: '',
      sm: '',
      default: '',
      lg: '',
    },
    unstyled: {
      true: 'rounded-none border-0 bg-transparent shadow-none',
      false: '',
    },
  },
  defaultVariants: {
    padding: 'default',
    unstyled: false,
  },
});

export interface CardProps
  extends ViewProps, VariantProps<typeof cardVariants>, FrostedSurfaceProps {
  /** Elevation tier; 'sm' by default, 'none' for flat cards. */
  shadow?: ShadowTier;
  /**
   * For rows that run to the card's edge, such as pressable `DataRow`s: no padding, and
   * what it holds is clipped to its corners, so a pressed first or last row keeps them.
   * The clip is a view inside the card, because clipping the card itself drops its
   * shadow on iOS; lay the rows out as children, not with the card's class.
   * @default false
   */
  flush?: boolean;
}

const Card: ForwardRefComponent<ViewInstance, CardProps> = React.forwardRef(
  (
    {
      className,
      padding,
      unstyled,
      shadow = 'sm',
      flush = false,
      frosted = false,
      blurIntensity,
      blurTintToken,
      style,
      children,
      ...props
    },
    ref
  ) => {
    const visual = useVisualTokens();
    return (
      <Surface
        ref={ref}
        level="base"
        padding={unstyled || flush ? 'none' : (padding ?? 'default')}
        bordered={!unstyled}
        shadow={unstyled ? 'none' : shadow}
        frosted={frosted}
        blurIntensity={blurIntensity}
        blurTintToken={blurTintToken}
        className={cn(cardVariants({ padding, unstyled }), className)}
        style={[unstyled ? { borderRadius: 0 } : null, style]}
        {...props}
      >
        {flush ? (
          // Inside the hairline border, so its corner meets the border's inner edge.
          <View
            style={{
              flexGrow: 1,
              overflow: 'hidden',
              borderRadius: Math.max(surfaceRadius(visual, 'xl') - visual.borderWidthHairline, 0),
            }}
          >
            {children}
          </View>
        ) : (
          children
        )}
      </Surface>
    );
  }
);

Card.displayName = 'Card';

export interface CardHeaderProps extends ViewProps {}

const CardHeader: ForwardRefComponent<ViewInstance, CardHeaderProps> = React.forwardRef(
  ({ className, ...props }, ref) => {
    return <View ref={ref} className={cn('pb-3', className)} {...props} />;
  }
);

CardHeader.displayName = 'CardHeader';

export interface CardTitleProps extends TextProps {}

const CardTitle: ForwardRefComponent<TextInstance, CardTitleProps> = React.forwardRef(
  ({ className, style, ...props }, ref) => {
    const visual = useVisualTokens();
    return (
      <Text
        ref={ref}
        // A heading, so a screen reader can move between cards by title. Without it,
        // apps hand-wrote their own card titles to get the role.
        accessibilityRole="header"
        className={cn('font-semibold text-card-foreground tracking-tight', className)}
        style={[withoutClassOverrides(typographyStyle(visual, 'title'), className), style]}
        {...props}
      />
    );
  }
);

CardTitle.displayName = 'CardTitle';

export interface CardDescriptionProps extends TextProps {}

const CardDescription: ForwardRefComponent<TextInstance, CardDescriptionProps> = React.forwardRef(
  ({ className, style, ...props }, ref) => {
    const visual = useVisualTokens();
    return (
      <Text
        ref={ref}
        className={cn('text-muted-foreground', className)}
        style={[withoutClassOverrides(typographyStyle(visual, 'label'), className), style]}
        {...props}
      />
    );
  }
);

CardDescription.displayName = 'CardDescription';

export interface CardContentProps extends ViewProps {}

const CardContent: ForwardRefComponent<ViewInstance, CardContentProps> = React.forwardRef(
  ({ className, ...props }, ref) => {
    return <View ref={ref} className={cn('pb-3', className)} {...props} />;
  }
);

CardContent.displayName = 'CardContent';

export interface CardFooterProps extends ViewProps {}

const CardFooter: ForwardRefComponent<ViewInstance, CardFooterProps> = React.forwardRef(
  ({ className, ...props }, ref) => {
    return <View ref={ref} className={cn('flex-row items-center pt-1', className)} {...props} />;
  }
);

CardFooter.displayName = 'CardFooter';

export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter, cardVariants };
