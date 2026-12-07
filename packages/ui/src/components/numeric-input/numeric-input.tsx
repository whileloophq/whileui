import React, { useCallback, useMemo, useRef, useState } from 'react';
import { useComposedRefs } from '@rn-primitives/hooks';
import {
  Platform,
  TextInput,
  View,
  type TextInputInstance,
  type TextInputProps,
} from 'react-native';
import { Text } from '../text';
import { withoutClassOverrides } from '../../lib/class-overrides';
import { SINGLE_LINE_FIELD } from '../../lib/single-line-field';
import { cn } from '../../lib/cn';
import { type ResolvedFont, useFieldFont } from '../../lib/font-context';
import { focusFieldWrapper } from '../../lib/focus-ring';
import { tv, type VariantProps } from '../../lib/tv';
import { useThemeColors } from '../../lib/theme-colors';
import { useInteractionTokens } from '../../lib/interaction-tokens';
import { Pressable } from '../pressable';
import { useVisualTokens } from '../../lib/visual-tokens';
import { textCursorColors, touchHitSlop, typographyStyle } from '../../lib/recipes';
import type { ForwardRefComponent } from '../../lib/ref-types';
import { webAutofillField } from '../../lib/web-autofill';
import { parseAgentNumber, useAgentControl } from '../../lib/agent-control';
import {
  fieldAccessibilityProps,
  isCallerNamed,
  useLabelledField,
  useFormFieldState,
} from '../form-field/form-field';
import { useHoldToRepeat } from '../../behavior/hold-to-repeat';

const numericInputVariants = tv({
  base: 'w-full flex-row items-center border-border bg-muted',
  variants: {
    variant: {
      default: 'border-border',
      error: 'border-destructive',
    },
    size: {
      default: '',
      compact: '',
    },
  },
  defaultVariants: {
    variant: 'default',
    size: 'default',
  },
});

const numericInputTextVariants = tv({
  base: 'text-foreground',
  variants: {
    size: {
      default: '',
      compact: '',
    },
  },
  defaultVariants: {
    size: 'default',
  },
});

function toInputText(value: number | null | undefined) {
  if (value === null || value === undefined) {
    return '';
  }
  return Number.isFinite(value) ? String(value) : '';
}

