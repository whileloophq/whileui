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
// here render the same everywhere. The trigger is a button on native and a combobox on
// web. The content is a sheet or a popover on native and a Radix listbox on web, and the
// item follows it. `select-trigger.tsx`, `select-content.tsx` and `select-item.tsx` are
// the native files, their `.web.tsx` siblings the browser ones. Metro and Vite pick the
// web file; tsc, Jest and the agent docs read the base.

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

  // The colour is set on a wrapper and inherited, rather than on the primitive itself.
  // Its web build wraps a Radix span in a `Slot.Text` that drops React Native props, so
  // neither `className` nor `style` reached the DOM and the text fell back to the
  // user-agent default black — 1.2:1 on a dark surface. Rendering the label ourselves
  // instead would fix the colour and lose the label: on web an uncontrolled root holds the
  // value as its own label, and only Radix draws the chosen item's text.
  // Radix renders the selected ItemText as a nested RNW div, which resets white-space.
  // The descendant utilities keep that generated node on the same truncated line.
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
