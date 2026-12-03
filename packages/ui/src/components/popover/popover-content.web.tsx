import * as React from 'react';
import { StyleSheet, type ViewStyle } from 'react-native';
import { useComposedRefs } from '@rn-primitives/hooks';
import * as PopoverPrimitive from '@rn-primitives/popover';
import { cn } from '../../lib/cn';
import { withoutClassOverrides } from '../../lib/class-overrides';
import { getFrostedSurface } from '../../parts/frosted-surface';
import { useNestedOverlay, useOverlayPortalTarget } from '../../parts/overlay-host';
import { useOverlayInsets } from '../../lib/overlay-insets';
import { useRadixContentName } from '../../lib/radix-content-name';
import { useVisualTokens } from '../../lib/visual-tokens';
import { useThemeColors } from '../../lib/theme-colors';
import { shadowStyle, surfacePadding, surfaceRadius } from '../../lib/recipes';
import type { ForwardRefComponent } from '../../lib/ref-types';
import { PopoverTriggerIdContext, type PopoverContentProps } from './popover-shared';

// The browser panel, inside the non-modal dialog Radix draws. `popover-content.tsx` is the
// native one; the parity test holds the two to one signature.
//
// The dialog is named by its trigger, or by the content's `aria-label` or
// `aria-labelledby`, which go on the dialog rather than on the panel inside it.
//
// `insets` reaches the primitive and stops there: its web build destructures it away and
// hands Radix a fixed allowlist with no room for `collisionPadding`, so a web popover next
// to an edge still lands flush against it.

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
        'aria-label': ariaLabel,
        'aria-labelledby': ariaLabelledBy,
        accessibilityLabel,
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
      const defaultInsets = useOverlayInsets(visual);
      const resolvedInsets = { ...defaultInsets, ...insets };
      const triggerId = React.useContext(PopoverTriggerIdContext);
      const nameRef = useRadixContentName('dialog', {
        label: ariaLabel ?? accessibilityLabel,
        labelledBy: ariaLabelledBy ?? triggerId,
      });
      const composedRef = useComposedRefs(nameRef, ref);
      const resolvedStyle = StyleSheet.flatten([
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
          <PopoverPrimitive.Overlay>
            <PopoverPrimitive.Content
              ref={composedRef}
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