function parseNumericText(text: string) {
  const normalized = text.replace(',', '.').trim();
  if (!normalized || normalized === '-' || normalized === '.' || normalized === '-.') {
    return null;
  }

  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

function clampValue(value: number, min?: number, max?: number) {
  let next = value;
  if (min !== undefined && next < min) {
    next = min;
  }
  if (max !== undefined && next > max) {
    next = max;
  }
  return next;
}

/** Decimal places a number is written with: 2.5 has one, 1e-7 seven. */
function decimalPlaces(value: number) {
  if (!Number.isFinite(value)) return 0;
  const [mantissa, exponent] = value.toString().split('e');
  const places = (mantissa?.split('.')[1]?.length ?? 0) - Number(exponent ?? 0);
  return Math.min(20, Math.max(0, places));
}

/**
 * A stepped value without float noise (72.8 + 0.1 is 72.899...): rounded to the finer of
 * the step's places and the starting value's, so 12.99 + 1 stays 13.99.
 */
function stepFrom(baseline: number, delta: number, step: number) {
  const places = Math.max(decimalPlaces(step), decimalPlaces(baseline));
  return Number((baseline + delta * step).toFixed(places));
}

export interface NumericInputProps
  extends
    Omit<TextInputProps, 'value' | 'defaultValue' | 'onChangeText' | 'keyboardType'>,
    VariantProps<typeof numericInputVariants> {
  'aria-invalid'?: boolean;
  className?: string;
  inputClassName?: string;
  prefix?: React.ReactNode;
  suffix?: React.ReactNode;
  /** Controlled numeric value. */
  value?: number | null;
  defaultValue?: number;
  /**
   * Called with the figure as it is typed, and again when leaving or submitting the field
   * brings it into `min` and `max`, before `onSubmitEditing` runs. A figure already in
   * range is not reported twice.
   */
  onValueChange?: (value: number | null) => void;
  /** The lowest value; a typed figure below it is raised to it on leaving the field. */
  min?: number;
  /** The highest value; a typed figure above it is lowered to it on leaving the field. */
  max?: number;
  /**
   * How far a stepper moves the value. Typing is not held to it: 12.99 stays 12.99 with a
   * step of 1.
   * @default 1
   */
  step?: number;
  /** Show decrement/increment controls. */
  showSteppers?: boolean;
  /** Drop the field shell (border, background, radius, padding) for embedding inside another field shell like LabeledField. */
  unstyled?: boolean;
}

interface NumericInputModelOptions {
  value: number | null | undefined;
  defaultValue: number | undefined;
  min: number | undefined;
  max: number | undefined;
  step: number;
  editable: boolean;
  onValueChange: NumericInputProps['onValueChange'];
  onBlur: TextInputProps['onBlur'];
  onSubmitEditing: TextInputProps['onSubmitEditing'];
}

function useNumericInputModel({
  value,
  defaultValue,
  min,
  max,
  step,
  editable,
  onValueChange,
  onBlur,
  onSubmitEditing,
}: NumericInputModelOptions) {
  // What the person typed, kept even when controlled: "24." and "24.50" are both 24.5 on
  // the way to being typed, and rebuilding the text from the number would drop the point
  // and the trailing zero. The owner's value wins as soon as it reads differently.
  const [draft, setDraft] = useState(() => toInputText(value ?? defaultValue));
  const isControlled = value !== undefined;
  const textValue = isControlled && parseNumericText(draft) !== value ? toInputText(value) : draft;
  const currentValue = useMemo(() => parseNumericText(textValue), [textValue]);

  const applyNumericValue = useCallback(
    (nextValue: number | null) => {
      const clamped = nextValue === null ? null : clampValue(nextValue, min, max);
      setDraft(toInputText(clamped));
      onValueChange?.(clamped);
    },
    [max, min, onValueChange]
  );

  const handleTextChange = useCallback(
    (nextText: string) => {
      if (!/^-?\d*(?:[.,]\d*)?$/.test(nextText)) return;
      setDraft(nextText);
      onValueChange?.(parseNumericText(nextText));
    },
    [onValueChange]
  );

  // Typing reports every figure as it stands, so "1" on the way to "15" is not pushed up
  // to a minimum of 10. Leaving or submitting the field commits it: the figure is brought
  // into range and tidied ("24." to "24"), never rounded to the step, and reported again
  // only if the range moved it.
  const commit = useCallback(() => {
    const parsed = parseNumericText(textValue);
    if (parsed === null) return;
    if (clampValue(parsed, min, max) !== parsed) applyNumericValue(parsed);
    else setDraft(toInputText(parsed));
  }, [applyNumericValue, max, min, textValue]);

  const handleBlur = useCallback<NonNullable<TextInputProps['onBlur']>>(
    (event) => {
      commit();
      onBlur?.(event);
    },
    [commit, onBlur]
  );

  const handleSubmitEditing = useCallback<NonNullable<TextInputProps['onSubmitEditing']>>(
    (event) => {
      commit();
      onSubmitEditing?.(event);
    },
    [commit, onSubmitEditing]
  );

  const nudge = useCallback(
    (delta: -1 | 1) => {
      applyNumericValue(stepFrom(currentValue ?? min ?? 0, delta, step));
    },
    [applyNumericValue, currentValue, min, step]
  );

  return {
    textValue,
    currentValue,
    applyNumericValue,
    handleTextChange,
    handleBlur,
    handleSubmitEditing,
    nudge,
    canDecrease: editable && (min === undefined || currentValue === null || currentValue > min),
    canIncrease: editable && (max === undefined || currentValue === null || currentValue < max),
  };
}

type NumericInputSize = NonNullable<NumericInputProps['size']>;

function numericInputTextStyle(
  visual: ReturnType<typeof useVisualTokens>,
  size: NumericInputSize,
  unstyled: boolean,
  font: ResolvedFont | undefined,
  style: TextInputProps['style'],
  inputClassName: string | undefined
) {
  // `inputClassName` sets the figure's own size and padding: an amount field can be large.
  const base = {
    ...withoutClassOverrides(
      {
        ...typographyStyle(visual, size === 'compact' ? 'caption' : 'label'),
        paddingVertical:
          size === 'compact' ? visual.controlPaddingYSm : visual.controlPaddingYDefault,
        paddingHorizontal: unstyled ? 0 : visual.controlPaddingXDefault,
      },
      inputClassName
    ),
    ...font,
  };
  return Platform.OS === 'web'
    ? [{ ...base, width: '100%' as const, minWidth: 0 }, style]
    : [base, style, SINGLE_LINE_FIELD];
}

function NumericAffix({
  side,
  visual,
  children,
}: {
  side: 'prefix' | 'suffix';
  visual: ReturnType<typeof useVisualTokens>;
  children: React.ReactNode;
}) {
  if (!children) return null;
  const spacing = Math.max(8, Math.round(visual.controlPaddingXDefault * 0.5));
  return (
    <View style={side === 'prefix' ? { paddingRight: spacing } : { paddingLeft: spacing }}>
      {children}
    </View>
  );
}

interface NumericStepperButtonProps {
  delta: -1 | 1;
  enabled: boolean;
  label: string;
  symbol: string;
  size: number;
  /** The space between the two steppers. */
  gap: number;
  radius: number;
  model: ReturnType<typeof useNumericInputModel>;
  visual: ReturnType<typeof useVisualTokens>;
}

function NumericStepperButton({
  delta,
  enabled,
  label,
  symbol,
  size,
  gap,
  radius,
  model,
  visual,
}: NumericStepperButtonProps) {
  // Held, it keeps stepping, faster after a second, as a phone's steppers do.
  const hold = useHoldToRepeat({ onStep: () => model.nudge(delta), disabled: !enabled });
  return (
    <Pressable
      className="shrink-0 items-center justify-center bg-secondary"
      feedback="default"
      disabledFeedback="subtle"
      style={{ width: size, height: size, borderRadius: radius }}
      {...hold}
      disabled={!enabled}
      // Up and down to the touch minimum; sideways only to meet the other stepper halfway,
      // so a touch between them never lands on both.
      hitSlop={{ ...touchHitSlop(size), left: Math.floor(gap / 2), right: Math.floor(gap / 2) }}
      accessibilityLabel={label}
    >
      <Text className="font-medium text-foreground" style={typographyStyle(visual, 'body')}>
        {symbol}
      </Text>
    </Pressable>
  );
}

function NumericSteppers({
  visible,
  inset,
  size,
  radius,
  model,
  visual,
}: {
  visible: boolean;
  inset: number;
  size: number;
  radius: number;
  model: ReturnType<typeof useNumericInputModel>;
  visual: ReturnType<typeof useVisualTokens>;
}) {
  if (!visible) return null;
  return (
    <View
      className="shrink-0 flex-row items-center"
      style={{ gap: inset, paddingLeft: Math.max(6, inset) }}
    >
      <NumericStepperButton
        delta={-1}
        enabled={model.canDecrease}
        label="Decrease value"
        symbol="−"
        size={size}
        gap={inset}
        radius={radius}
        model={model}
        visual={visual}
      />
      <NumericStepperButton
        delta={1}
        enabled={model.canIncrease}
        label="Increase value"
        symbol="+"
        size={size}
        gap={inset}
        radius={radius}
        model={model}
        visual={visual}
      />
    </View>
  );
}

const NumericInput: ForwardRefComponent<TextInputInstance, NumericInputProps> = React.forwardRef(
  (
    {
      className,
      inputClassName,
      prefix,
      suffix,
      value,
      defaultValue,
      onValueChange,
      min,
      max,
      step = 1,
      showSteppers = false,
      unstyled = false,
      variant,
      size = 'default',
      editable,
      'aria-invalid': ariaInvalid,
      placeholderTextColor,
      onFocus,
      onBlur,
      onSubmitEditing,
      style: styleProp,
      ...props
    },
    ref
  ) => {
    const colors = useThemeColors();
    const interaction = useInteractionTokens();
    const visual = useVisualTokens();
    const field = useFormFieldState();
    const font = useFieldFont(inputClassName);
    const effectiveEditable = (editable ?? !field.disabled) && !props.readOnly;
    const effectiveVariant = variant ?? (field.invalid ? 'error' : 'default');
    // The border is on the wrapper and the focus on the field inside it.
    const [focused, setFocused] = useState(false);
    const model = useNumericInputModel({
      value,
      defaultValue,
      min,
      max,
      step,
      editable: effectiveEditable,
      onValueChange,
      onBlur,
      onSubmitEditing,
    });
    const input = useRef<TextInputInstance>(null);
    const composedRef = useComposedRefs(input, ref);
    useLabelledField(input, { editable: effectiveEditable, named: isCallerNamed(props) });
    const agentLabel = () =>
      props['aria-label'] ?? props.accessibilityLabel ?? field.labelText ?? props.placeholder;
    useAgentControl({
      kind: 'number-field',
      label: agentLabel,
      read: () => ({
        value: model.currentValue,
        ...(min === undefined ? null : { min }),
        ...(max === undefined ? null : { max }),
        ...(effectiveEditable ? null : { readOnly: true }),
      }),
      actions: {
        // Out of range is refused, not clamped, so the agent learns the field's bounds.
        set: (input) => {
          const name = agentLabel();
          const field = name ? `"${name}"` : 'This field';
          if (!effectiveEditable) throw new Error(`${field} is read-only.`);
          // Setting null on an empty field never gets here: the bridge sees it is held.
          if (input === null) return model.applyNumericValue(null);
          const next = parseAgentNumber(input);
          if (!Number.isFinite(next)) throw new Error(`${field} takes a number or null.`);
          if ((min !== undefined && next < min) || (max !== undefined && next > max)) {
            throw new Error(`${field} takes ${min ?? '-∞'} to ${max ?? '∞'}.`);
          }
          if (next === model.currentValue) return 'unchanged';
          model.applyNumericValue(next);
        },
      },
    });
    const controlHeight = size === 'compact' ? visual.controlHeightSm : visual.controlHeightDefault;
    const stepInset = Math.max(3, Math.round(controlHeight * 0.1));
    const stepSize = controlHeight - stepInset * 2;
    const stepRadius = Math.max(3, Math.min(visual.radiusMd, Math.round(stepSize / 3)));

    return (
      <View
        className={cn(
          numericInputVariants({ variant: effectiveVariant, size }),
          unstyled && 'bg-transparent',
          focused && !unstyled && focusFieldWrapper,
          className
        )}
        style={[
          withoutClassOverrides(
            {
              // Definite height (not minHeight) so inner elements can center reliably.
              height: controlHeight,
              borderWidth: unstyled ? 0 : visual.borderWidthControl,
              borderRadius: unstyled ? 0 : visual.radiusLg,
              paddingLeft: !unstyled && prefix ? visual.controlPaddingXDefault : 0,
              paddingRight: unstyled ? 0 : showSteppers ? stepInset : 0,
            },
            className
          ),
          !effectiveEditable ? { opacity: interaction.disabledOpacity } : undefined,
        ]}
      >
        <NumericAffix side="prefix" visual={visual}>
          {prefix}
        </NumericAffix>
        <View
          className="min-w-0 flex-1"
          // Inline on web as well as the classes: React Native Web applies a View's own
          // defaults as classes too, and the cascade order between its sheet and
          // Uniwind's is not ours to set; an inline style wins either way.
          style={Platform.OS === 'web' ? { minWidth: 0, flex: 1 } : undefined}
        >
          <TextInput
            ref={composedRef}
            {...fieldAccessibilityProps(field, props)}
            className={cn(
              numericInputTextVariants({ size }),
              'w-full web:outline-none',
              !unstyled && webAutofillField,
              font.className
            )}
            style={numericInputTextStyle(
              visual,
              size,
              unstyled,
              font.style,
              styleProp,
              inputClassName
            )}
            value={model.textValue}
            onChangeText={model.handleTextChange}
            onFocus={(event) => {
              setFocused(true);
              onFocus?.(event);
            }}
            onBlur={(event) => {
              setFocused(false);
              model.handleBlur(event);
            }}
            onSubmitEditing={model.handleSubmitEditing}
            keyboardType="decimal-pad"
            editable={effectiveEditable}
            aria-invalid={ariaInvalid ?? (field.invalid || effectiveVariant === 'error')}
            placeholderTextColor={placeholderTextColor ?? colors.placeholder}
            {...textCursorColors(colors)}
            {...props}
          />
        </View>
        <NumericAffix side="suffix" visual={visual}>
          {suffix}
        </NumericAffix>
        <NumericSteppers
          visible={showSteppers}
          inset={stepInset}
          size={stepSize}
          radius={stepRadius}
          model={model}
          visual={visual}
        />
      </View>
    );
  }
);

NumericInput.displayName = 'NumericInput';

export { NumericInput, numericInputVariants, numericInputTextVariants };
