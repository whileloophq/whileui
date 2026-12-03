import * as React from 'react';
import { StyleSheet, type ViewStyle } from 'react-native';
import * as PopoverPrimitive from '@rn-primitives/popover';
import { cn } from '../../lib/cn';
import { withoutClassOverrides } from '../../lib/class-overrides';
import { getFrostedSurface } from '../../parts/frosted-surface';
import { useNestedOverlay, useOverlayPortalTarget } from '../../parts/overlay-host';
import { useOverlayInsets } from '../../lib/overlay-insets';
import { useKeyboardHeight } from '../../lib/keyboard-height';
import { useVisualTokens } from '../../lib/visual-tokens';
import { useThemeColors } from '../../lib/theme-colors';
import { shadowStyle, surfacePadding, surfaceRadius } from '../../lib/recipes';
import type { ForwardRefComponent } from '../../lib/ref-types';
import type { PopoverContentProps } from './popover-shared';

// The native panel. `popover-content.web.tsx` is the browser one; the parity test holds
// the two to one signature.

export const PopoverContent: ForwardRefComponent<PopoverPrimitive.ContentRef, PopoverContentProps> =
  React.forwardRef(
    (
      {
        className,
        align = 'center',
        sideOffset = 4,
        insets,
        portalHost,
        children,
        style,
        frosted = false,
        blurIntensity,
        blurTintToken,
        ...props
      },
      ref
    ) => {
      const visual = useVisualTokens();
      const colors = useThemeColors();
      const frostedSurface = getFrostedSurface(visual, colors, {
        frosted,
        blurIntensity,
        blurTintToken,
        defaultTintToken: 'popover',
        defaultBlurPreset: 'subtle',
      });
      const { open, onOpenChange } = PopoverPrimitive.useRootContext();
      const portalTarget = useOverlayPortalTarget(portalHost);
      useNestedOverlay(open, () => onOpenChange(false));
      // Keeps the panel off the screen edge and out from under the notch.
      const defaultInsets = useOverlayInsets(visual);
      // A field inside the popover brings up the keyboard, which covered the popover when it
      // opened below its trigger: the keyboard counts as the bottom edge it stays inside.
      const keyboardHeight = useKeyboardHeight();
      const merged = { ...defaultInsets, ...insets };
      const resolvedInsets = {
        ...merged,
        bottom: Math.max(merged.bottom ?? 0, keyboardHeight + sideOffset),
      };
      const resolvedStyle = StyleSheet.flatten([
        contentStyles,
        withoutClassOverrides(
          {
            borderRadius: surfaceRadius(visual, 'lg'),
            borderWidth: visual.borderWidthHairline,
            padding: surfacePadding(visual, 'sm'),
          },
          className
        ),
        shadowStyle(visual, colors, 'md'),
        frostedSurface.surfaceStyle,
        style,
      ]) as ViewStyle;

      return (
        <PopoverPrimitive.Portal {...portalTarget}>
          <PopoverPrimitive.Overlay style={StyleSheet.absoluteFill}>
            <PopoverPrimitive.Content
              ref={ref}
              align={align}
              sideOffset={sideOffset}
              insets={resolvedInsets}
              className={cn(
                'z-50 w-72 border-border relative overflow-hidden',
                frosted ? 'bg-transparent' : 'bg-popover',
                'data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1',
                className
              )}
              style={resolvedStyle}
              {...props}
            >
              {frostedSurface.overlay}
              {children}
            </PopoverPrimitive.Content>
          </PopoverPrimitive.Overlay>
        </PopoverPrimitive.Portal>
      );
    }
  );
PopoverContent.displayName = 'PopoverContent';

const contentStyles: ViewStyle = {
  position: 'absolute',
};
