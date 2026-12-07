import * as React from 'react';
import { StyleSheet } from 'react-native';
import { useComposedRefs } from '@rn-primitives/hooks';
import * as SelectPrimitive from '@rn-primitives/select';
import { AgentLayer } from '../../lib/agent-control';
import { cn } from '../../lib/cn';
import { withoutClassOverrides } from '../../lib/class-overrides';
import { useInteractionTokens } from '../../lib/interaction-tokens';
import { getFrostedSurface } from '../../parts/frosted-surface';
import { useMotionPolicy } from '../../lib/motion-policy';
import { useNestedOverlay, useOverlayPortalTarget } from '../../parts/overlay-host';
import { useOverlayInsets } from '../../lib/overlay-insets';
import { useRadixContentName } from '../../lib/radix-content-name';
import { useVisualTokens } from '../../lib/visual-tokens';
import { useThemeColors } from '../../lib/theme-colors';
import { shadowStyle, surfaceRadius } from '../../lib/recipes';
import type { ForwardRefComponent } from '../../lib/ref-types';
import { useFormFieldState } from '../form-field/form-field';
import { SelectValueIdContext, type SelectContentProps } from './select-shared';

// The browser options: a Radix listbox at the trigger, with typeahead and arrow keys from
// the primitive. `select-content.tsx` is the native one; the parity test holds the two to
// one signature. There is no sheet here at any width, and no scroll owner of our own:
// Radix caps the list with its available-height variable and scrolls it itself. The
// listbox is named by `label`, or else as its trigger is: the field's label and the value.

interface WebAnimatable {
  animate?: (
    keyframes: Record<string, string | number>[],
    options: { duration: number; easing: string }
  ) => unknown;
}

/** A short rise and fade as the list opens; nothing when motion is reduced. */
function useEntrance(open: boolean) {
  const motion = useMotionPolicy();
  const interaction = useInteractionTokens();
  const ref = React.useRef<SelectPrimitive.ContentRef>(null);
  React.useEffect(() => {
    if (!open || !motion.animationsEnabled || motion.reduceMotion) return;
    // The content is a DOM element; the package compiles without DOM types.
    const element = ref.current as unknown as WebAnimatable | null;
    element?.animate?.(
      [
        { opacity: 0, transform: 'translateY(-4px) scale(0.98)' },
        { opacity: 1, transform: 'translateY(0) scale(1)' },
      ],
      { duration: interaction.motionFast, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }
    );
  }, [interaction.motionFast, motion.animationsEnabled, motion.reduceMotion, open]);
  return ref;
}

export const SelectContent: ForwardRefComponent<SelectPrimitive.ContentRef, SelectContentProps> =
  React.forwardRef(
    (
      {
        className,
        children,
        portalHost,
        position = 'popper',
        insets,
        style: styleProp,
        frosted = false,
        blurIntensity,
        blurTintToken,
        // Sheet-only props: the listbox has typeahead instead of a search field.
        searchable: _searchable,
        searchPlaceholder: _searchPlaceholder,
        emptyText: _emptyText,
        label,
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
      const { open, onOpenChange } = SelectPrimitive.useRootContext();
      const portalTarget = useOverlayPortalTarget(portalHost);
      useNestedOverlay(open, () => onOpenChange(false));
      const entranceRef = useEntrance(open);
      const field = useFormFieldState();
      const valueId = React.useContext(SelectValueIdContext);
      const nameRef = useRadixContentName('listbox', {
        label,
        labelledBy: [field.labelId, valueId].filter(Boolean).join(' '),
      });
      const composedRef = useComposedRefs(entranceRef, nameRef, ref);
      const defaultInsets = useOverlayInsets(visual);
      const resolvedInsets = { ...defaultInsets, ...insets };
      // Radix applies its collision variables to the listbox wrapper, while
      // @rn-primitives renders our visual surface one level inside it. Keep the sizing
      // on that surface as inline CSS: the Viewport's own `width: 100%` otherwise wins
      // class merging and lets the longest option size the outer popper.
      const sizingStyle =
        position === 'popper'
          ? ({
              boxSizing: 'border-box',
              width: 'var(--radix-select-trigger-width)',
              maxWidth: 'var(--radix-select-content-available-width)',
              maxHeight: 'var(--radix-select-content-available-height)',
            } satisfies React.CSSProperties)
          : undefined;

      return (
        <SelectPrimitive.Portal {...portalTarget}>
          <SelectPrimitive.Overlay>
            <AgentLayer
              open={open}
              label={label ?? field.labelText}
              onDismiss={() => onOpenChange(false)}
            >
              <SelectPrimitive.Content
                ref={composedRef}
                position={position}
                insets={resolvedInsets}
                style={
                  {
                    ...sizingStyle,
                    ...StyleSheet.flatten([
                      withoutClassOverrides(
                        {
                          borderRadius: surfaceRadius(visual, 'lg'),
                          borderWidth: visual.borderWidthHairline,
                        },
                        className
                      ),
                      shadowStyle(visual, colors, 'md'),
                      frostedSurface.surfaceStyle,
                      styleProp,
                    ]),
                  } as NonNullable<SelectContentProps['style']>
                }
                className={cn(
                  'border-border relative z-50 overflow-hidden overflow-y-auto overflow-x-hidden',
                  frosted ? 'bg-transparent' : 'bg-popover',
                  props.side === 'bottom' && 'translate-y-1',
                  props.side === 'top' && '-translate-y-1',
                  className
                )}
                {...props}
              >
                {frostedSurface.overlay}
                <SelectPrimitive.Viewport className="p-1">{children}</SelectPrimitive.Viewport>
              </SelectPrimitive.Content>
            </AgentLayer>
          </SelectPrimitive.Overlay>
        </SelectPrimitive.Portal>
      );
    }
  );
SelectContent.displayName = 'SelectContent';
