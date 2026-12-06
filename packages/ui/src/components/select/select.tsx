import * as React from 'react';
import { Platform, ScrollView } from 'react-native';
import * as SelectPrimitive from '@rn-primitives/select';
import { Text } from '../text';
import { cn } from '../../lib/cn';
import { withoutClassOverrides } from '../../lib/class-overrides';
import { useVisualTokens } from '../../lib/visual-tokens';
import { typographyStyle } from '../../lib/recipes';
import { useFormFieldState } from '../form-field/form-field';
import { SelectContent } from './select-content';
import { SelectItem } from './select-item';
import { SelectTrigger } from './select-trigger';
import {
  SelectItemIcon,
  SelectLabel,
  SelectLabelsContext,
  SelectSeparator,
  SelectValueIdContext,
  labelFrom,
  type SelectContentProps,
  type SelectGroupProps,
  type SelectItemIconProps,
  type SelectItemProps,
  type SelectLabelProps,
  type SelectOption,
  type SelectProps,
  type SelectSeparatorProps,
  type SelectTriggerProps,
  type SelectTriggerRef,
  type SelectValueProps,
} from './select-shared';

// One Select contract, two implementations where the platforms differ. The root and value
// here render the same everywhere; the trigger, content and item have native files and
// `.web.tsx` siblings. Metro and Vite pick the web file; tsc, Jest and the agent docs read
// the base.

/**
 * Controlled with nothing chosen. The primitive reads `undefined` as uncontrolled and would
 * keep showing the last choice; Radix shows its placeholder for an empty value on the web,
 * and the native value falls back to its placeholder without a label.
 */
const NOTHING_CHOSEN = { value: '' } as SelectOption;

function Select({ disabled, value, onValueChange, ...props }: SelectProps) {
  const field = useFormFieldState();
  const valueId = React.useId();
  const labels = React.useRef(new Map<string, string>());
  return (
    <SelectValueIdContext.Provider value={valueId}>
      <SelectLabelsContext.Provider value={labels}>
        <SelectPrimitive.Root
          disabled={disabled ?? field.disabled}
          value={value === null ? NOTHING_CHOSEN : value}
          onValueChange={
            onValueChange &&
            ((option) =>
              onValueChange(
                option && { value: option.value, label: labelFrom(labels.current, option) }
              ))
          }
          {...props}
        />
      </SelectLabelsContext.Provider>
    </SelectValueIdContext.Provider>
  );
}

const SelectGroup: typeof SelectPrimitive.Group = SelectPrimitive.Group;

function SelectValue({ className, placeholder = 'Select...' }: SelectValueProps) {
  const { value } = SelectPrimitive.useRootContext();
  const valueId = React.useContext(SelectValueIdContext);
  const visual = useVisualTokens();

  // The colour is set on a wrapper and inherited: the primitive's web build wraps a Radix
  // span in a `Slot.Text` that drops React Native props, so neither `className` nor `style`
  // reaches the DOM. The label cannot be drawn here instead: on web an uncontrolled root
  // holds only the value, and only Radix draws the chosen item's text. Radix renders that
  // text as a nested div that resets white-space; the descendant utilities keep it on one
  // truncated line.
  return (
    <Text
      testID="select-value"
      nativeID={valueId}
      className={cn(
        'min-w-0 flex-1 text-foreground web:overflow-hidden web:text-ellipsis web:whitespace-nowrap web:[&_*]:max-w-full web:[&_*]:overflow-hidden web:[&_*]:text-ellipsis web:[&_*]:whitespace-nowrap',
        !value?.value && 'text-muted-foreground',
        className
      )}
      style={withoutClassOverrides(typographyStyle(visual, 'body'), className)}
      numberOfLines={1}
    >
      <SelectPrimitive.Value placeholder={placeholder} />
    </Text>
  );
}

/**
 * @platform Native only
 * Returns the children on web
 */
function NativeSelectScrollView({
  className,
  children,
  ...props
}: React.ComponentProps<typeof ScrollView>) {
  if (Platform.OS === 'web') {
    return <>{children}</>;
  }
  return (
    <ScrollView className={cn('max-h-52', className)} {...props}>
      {children}
    </ScrollView>
  );
}

export {
  NativeSelectScrollView,
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectItemIcon,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
  type SelectContentProps,
  type SelectGroupProps,
  type SelectItemIconProps,
  type SelectItemProps,
  type SelectLabelProps,
  type SelectOption,
  type SelectProps,
  type SelectSeparatorProps,
  type SelectTriggerProps,
  type SelectTriggerRef,
  type SelectValueProps,
};
