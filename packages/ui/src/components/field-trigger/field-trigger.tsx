import React from 'react';
import { View, type ViewInstance } from 'react-native';
import Animated from 'react-native-reanimated';
import { ChevronGlyph } from '../../parts/chevron-glyph';
import { cn } from '../../lib/cn';
import { withoutClassOverrides } from '../../lib/class-overrides';
import { focusRing } from '../../lib/focus-ring';
import { useInteractionTokens } from '../../lib/interaction-tokens';
import { controlHitSlop, fieldRecipe, typographyStyle } from '../../lib/recipes';
import type { ForwardRefComponent } from '../../lib/ref-types';
import { useVisualTokens } from '../../lib/visual-tokens';
import { fieldDescriptionProps, useFormFieldState } from '../form-field/form-field';
import { Pressable, type PressableProps } from '../pressable';
import { useTurn } from '../select/select-shared';
import { Text } from '../text';

export interface FieldTriggerProps extends Omit<PressableProps, 'children'> {
  /** What is chosen, such as "Equally". The `placeholder` shows while it is empty. */
  value?: string;
  /** Shown, muted, while there is no `value`. */
  placeholder?: string;
  /** A second line under the value, such as "3 people · $14.17 each". */
  description?: string;
  /** Drawn before the text, such as the chosen icon. Mark an icon font `aria-hidden`. */
  icon?: React.ReactNode;
  /** Replaces the value and description, for content drawn your own way. */
  children?: React.ReactNode;
  className?: string;
}

/**
 * A field that opens something instead of taking typing: a sheet, a picker or a panel
 * below it. It looks like `Input` and `Select`, with their radius, fill, border, press
 * and focus ring, and its chevron turns while `aria-expanded` is true. It has no state of
 * its own: spread `useDisclosure().getTriggerProps()` on it, or pass `onPress`. Its name
 * is what it shows, so a screen reader hears the choice, not only the field's label.
 */
const FieldTrigger: ForwardRefComponent<ViewInstance, FieldTriggerProps> = React.forwardRef(
  (
    { value, placeholder, description, icon, children, className, style, disabled, ...props },
    ref
  ) => {
    const visual = useVisualTokens();
    const interaction = useInteractionTokens();
    const field = useFormFieldState();
    const effectiveDisabled = disabled ?? field.disabled;
    const turn = useTurn(props['aria-expanded'] === true);

    return (
      <Pressable
        ref={ref}
        className={cn(
          'w-full flex-row items-center gap-3 border-border bg-muted active:bg-state-pressed',
          field.invalid && 'border-destructive',
          focusRing,
          className
        )}
        style={(state) => [
          withoutClassOverrides(fieldRecipe(visual, 'default'), className),
          effectiveDisabled ? { opacity: interaction.disabledOpacity } : null,
          typeof style === 'function' ? style(state) : style,
        ]}
        disabled={effectiveDisabled}
        hitSlop={controlHitSlop(visual, 'default')}
        {...fieldDescriptionProps(field)}
        {...props}
      >
        {icon}
        <View className="min-w-0 flex-1">
          {children ?? (
            <>
              <Text
                className={value ? 'text-foreground' : 'text-muted-foreground'}
                style={typographyStyle(visual, 'body')}
                numberOfLines={1}
              >
                {value || placeholder}
              </Text>
              {description ? (
                <Text
                  className="text-muted-foreground"
                  style={typographyStyle(visual, 'label')}
                  numberOfLines={2}
                >
                  {description}
                </Text>
              ) : null}
            </>
          )}
        </View>
        <Animated.View aria-hidden style={turn}>
          <ChevronGlyph direction="down" size={12} className="border-muted-foreground" />
        </Animated.View>
      </Pressable>
    );
  }
);

FieldTrigger.displayName = 'FieldTrigger';

export { FieldTrigger };
