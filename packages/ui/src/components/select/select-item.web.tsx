import * as React from 'react';
import { StyleSheet, View } from 'react-native';
import * as SelectPrimitive from '@rn-primitives/select';
import { cn } from '../../lib/cn';
import { CheckGlyph } from '../../parts/check-glyph';
import { withoutClassOverrides } from '../../lib/class-overrides';
import { focusRingInset } from '../../lib/focus-ring';
import { useInteractionTokens } from '../../lib/interaction-tokens';
import { typographyStyle } from '../../lib/recipes';
import type { ForwardRefComponent } from '../../lib/ref-types';
import { useVisualTokens } from '../../lib/visual-tokens';
import { useAgentSelectOption, type SelectItemProps } from './select-shared';

// The browser row. `select-item.tsx` is the native one; the parity test holds the two to
// one signature. Radix owns the selection on web: it marks the chosen row through the
// indicator and keeps the root context's value empty, so this file does not tint the row
// itself. The list is always a popover here, so there is no sheet sizing either.

export const SelectItem: ForwardRefComponent<SelectPrimitive.ItemRef, SelectItemProps> =
  React.forwardRef(({ className, children, style: styleProp, ...props }, ref) => {
    const interaction = useInteractionTokens();
    const visual = useVisualTokens();
    useAgentSelectOption(props);

    return (
      <SelectPrimitive.Item
        ref={ref}
        className={cn(
          'active:bg-state-pressed group relative flex w-full flex-row items-center gap-3 pr-10',
          // A tinted background alone was too faint to find, so focus also draws the ring.
          'focus:bg-state-hover focus:text-foreground cursor-default',
          focusRingInset,
          className
        )}
        style={StyleSheet.flatten([
          withoutClassOverrides(
            {
              borderRadius: visual.radiusSm,
              minHeight: visual.touchTargetMinSize,
              paddingVertical: visual.controlPaddingYSm,
              paddingLeft: visual.controlPaddingXSm,
            },
            className
          ),
          styleProp,
          props.disabled ? { opacity: interaction.disabledOpacity } : null,
        ])}
        {...props}
      >
        <View className="absolute right-3 h-5 w-5 items-center justify-center">
          <SelectPrimitive.ItemIndicator>
            <CheckGlyph size={18} />
          </SelectPrimitive.ItemIndicator>
        </View>
        {children}
        <SelectPrimitive.ItemText
          className="min-w-0 flex-1 text-foreground whitespace-normal break-words"
          style={typographyStyle(visual, 'body')}
        />
      </SelectPrimitive.Item>
    );
  });
SelectItem.displayName = 'SelectItem';
