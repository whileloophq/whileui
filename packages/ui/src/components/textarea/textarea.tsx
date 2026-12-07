import React, { useRef } from 'react';
import { useComposedRefs } from '@rn-primitives/hooks';
import {
  TextInput,
  type TextInputInstance,
  type TextInputProps,
  type TextStyle,
} from 'react-native';
import { cn } from '../../lib/cn';
import { withoutClassOverrides } from '../../lib/class-overrides';
import { useFieldFont } from '../../lib/font-context';
import { focusField } from '../../lib/focus-ring';
import { tv, type VariantProps } from '../../lib/tv';
import { useThemeColors } from '../../lib/theme-colors';
import { useInteractionTokens } from '../../lib/interaction-tokens';
import { useVisualTokens } from '../../lib/visual-tokens';
import { textCursorColors, type TypographyRole, typographyStyle } from '../../lib/recipes';
import type { ForwardRefComponent } from '../../lib/ref-types';
import { webAutofillField } from '../../lib/web-autofill';
import { useAgentTextField } from '../../lib/agent-control';
import { useRevealWhileGrowing } from '../../lib/keyboard-reveal';
import {
  fieldAccessibilityProps,
  useFormFieldState,
  isCallerNamed,
  useLabelledField,
} from '../form-field/form-field';

const textareaVariants = tv({
  base: 'w-full border-border bg-muted text-foreground',
  variants: {
    size: {
      default: '',
      sm: '',
      lg: '',
    },
  },
  defaultVariants: {
    size: 'default',
  },
});

const TEXTAREA_TEXT_ROLE: Record<string, TypographyRole> = {
  default: 'label',
  sm: 'caption',
  lg: 'body',
};

export interface TextareaProps
  extends Omit<TextInputProps, 'style'>, VariantProps<typeof textareaVariants> {
  'aria-invalid'?: boolean;
  className?: string;
}

const Textarea: ForwardRefComponent<TextInputInstance, TextareaProps> = React.forwardRef(
  (
    {
      className,
      size = 'default',
      placeholderTextColor,
      editable,
      'aria-invalid': ariaInvalid,
      value,
      defaultValue,
      onChangeText,
      onContentSizeChange,
      ...props
    },
    ref
  ) => {
    const input = useRef<TextInputInstance>(null);
    const composedRef = useComposedRefs(input, ref);
    const revealGrowth = useRevealWhileGrowing(input, onContentSizeChange);
    const colors = useThemeColors();
    const interaction = useInteractionTokens();
    const visual = useVisualTokens();
    const field = useFormFieldState();
    const font = useFieldFont(className);
    const effectiveEditable = (editable ?? !field.disabled) && !props.readOnly;
    useLabelledField(input, { editable: effectiveEditable, named: isCallerNamed(props) });
    const text = useAgentTextField({
      label: () =>
        props.accessibilityLabel ?? props['aria-label'] ?? field.labelText ?? props.placeholder,
      value,
      defaultValue,
      onChangeText,
      editable: effectiveEditable,
      secret: props.secureTextEntry,
      maxLength: props.maxLength,
    });

    const minHeight =
      size === 'sm'
        ? visual.textareaMinHeightSm
        : size === 'lg'
          ? visual.textareaMinHeightLg
          : visual.textareaMinHeightDefault;

    const style: TextStyle = {
      ...withoutClassOverrides(
        {
          ...typographyStyle(visual, TEXTAREA_TEXT_ROLE[size ?? 'default'] ?? 'label'),
          minHeight,
          borderWidth: visual.borderWidthControl,
          borderRadius: visual.radiusLg,
          paddingHorizontal: visual.controlPaddingXDefault,
          paddingVertical: visual.controlPaddingYDefault,
        },
        className
      ),
      ...font.style,
      ...(!effectiveEditable ? { opacity: interaction.disabledOpacity } : null),
    };

    return (
      <TextInput
        ref={composedRef}
        {...fieldAccessibilityProps(field, props)}
        className={cn(
          textareaVariants({ size }),
          field.invalid && 'border-destructive',
          focusField,
          webAutofillField,
          font.className
        )}
        style={style}
        multiline
        textAlignVertical="top"
        placeholderTextColor={placeholderTextColor ?? colors.placeholder}
        {...textCursorColors(colors)}
        editable={effectiveEditable}
        aria-invalid={ariaInvalid ?? field.invalid}
        {...props}
        value={text.value}
        // Once an agent has written, the field holds the text: React DOM warns at a
        // `value` and a `defaultValue` together.
        defaultValue={text.value === undefined ? defaultValue : undefined}
        onChangeText={text.onChangeText}
        onContentSizeChange={revealGrowth}
      />
    );
  }
);

Textarea.displayName = 'Textarea';

export { Textarea, textareaVariants };
