import React from 'react';
import { View, type ViewInstance, type ViewProps } from 'react-native';
import {
  FormControl,
  FormField,
  FormHint,
  FormLabel,
  FormMessage,
  type FormFieldProps,
} from '../form-field';
import { cn } from '../../lib/cn';
import { focusFieldWithin } from '../../lib/focus-ring';
import { withoutClassOverrides } from '../../lib/class-overrides';
import { useInteractionTokens } from '../../lib/interaction-tokens';
import { useVisualTokens } from '../../lib/visual-tokens';
import type { ForwardRefComponent } from '../../lib/ref-types';

export interface LabeledFieldProps extends Omit<FormFieldProps, 'children'> {
  /** The field's label, drawn as a `FormLabel` above the control. */
  label?: React.ReactNode;
  /** Help below the control, shown while there is no `error`. */
  hint?: React.ReactNode;
  /** A message below the control in place of the hint; it also marks the field invalid. */
  error?: React.ReactNode;
  /** Content before the control inside the bordered box, such as an icon. */
  leftSlot?: React.ReactNode;
  /** Content after the control inside the bordered box, such as a button. */
  rightSlot?: React.ReactNode;
  /** Classes for the bordered box around the slots and the control. */
  controlWrapperClassName?: string;
  /** The control, usually an `Input` inside `LabeledFieldControl`. */
  children: React.ReactNode;
}

export interface LabeledFieldControlProps extends ViewProps {
  className?: string;
}

function LabeledField({
  label,
  hint,
  error,
  leftSlot,
  rightSlot,
  children,
  controlWrapperClassName,
  required,
  disabled,
  invalid,
  ...props
}: LabeledFieldProps) {
  const isInvalid = invalid ?? Boolean(error);
  const interaction = useInteractionTokens();
  const visual = useVisualTokens();

  return (
    <FormField required={required} disabled={disabled} invalid={isInvalid} {...props}>
      {label ? <FormLabel>{label}</FormLabel> : null}
      <FormControl>
        <View
          className={cn(
            'flex-row items-center gap-2 border border-border bg-muted',
            isInvalid && 'border-destructive',
            // The box is the field's border, and the control inside draws none of its own.
            focusFieldWithin,
            disabled && '',
            controlWrapperClassName
          )}
          style={[
            withoutClassOverrides(
              {
                borderRadius: visual.radiusLg,
                borderWidth: visual.borderWidthControl,
                paddingHorizontal: visual.controlPaddingXDefault,
              },
              controlWrapperClassName
            ),
            disabled ? { opacity: interaction.disabledOpacitySoft } : null,
          ]}
        >
          {leftSlot ? <View className="shrink-0">{leftSlot}</View> : null}
          <View
            className="min-w-0 flex-1 justify-center"
            style={{ minHeight: visual.controlHeightDefault }}
          >
            {children}
          </View>
          {rightSlot ? <View className="shrink-0">{rightSlot}</View> : null}
        </View>
      </FormControl>
      {error ? <FormMessage>{error}</FormMessage> : hint ? <FormHint>{hint}</FormHint> : null}
    </FormField>
  );
}

const LabeledFieldControl: ForwardRefComponent<ViewInstance, LabeledFieldControlProps> =
  React.forwardRef(({ className, ...props }, ref) => {
    return <View ref={ref} className={cn('min-w-0 flex-1', className)} {...props} />;
  });

LabeledFieldControl.displayName = 'LabeledFieldControl';

export { LabeledField, LabeledFieldControl };
