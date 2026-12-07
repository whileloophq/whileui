import React, { useRef, useState } from 'react';
import { useComposedRefs } from '@rn-primitives/hooks';
import { View, TextInput, type TextInputInstance, type TextInputProps } from 'react-native';
import { cn } from '../../lib/cn';
import { withoutClassOverrides } from '../../lib/class-overrides';
import { SINGLE_LINE_FIELD } from '../../lib/single-line-field';
import { focusFieldWrapper, focusPlainField } from '../../lib/focus-ring';
import { useFieldFont } from '../../lib/font-context';
import { tv, type VariantProps } from '../../lib/tv';
import { useThemeColors } from '../../lib/theme-colors';
import { useInteractionTokens } from '../../lib/interaction-tokens';
import { useVisualTokens } from '../../lib/visual-tokens';
import { textCursorColors, typographyStyle } from '../../lib/recipes';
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

const inputVariants = tv({
  base: 'w-full border-border bg-muted text-foreground',
  variants: {
    variant: {
      default: 'border-border',
      error: 'border-destructive',
      /** No border, no fill — for one large figure that is the screen's subject. */
      plain: 'border-transparent bg-transparent',
    },
  },
  defaultVariants: {
    variant: 'default',
  },
});

export interface InputProps extends TextInputProps, VariantProps<typeof inputVariants> {
  'aria-invalid'?: boolean;
  className?: string;
  /**
   * Shown before the text. A decorative icon here needs `aria-hidden`; screen readers
   * otherwise stop on it as a separate element and read out its glyph.
   */
  prefix?: React.ReactNode;
  /** Shown after the text: a unit, or a control such as a clear button. */
  suffix?: React.ReactNode;
  inputClassName?: string;
}

const Input: ForwardRefComponent<TextInputInstance, InputProps> = React.forwardRef(
  (
    {
      className,
      prefix,
      suffix,
      inputClassName,
      variant,
      editable,
      'aria-invalid': ariaInvalid,
      value,
      defaultValue,
      onChangeText,
      placeholderTextColor,
      onFocus,
      onBlur,
      onContentSizeChange,
      style,
      ...props
    },
    ref
  ) => {
    const input = useRef<TextInputInstance>(null);
    const composedRef = useComposedRefs(input, ref);
    // A multiline Input grows as a Textarea does, and keeps its new line in sight the same way.
    const revealGrowth = useRevealWhileGrowing(input, onContentSizeChange);
    const colors = useThemeColors();
    const interaction = useInteractionTokens();
    const visual = useVisualTokens();
    const field = useFormFieldState();
    const font = useFieldFont(inputClassName);
    const effectiveEditable = (editable ?? !field.disabled) && !props.readOnly;
    useLabelledField(input, { editable: effectiveEditable, named: isCallerNamed(props) });
    const text = useAgentTextField({
      label: () =>
        props['aria-label'] ?? props.accessibilityLabel ?? field.labelText ?? props.placeholder,
      value,
      defaultValue,
      onChangeText,
      editable: effectiveEditable,
      secret: props.secureTextEntry,
      maxLength: props.maxLength,
    });
    const effectiveVariant = variant ?? (field.invalid ? 'error' : 'default');
    // The border is on this wrapper and the focus is on the TextInput inside it, so the
    // wrapper learns about focus from the events rather than a pseudo-class.
    const [focused, setFocused] = useState(false);
    const plain = effectiveVariant === 'plain';
    return (
      <View
        className={cn(
          'flex-row items-center border-border bg-muted',
          inputVariants({ variant: effectiveVariant }),
          focused && !plain && focusFieldWrapper,
          // A plain field has no border to colour: a ring stands in, which takes no room, so
          // the figure does not move. A browser takes every focus on a field as keyboard focus.
          focused && plain && focusPlainField,
          className
        )}
        style={[
          withoutClassOverrides(
            {
              minHeight: visual.controlHeightDefault,
              borderWidth: plain ? 0 : visual.borderWidthControl,
              borderRadius: visual.radiusLg,
              paddingHorizontal: plain ? 0 : visual.controlPaddingXDefault,
            },
            className
          ),
          !effectiveEditable ? { opacity: interaction.disabledOpacity } : undefined,
        ]}
      >
        {prefix && (
          <View
            style={{ paddingRight: Math.max(8, Math.round(visual.controlPaddingXDefault * 0.5)) }}
          >
            {prefix}
          </View>
        )}
        <TextInput
          ref={composedRef}
          {...fieldAccessibilityProps(field, props)}
          className={cn(
            // `min-w-0`: a browser's input keeps its intrinsic width, wide at a display size,
            // which would push the row past the screen. Native already shrinks it.
            'min-w-0 flex-1 text-foreground placeholder:text-muted-foreground web:outline-none',
            !plain && webAutofillField,
            font.className
          )}
          style={[
            {
              // `inputClassName` sets the field's own size, height and padding.
              ...withoutClassOverrides(
                {
                  ...typographyStyle(visual, 'label'),
                  minHeight: visual.controlHeightDefault - 2,
                  paddingVertical: visual.controlPaddingYDefault,
                },
                inputClassName
              ),
              ...font.style,
            },
            // The caller's style is merged, not swapped in for the whole token style.
            style,
            props.multiline ? undefined : SINGLE_LINE_FIELD,
          ]}
          editable={effectiveEditable}
          // The error variant says so to a screen reader too, inside a FormField or not.
          aria-invalid={ariaInvalid ?? (field.invalid || effectiveVariant === 'error')}
          placeholderTextColor={placeholderTextColor ?? colors.placeholder}
          {...textCursorColors(colors)}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          {...props}
          value={text.value}
          // Once an agent has written the text, the field holds it; React DOM warns at a
          // `value` and a `defaultValue` together.
          defaultValue={text.value === undefined ? defaultValue : undefined}
          onChangeText={text.onChangeText}
          onContentSizeChange={props.multiline ? revealGrowth : onContentSizeChange}
        />
        {suffix && (
          <View
            style={{ paddingLeft: Math.max(8, Math.round(visual.controlPaddingXDefault * 0.5)) }}
          >
            {suffix}
          </View>
        )}
      </View>
    );
  }
);

Input.displayName = 'Input';

export { Input, inputVariants };
