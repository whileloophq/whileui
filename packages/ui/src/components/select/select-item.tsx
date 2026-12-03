import * as React from 'react';
import { StyleSheet, View } from 'react-native';
import * as SelectPrimitive from '@rn-primitives/select';
import { cn } from '../../lib/cn';
import { CheckGlyph } from '../../parts/check-glyph';
import { withoutClassOverrides } from '../../lib/class-overrides';
import { useInteractionTokens } from '../../lib/interaction-tokens';
import { touchHitSlop, typographyStyle } from '../../lib/recipes';
import type { ForwardRefComponent } from '../../lib/ref-types';
import { useVisualTokens } from '../../lib/visual-tokens';
import {
  SelectPresentationContext,
  useAgentSelectOption,
  type SelectItemProps,
} from './select-shared';

// The native row. `select-item.web.tsx` is the browser one; the parity test holds the
// two to one signature. Native knows the choice from the root context and tints the
// chosen row itself; a sheet row is touched, not pointed at, so it is taller and wider.

export const SelectItem: ForwardRefComponent<SelectPrimitive.ItemRef, SelectItemProps> =
  React.forwardRef(({ className, children, style: styleProp, ...props }, ref) => {
    const interaction = useInteractionTokens();
    const visual = useVisualTokens();
    useAgentSelectOption(props);
    const presentation = React.useContext(SelectPresentationContext);
    const { value } = SelectPrimitive.useRootContext();
    const sheet = presentation === 'sheet';
    const selected = value?.value === props.value;

    // A sheet is touched, not pointed at: rows as tall as a default control.
    const rowHeight = sheet
      ? Math.max(visual.touchTargetMinSize, visual.controlHeightDefault + 4)
      : visual.touchTargetMinSize;
    return (
      <SelectPrimitive.Item
        ref={ref}
        className={cn(
          'active:bg-state-pressed group relative flex w-full flex-row items-center gap-3 pr-10',
          selected && 'bg-primary-soft',
          className
        )}
        style={StyleSheet.flatten([
          withoutClassOverrides(
            {
              borderRadius: visual.radiusSm,
              minHeight: rowHeight,
              paddingVertical: visual.controlPaddingYSm,
              paddingLeft: sheet ? visual.controlPaddingXDefault : visual.controlPaddingXSm,
            },
            className
          ),
          styleProp,
          props.disabled ? { opacity: interaction.disabledOpacity } : null,
        ])}
        hitSlop={touchHitSlop(rowHeight)}
        {...props}
      >
        <View className="absolute right-3 h-5 w-5 items-center justify-center">
          <SelectPrimitive.ItemIndicator>
            <CheckGlyph size={18} />
          </SelectPrimitive.ItemIndicator>
        </View>
        {children}
        <SelectPrimitive.ItemText
          className="min-w-0 flex-1 text-foreground"
          style={typographyStyle(visual, 'body')}
        />
      </SelectPrimitive.Item>
    );
  });
SelectItem.displayName = 'SelectItem';
