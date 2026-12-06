import React, { useEffect } from 'react';
import {
  AccessibilityInfo,
  Platform,
  StyleSheet,
  View,
  type ViewInstance,
  type ViewProps,
  type TextInstance,
  type TextProps,
} from 'react-native';
import { Text } from '../text';
import { cn } from '../../lib/cn';
import { textOfNode } from '../../lib/node-text';
import { hasOutlineBorderClass, withoutClassOverrides } from '../../lib/class-overrides';
import { tv, type VariantProps } from '../../lib/tv';
import { useVisualTokens } from '../../lib/visual-tokens';
import { surfacePadding, surfaceRadius, typographyStyle } from '../../lib/recipes';
import type { ForwardRefComponent } from '../../lib/ref-types';

const alertVariants = tv({
  base: 'w-full bg-transparent',
  variants: {
    variant: {
      default: 'border-border',
      destructive: 'border-destructive-soft-border',
      success: 'border-success-soft-border',
      warning: 'border-warning-soft-border',
      info: 'border-info-soft-border',
    },
  },
  defaultVariants: {
    variant: 'default',
  },
});

export interface AlertProps extends ViewProps, VariantProps<typeof alertVariants> {
  /**
   * Speak the alert when it appears, for alerts shown in response to an action such as a
   * failed submit. Android and the web already read it through the live region; iOS has
   * none, so this announces its text once. Leave it off for alerts that are part of a
   * screen's content, or every visit would read them aloud.
   */
  announce?: boolean;
  /**
   * Drawn before the title and description, level with the title. Give an icon font its
   * colour from `useIconColors()` and mark it `aria-hidden`, so it is not read as text.
   */
  icon?: React.ReactNode;
}

const Alert: ForwardRefComponent<ViewInstance, AlertProps> = React.forwardRef(
  ({ className, variant, style, announce = false, icon, children, ...props }, ref) => {
    const visual = useVisualTokens();
    const classes = cn(alertVariants({ variant }), icon && 'flex-row items-start gap-3', className);
    const borderWidth = StyleSheet.flatten(style)?.borderWidth;
    const boxed = borderWidth !== undefined ? borderWidth > 0 : hasOutlineBorderClass(classes);
    const padding = surfacePadding(visual, 'sm');
    const tokenStyle = boxed
      ? { padding, borderRadius: surfaceRadius(visual, 'lg') }
      : { paddingVertical: padding };

    useEffect(() => {
      if (!announce || Platform.OS !== 'ios') return;
      // The title and description read as two sentences.
      const message = textOfNode(children, '. ');
      if (message) AccessibilityInfo.announceForAccessibility(message);
      // eslint-disable-next-line react-hooks/exhaustive-deps -- once per alert, by design
    }, []);

    return (
      <View
        ref={ref}
        // A status message that appears is announced without focus moving to it. Set
        // before the spread so a decorative note can opt out.
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        className={classes}
        style={[withoutClassOverrides(tokenStyle, className), style]}
        {...props}
      >
        {icon ? (
          <>
            {icon}
            <View className="flex-1">{children}</View>
          </>
        ) : (
          children
        )}
      </View>
    );
  }
);

Alert.displayName = 'Alert';

export interface AlertTitleProps extends TextProps {}

const AlertTitle: ForwardRefComponent<TextInstance, AlertTitleProps> = React.forwardRef(
  ({ className, style, ...props }, ref) => {
    const visual = useVisualTokens();
    return (
      <Text
        ref={ref}
        className={cn('mb-0.5 font-semibold text-foreground', className)}
        style={[withoutClassOverrides(typographyStyle(visual, 'body'), className), style]}
        {...props}
      />
    );
  }
);

AlertTitle.displayName = 'AlertTitle';

export interface AlertDescriptionProps extends TextProps {}

const AlertDescription: ForwardRefComponent<TextInstance, AlertDescriptionProps> = React.forwardRef(
  ({ className, style, ...props }, ref) => {
    const visual = useVisualTokens();
    return (
      <Text
        ref={ref}
        className={cn('text-muted-foreground leading-snug', className)}
        style={[withoutClassOverrides(typographyStyle(visual, 'body'), className), style]}
        {...props}
      />
    );
  }
);

AlertDescription.displayName = 'AlertDescription';

export { Alert, AlertTitle, AlertDescription, alertVariants };
