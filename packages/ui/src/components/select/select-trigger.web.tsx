import * as React from 'react';
import { StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';
import { useComposedRefs } from '@rn-primitives/hooks';
import * as SelectPrimitive from '@rn-primitives/select';
import { Pressable } from '../pressable';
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
  SelectValueIdContext,
  useAgentSelectTrigger,
  useTurn,
  type SelectTriggerProps,
  type SelectTriggerRef,
} from './select-shared';

// The browser trigger: a combobox, as Radix means it. `select-trigger.tsx` is the native
// one; the parity test holds the two to one signature.
//
// The primitive's web trigger renders its own Pressable with `role="button"` and drops
// any `role` it is given, while Radix puts the combobox attributes on it
// (`aria-autocomplete`, `aria-controls`, `aria-expanded`), which a button may not carry:
// axe failed every Select on `aria-allowed-attr`. With `asChild` the element is ours, and
// a child's props win over the Slot's, so the role is ours too.
//
// A combobox takes no name from its content, so it points `aria-labelledby` at the
// FormField's label, when there is one, and at the value's text: the name a button got
// from its text ("Choose a language"). Not at itself: a combobox inside a name
// contributes its value, and axe computed none. The listbox is named the same way.

export const SelectTrigger: ForwardRefComponent<SelectTriggerRef, SelectTriggerProps> =
  React.forwardRef(
    (
      {
        className,
        children,
        style: styleProp,
        disabled,
        'aria-invalid': ariaInvalid,
        'aria-label': ariaLabel,
        'aria-labelledby': ariaLabelledBy,
        accessibilityLabel,
        // Ignored: the browser trigger always renders its own child, to own the combobox role.
        asChild: _asChild,
        ...props
      },
      ref
    ) => {
      const interaction = useInteractionTokens();
      const visual = useVisualTokens();
      const field = useFormFieldState();
      const valueId = React.useContext(SelectValueIdContext);
      const effectiveDisabled = disabled ?? field.disabled;
      const { onOpenChange } = SelectPrimitive.useRootContext();
      useAgentSelectTrigger({
        // The FormLabel before the caller's name: SelectField names its trigger "Group,
        // Flatmates" for screen readers, and an agent needs a name that holds still.
        label: () => field.labelText ?? ariaLabel ?? accessibilityLabel ?? undefined,
        disabled: effectiveDisabled,
        openList: () => onOpenChange(true),
      });
      const { open, setTriggerPosition } = SelectPrimitive.useRootContext();
      const triggerRef = React.useRef<SelectTriggerRef>(null);
      const composedRef = useComposedRefs(triggerRef, ref);
      useDismissKeyboardOnOpen(open, triggerRef, setTriggerPosition);
      const turn = useTurn(open);

      const named = ariaLabel ?? accessibilityLabel;
      const labelledBy =
        ariaLabelledBy ??
        (named ? undefined : [field.labelId, valueId].filter(Boolean).join(' ') || undefined);

      return (
        <SelectPrimitive.Trigger ref={composedRef} disabled={effectiveDisabled} asChild>
          <Pressable
            role="combobox"
            aria-label={named}
            aria-labelledby={labelledBy}
            // Radix opens the list from pointer and key events, not `onPress`, so the base
            // sees no press handler and would take it out of the Tab order.
            tabIndex={effectiveDisabled ? -1 : 0}
            className={cn(
              'border-border bg-muted flex w-full flex-row items-center justify-between gap-2 shadow-sm active:bg-state-pressed',
              field.invalid && 'border-destructive',
              focusRing,
              className
            )}
            style={StyleSheet.flatten([
              withoutClassOverrides(fieldRecipe(visual, 'default'), className),
              styleProp,
              effectiveDisabled ? { opacity: interaction.disabledOpacity } : null,
            ])}
            disabled={effectiveDisabled}
            disabledFeedback="none"
            aria-invalid={ariaInvalid ?? field.invalid}
            hitSlop={controlHitSlop(visual, 'default')}
            {...props}
          >
            <>{children}</>
            <Animated.View testID="select-chevron" aria-hidden style={turn}>
              <ChevronGlyph direction="down" size={12} className="border-muted-foreground" />
            </Animated.View>
          </Pressable>
        </SelectPrimitive.Trigger>
      );
    }
  );
SelectTrigger.displayName = 'SelectTrigger';
