import * as React from 'react';
import { StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';
import { useComposedRefs } from '@rn-primitives/hooks';
import * as SelectPrimitive from '@rn-primitives/select';
import { cn } from '../../lib/cn';
import { ChevronGlyph } from '../../parts/chevron-glyph';
import { withoutClassOverrides } from '../../lib/class-overrides';
import { useDismissKeyboardOnOpen } from '../../lib/dismiss-keyboard-on-open';
import { focusRing } from '../../lib/focus-ring';
import { useInteractionTokens } from '../../lib/interaction-tokens';
import { useVisualTokens } from '../../lib/visual-tokens';
import { controlHitSlop, fieldRecipe } from '../../lib/recipes';
import type { ForwardRefComponent } from '../../lib/ref-types';
import { useFormFieldState } from '../form-field/form-field';
import {
  useAgentSelectTrigger,
  useTurn,
  type SelectTriggerProps,
  type SelectTriggerRef,
} from './select-shared';

// The native trigger: the primitive's own Pressable, a button. `select-trigger.web.tsx` is
// the browser one, a combobox; the parity test holds the two to one signature.

export const SelectTrigger: ForwardRefComponent<SelectTriggerRef, SelectTriggerProps> =
  React.forwardRef(
    (
      { className, children, style: styleProp, disabled, 'aria-invalid': ariaInvalid, ...props },
      ref
    ) => {
      const interaction = useInteractionTokens();
      const visual = useVisualTokens();
      const field = useFormFieldState();
      const effectiveDisabled = disabled ?? field.disabled;
      const { open, onOpenChange, setTriggerPosition } = SelectPrimitive.useRootContext();
      const triggerRef = React.useRef<SelectTriggerRef>(null);
      // Measured as it opens, as the primitive's own press does, so the list sits beside it.
      useAgentSelectTrigger({
        // The FormLabel before the caller's name: SelectField names its trigger "Group,
        // Flatmates" for screen readers, and an agent needs a name that holds still.
        label: () =>
          field.labelText ?? props['aria-label'] ?? props.accessibilityLabel ?? undefined,
        disabled: effectiveDisabled,
        openList: () => {
          triggerRef.current?.measure((_x, _y, width, height, pageX, pageY) => {
            setTriggerPosition({ width, height, pageX, pageY });
          });
          onOpenChange(true);
        },
      });
      const composedRef = useComposedRefs(triggerRef, ref);
      useDismissKeyboardOnOpen(open, triggerRef, setTriggerPosition);
      const turn = useTurn(open);

      return (
        <SelectPrimitive.Trigger
          ref={composedRef}
          className={cn(
            'border-border bg-muted flex w-full flex-row items-center justify-between gap-2 shadow-sm active:bg-state-pressed',
            field.invalid && 'border-destructive',
            focusRing,
            className
          )}
          // Flattened, not an array. On web this primitive is merged through a Slot that
          // spreads `style`, and spreading an array yields { 0: …, 1: … } — numeric keys
          // that reach the DOM as indexed style properties and throw. The Select rendered
          // nothing at all on web because of this.
          style={StyleSheet.flatten([
            withoutClassOverrides(fieldRecipe(visual, 'default'), className),
            styleProp,
            effectiveDisabled ? { opacity: interaction.disabledOpacity } : null,
          ])}
          disabled={effectiveDisabled}
          aria-invalid={ariaInvalid ?? field.invalid}
          hitSlop={controlHitSlop(visual, 'default')}
          {...props}
        >
          <>{children}</>
          <Animated.View testID="select-chevron" aria-hidden style={turn}>
            <ChevronGlyph direction="down" size={12} className="border-muted-foreground" />
          </Animated.View>
        </SelectPrimitive.Trigger>
      );
    }
  );
SelectTrigger.displayName = 'SelectTrigger';
