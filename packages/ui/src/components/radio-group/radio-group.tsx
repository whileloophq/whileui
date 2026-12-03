import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';
import * as RadioGroupPrimitive from '@rn-primitives/radio-group';
import { AgentChoicesProvider, useAgentChoice, useAgentChoiceGroup } from '../../lib/agent-control';
import { cn } from '../../lib/cn';
import { withoutClassOverrides } from '../../lib/class-overrides';
import { touchHitSlop } from '../../lib/recipes';
import { useVisualTokens } from '../../lib/visual-tokens';
import { ControlLabel } from '../checkbox/control-label';
import { Pressable, type PressableProps } from '../pressable';

/** The group's value and whether it is disabled, which each item reads. */
const RadioGroupContext = createContext<{ value: string | undefined; disabled: boolean }>({
  value: undefined,
  disabled: false,
});

export interface RadioGroupProps extends ViewProps {
  /** Initial selection when uncontrolled. */
  defaultValue?: string;
  /** Controlled selection. Leave unset to let the group hold its own. */
  value?: string;
  /** Called with the newly selected item's value. */
  onValueChange?: (value: string) => void;
  /** Disable every item. */
  disabled?: boolean;
  className?: string;
}

export interface RadioGroupItemProps extends Omit<PressableProps, 'children'> {
  /** The value this item selects. */
  value: string;
  /**
   * Text beside the circle. The row becomes one radio named by it, so do not put a
   * separate `Label` next to a labelled item.
   */
  label?: string;
  /** Secondary text under `label`. Ignored without a `label`. */
  description?: string;
  className?: string;
}

/**
 * A set of radios that is one Tab stop on web: the arrow keys move the selection, as
 * the WAI-ARIA radio group pattern asks. Behaviour comes from `@rn-primitives/radio-group`
 * (Radix on web); WhileUI draws it.
 */
function RadioGroup({
  defaultValue = '',
  value: controlledValue,
  onValueChange,
  disabled,
  className,
  style,
  children,
  ...props
}: RadioGroupProps) {
  const [internalValue, setInternalValue] = useState(defaultValue);
  const value = controlledValue ?? internalValue;

  const handleValueChange = useCallback(
    (next: string) => {
      setInternalValue(next);
      onValueChange?.(next);
    },
    [onValueChange]
  );
  const choices = useAgentChoiceGroup({
    kind: 'radio-group',
    label: () => props['aria-label'] ?? props.accessibilityLabel,
    value,
    disabled,
    choose: handleValueChange,
  });

  const group = useMemo(() => ({ value, disabled: Boolean(disabled) }), [value, disabled]);

  return (
    <RadioGroupContext.Provider value={group}>
      <RadioGroupPrimitive.Root
        value={value}
        onValueChange={handleValueChange}
        disabled={disabled}
        className={cn('gap-2', className)}
        // Flattened: on web the primitive's Radix root spreads this into an object, and a style
        // array became numeric keys the browser rejects.
        style={StyleSheet.flatten(style)}
        {...props}
      >
        <AgentChoicesProvider value={choices}>{children}</AgentChoicesProvider>
      </RadioGroupPrimitive.Root>
    </RadioGroupContext.Provider>
  );
}

function RadioGroupItem({
  value: itemValue,
  label,
  description,
  disabled: itemDisabled,
  className,
  ...props
}: RadioGroupItemProps) {
  const group = useContext(RadioGroupContext);
  const selected = group.value === itemValue;
  // The group's own, read here: the primitive's Slot lets the child's `disabled` win, so an
  // item that passed only its own left a disabled group's items enabled.
  const disabled = group.disabled || Boolean(itemDisabled);
  useAgentChoice({
    id: itemValue,
    label: props['aria-label'] ?? props.accessibilityLabel ?? label,
    disabled,
  });
  const visual = useVisualTokens();
  const size = Math.max(18, Math.round(visual.controlHeightSm * 0.55));
  const dotSize = Math.max(8, Math.round(size * 0.5));
  const circleStyle = useMemo(
    () => ({
      width: size,
      height: size,
      borderWidth: visual.borderWidthEmphasis,
      borderRadius: size / 2,
    }),
    [size, visual.borderWidthEmphasis]
  );

  return (
    <RadioGroupPrimitive.Item value={itemValue} disabled={disabled} asChild>
      <Pressable
        disabled={disabled}
        feedback="default"
        className={cn(
          label ? 'flex-row items-start gap-3' : 'items-center justify-center',
          className
        )}
        style={withoutClassOverrides(
          { borderRadius: label ? visual.radiusSm : size / 2 },
          className
        )}
        // Worked out from the circle, which is smaller than the minimum on every side; a fixed
        // 12 left the default 18pt circle at 42.
        hitSlop={touchHitSlop(size, size)}
        {...props}
      >
        <View
          className={cn(
            'items-center justify-center',
            selected ? 'border-primary' : 'border-border'
          )}
          style={circleStyle}
        >
          {selected && (
            <View
              className="bg-primary"
              style={{ width: dotSize, height: dotSize, borderRadius: dotSize / 2 }}
            />
          )}
        </View>
        {label ? <ControlLabel label={label} description={description} /> : null}
      </Pressable>
    </RadioGroupPrimitive.Item>
  );
}

RadioGroup.displayName = 'RadioGroup';
RadioGroupItem.displayName = 'RadioGroupItem';

export { RadioGroup, RadioGroupItem };
