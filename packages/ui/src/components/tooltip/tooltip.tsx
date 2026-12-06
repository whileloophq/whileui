import * as React from 'react';
import { Platform, StyleSheet, type ViewStyle } from 'react-native';
import { Text } from '../text';
import * as TooltipPrimitive from '@rn-primitives/tooltip';
import { plainTextChildren } from '../../lib/node-text';
import { cn } from '../../lib/cn';
import { withoutClassOverrides } from '../../lib/class-overrides';
import { useOverlayPortalTarget } from '../../parts/overlay-host';
import { useVisualTokens } from '../../lib/visual-tokens';
import { useThemeColors } from '../../lib/theme-colors';
import { shadowStyle, surfaceRadius, typographyStyle } from '../../lib/recipes';
import type { ForwardRefComponent } from '../../lib/ref-types';

export interface TooltipProps {
  onOpenChange?: (open: boolean) => void;
  delayDuration?: number;
  skipDelayDuration?: number;
  disableHoverableContent?: boolean;
  children: React.ReactNode;
}

export interface TooltipTriggerProps extends React.ComponentPropsWithoutRef<
  typeof TooltipPrimitive.Trigger
> {
  className?: string;
}

export interface TooltipContentProps extends React.ComponentPropsWithoutRef<
  typeof TooltipPrimitive.Content
> {
  className?: string;
  portalHost?: string;
}

function Tooltip({
  onOpenChange,
  delayDuration,
  skipDelayDuration,
  disableHoverableContent,
  children,
}: TooltipProps) {
  return (
    <TooltipPrimitive.Root
      onOpenChange={onOpenChange}
      delayDuration={delayDuration}
      skipDelayDuration={skipDelayDuration}
      disableHoverableContent={disableHoverableContent}
    >
      {children}
    </TooltipPrimitive.Root>
  );
}

const TooltipTrigger: ForwardRefComponent<TooltipPrimitive.TriggerRef, TooltipTriggerProps> =
  React.forwardRef(({ className, ...props }, ref) => (
    <TooltipPrimitive.Trigger ref={ref} className={cn(className)} {...props} />
  ));
TooltipTrigger.displayName = 'TooltipTrigger';

const TooltipContent: ForwardRefComponent<TooltipPrimitive.ContentRef, TooltipContentProps> =
  React.forwardRef(({ className, sideOffset = 4, portalHost, children, style, ...props }, ref) => {
    const visual = useVisualTokens();
    const colors = useThemeColors();
    const portalTarget = useOverlayPortalTarget(portalHost);
    const resolvedStyle = StyleSheet.flatten([
      Platform.OS === 'web' ? undefined : contentStyles,
      withoutClassOverrides(
        {
          borderRadius: surfaceRadius(visual, 'md'),
          borderWidth: visual.borderWidthHairline,
          borderColor: colors.border,
          paddingHorizontal: visual.controlPaddingXSm,
          paddingVertical: visual.controlPaddingYSm,
        },
        className
      ),
      shadowStyle(visual, colors, 'md'),
      style,
    ]) as ViewStyle;

    return (
      <TooltipPrimitive.Portal {...portalTarget}>
        <TooltipPrimitive.Overlay
          style={Platform.OS !== 'web' ? StyleSheet.absoluteFill : undefined}
        >
          <TooltipPrimitive.Content
            ref={ref}
            sideOffset={sideOffset}
            className={cn(
              'z-50 overflow-hidden bg-primary',
              'data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1',
              className
            )}
            style={resolvedStyle}
            {...props}
          >
            {plainTextChildren(children) !== undefined ? (
              <Text className="text-primary-foreground" style={typographyStyle(visual, 'caption')}>
                {children}
              </Text>
            ) : (
              children
            )}
          </TooltipPrimitive.Content>
        </TooltipPrimitive.Overlay>
      </TooltipPrimitive.Portal>
    );
  });
TooltipContent.displayName = 'TooltipContent';

const contentStyles: ViewStyle = {
  position: 'absolute',
};

export { Tooltip, TooltipTrigger, TooltipContent };
