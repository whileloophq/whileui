import React from 'react';
import { View, type TextInputInstance } from 'react-native';
import { AgentHidden } from '../../lib/agent-control';
import { useAmountInput, type UseAmountInputProps } from '../../behavior/amount';
import { withoutClassOverrides } from '../../lib/class-overrides';
import { cn } from '../../lib/cn';
import { typographyStyle } from '../../lib/recipes';
import { useVisualTokens } from '../../lib/visual-tokens';
import { Input, type InputProps } from '../input';
import { Text } from '../text';
import type { ForwardRefComponent } from '../../lib/ref-types';

export interface AmountInputProps
  extends
    UseAmountInputProps,
    Pick<
      InputProps,
      | 'autoFocus'
      | 'returnKeyType'
      | 'submitBehavior'
      | 'onSubmitEditing'
      | 'selectTextOnFocus'
      | 'inputClassName'
      | 'onFocus'
      | 'onBlur'
    > {
  /** Shown before the figure, such as a symbol. @default the currency code */
  prefix?: React.ReactNode;
  /**
   * `display`: the figure a money screen leads with, at the preset's display size, with
   * no field around it. `field`: one field among others, such as the amount on a payment
   * row, in the same shell as `Input`. @default 'display'
   */
  size?: 'display' | 'field';
  className?: string;
}

/**
 * The amount a money screen leads with: the figure at the preset's display size, the
 * currency before it, and the keyboard and decimals of that currency. `useAmountInput`
 * gives the same behavior for a field drawn your own way. The ref is the text field's, for
 * `focus()` and `useFocusChain`.
 */
export const AmountInput: ForwardRefComponent<TextInputInstance, AmountInputProps> =
  React.forwardRef(function AmountInput(
    {
      prefix,
      size = 'display',
      className,
      autoFocus,
      returnKeyType,
      submitBehavior,
      onSubmitEditing,
      selectTextOnFocus,
      inputClassName,
      onFocus,
      onBlur,
      ...behavior
    },
    ref
  ) {
    const visual = useVisualTokens();
    const amount = useAmountInput(behavior);
    // Beside a display figure the code stands at body size; inside a field, at the field's.
    const currency = prefix ?? (
      <Text
        variant="code"
        className={size === 'field' ? 'text-muted-foreground' : 'text-base text-muted-foreground'}
      >
        {behavior.currency}
      </Text>
    );
    if (size === 'field') {
      return (
        <AgentHidden>
          <Input
            {...amount.getInputProps()}
            prefix={currency}
            ref={ref}
            autoFocus={autoFocus}
            returnKeyType={returnKeyType}
            submitBehavior={submitBehavior}
            onSubmitEditing={onSubmitEditing}
            selectTextOnFocus={selectTextOnFocus}
            onFocus={onFocus}
            onBlur={onBlur}
            className={className}
            inputClassName={inputClassName}
          />
        </AgentHidden>
      );
    }
    const figure = typographyStyle(visual, 'display');
    return (
      <View className={cn('flex-row items-center gap-2', className)}>
        {currency}
        {/* The amount registers with agents as one field; the input inside would twice. */}
        <AgentHidden>
          <Input
            {...amount.getInputProps()}
            variant="plain"
            ref={ref}
            autoFocus={autoFocus}
            returnKeyType={returnKeyType}
            submitBehavior={submitBehavior}
            onSubmitEditing={onSubmitEditing}
            selectTextOnFocus={selectTextOnFocus}
            onFocus={onFocus}
            onBlur={onBlur}
            className="w-auto flex-1"
            inputClassName={inputClassName}
            // Tall enough for the figure: a single-line field drops its line height on native.
            // `inputClassName` sets its own size, as on `Input`.
            style={withoutClassOverrides(
              { ...figure, minHeight: Math.ceil(figure.fontSize! * 1.3) },
              inputClassName
            )}
          />
        </AgentHidden>
      </View>
    );
  });

AmountInput.displayName = 'AmountInput';
