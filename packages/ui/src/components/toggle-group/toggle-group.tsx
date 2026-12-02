import { createContext, useContext, useState, useCallback, useMemo } from 'react';
import { StyleSheet, type TextProps, type ViewProps } from 'react-native';
import { Text } from '../text';
import * as ToggleGroupPrimitive from '@rn-primitives/toggle-group';
import {
  AgentChoicesProvider,
  agentNameOf,
  useAgentChoice,
  useAgentChoiceGroup,
} from '../../lib/agent-control';
import { cn } from '../../lib/cn';
import { withoutClassOverrides } from '../../lib/class-overrides';
import { tv } from '../../lib/tv';
import { Pressable, type PressableProps } from '../pressable';
import { renderToggleContent, useToggleContentColor, type ToggleContent } from '../toggle/toggle';
import { useVisualTokens } from '../../lib/visual-tokens';
import {
  controlHitSlop,
  controlRecipe,
  typographyStyle,
  type TypographyRole,
} from '../../lib/recipes';

type ToggleGroupType = 'single' | 'multiple';

interface ToggleGroupContextValue {
  type: ToggleGroupType;
  value: string[];
  variant?: 'default' | 'outline';
  size?: 'default' | 'sm' | 'lg';
}

const ToggleGroupContext = createContext<ToggleGroupContextValue>({
  type: 'single',
  value: [],
});

interface ToggleGroupItemContextValue {
  pressed: boolean;
  size?: 'default' | 'sm' | 'lg';
}

const ToggleGroupItemContext = createContext<ToggleGroupItemContextValue>({
  pressed: false,
  size: 'default',
});

const toggleGroupItemVariants = tv({
  base: 'inline-flex items-center justify-center',
  variants: {
    variant: {
      // A resting fill, so an item reads as a control before anyone presses it; with no
      // surface, an unselected group was a row of loose letters on the page.
      default: 'bg-muted',
      outline: 'border border-input bg-transparent',
    },
    size: {
      default: '',
      sm: '',
      lg: '',
    },
    pressed: {
      true: 'bg-accent',
      false: '',
    },
  },
  defaultVariants: {
    variant: 'default',
    size: 'default',
    pressed: false,
  },
});

const TOGGLE_GROUP_TEXT_ROLE: Record<string, TypographyRole> = {
  default: 'label',
  // Label size: a small control is shorter, not harder to read. Caption text (11px in
  // most presets) made the action look like a footnote.
  sm: 'label',
  lg: 'body',
};

const toggleGroupItemTextVariants = tv({
  base: 'font-medium',
  variants: {
    pressed: {
      true: 'text-accent-foreground',
      // Full strength: the fill or border already says "off"; dim text on top said "disabled".
      false: 'text-foreground',
    },
    size: {
      default: '',
      sm: '',
      lg: '',
    },
  },
  defaultVariants: {
    pressed: false,
    size: 'default',
  },
});

export interface ToggleGroupProps extends ViewProps {
  type?: ToggleGroupType;
  defaultValue?: string | string[];
  value?: string | string[];
  onValueChange?: (value: string | string[]) => void;
  variant?: 'default' | 'outline';
  size?: 'default' | 'sm' | 'lg';
  className?: string;
}

export interface ToggleGroupItemProps extends Omit<PressableProps, 'children'> {
  value: string;
  className?: string;
  /** Content, or a function of `{ pressed, color }` to colour an icon with the item. */
  children?: ToggleContent;
}

export interface ToggleGroupItemTextProps extends TextProps {
  className?: string;
}

function ToggleGroup({
  type = 'single',
  defaultValue,
  value: controlledValue,
  onValueChange,
  variant = 'default',
  size = 'default',
  className,
  style,
  children,
  ...props
}: ToggleGroupProps) {
  const [internalValue, setInternalValue] = useState<string[]>(() => {
    if (!defaultValue) return [];
    return Array.isArray(defaultValue) ? defaultValue : [defaultValue];
  });

  // Controlled whenever the owner passes a value, `''` included: that is how a single group
  // says "nothing selected", and treating it as uncontrolled kept the last item pressed.
  const value = useMemo(
    () =>
      controlledValue === undefined
        ? internalValue
        : Array.isArray(controlledValue)
          ? controlledValue
          : controlledValue
            ? [controlledValue]
            : [],
    [controlledValue, internalValue]
  );

  const handleValueChange = useCallback(
    (next: string[]) => {
      setInternalValue(next);
      onValueChange?.(type === 'single' ? next[0] || '' : next);
    },
    [type, onValueChange]
  );

  const contextValue = useMemo(
    () => ({ type, value, variant, size }),
    [size, type, value, variant]
  );
  // `select` in a single group chooses, never clears; `toggle` in a multiple one flips.
  const choices = useAgentChoiceGroup({
    kind: 'toggle-group',
    label: () => props['aria-label'] ?? props.accessibilityLabel,
    value: type === 'single' ? value[0] : value,
    multiple: type === 'multiple',
    choose: (id) =>
      handleValueChange(
        type === 'single'
          ? [id]
          : value.includes(id)
            ? value.filter((entry) => entry !== id)
            : [...value, id]
      ),
  });

  // One Tab stop, arrow keys between items: `@rn-primitives/toggle-group` (Radix on web).
  const selection =
    type === 'single'
      ? {
          type: 'single' as const,
          value: value[0],
          onValueChange: (next: string | undefined) => handleValueChange(next ? [next] : []),
        }
      : { type: 'multiple' as const, value, onValueChange: handleValueChange };

  return (
    <ToggleGroupContext.Provider value={contextValue}>
      <ToggleGroupPrimitive.Root
        {...selection}
        // One choice is a radio group; several are a group of toggles. Radix calls both a
        // `group`, which leaves single-choice radios without the group a radio belongs to.
        // Add `flex-wrap` to `className` for chips that wrap.
        role={type === 'single' ? 'radiogroup' : 'group'}
        className={cn('flex flex-row items-center gap-1', className)}
        // Flattened: on web the primitive's Radix root spreads this into an object, and a style
        // array became numeric keys the browser rejects.
        style={StyleSheet.flatten(style)}
        {...props}
      >
        <AgentChoicesProvider value={choices}>{children}</AgentChoicesProvider>
      </ToggleGroupPrimitive.Root>
    </ToggleGroupContext.Provider>
  );
}

function ToggleGroupItem({
  value: itemValue,
  className,
  children,
  style: styleProp,
  ...props
}: ToggleGroupItemProps) {
  const { type, value, variant, size } = useContext(ToggleGroupContext);
  const pressed = value.includes(itemValue);
  useAgentChoice({
    id: itemValue,
    label: agentNameOf({ ...props, children }),
    disabled: Boolean(props.disabled),
  });
  const color = useToggleContentColor(pressed);
  const visual = useVisualTokens();
  const contextValue = useMemo(() => ({ pressed, size }), [pressed, size]);

  const tokenStyle = withoutClassOverrides(
    {
      ...controlRecipe(visual, size ?? 'default'),
      ...(variant === 'outline' ? { borderWidth: visual.borderWidthControl } : null),
    },
    className
  );

  return (
    <ToggleGroupItemContext.Provider value={contextValue}>
      <ToggleGroupPrimitive.Item value={itemValue} disabled={props.disabled ?? undefined} asChild>
        <Pressable
          className={cn(toggleGroupItemVariants({ variant, size, pressed }), className)}
          style={(state) => [
            tokenStyle,
            typeof styleProp === 'function' ? styleProp(state) : styleProp,
          ]}
          feedback="default"
          hitSlop={controlHitSlop(visual, size ?? 'default')}
          // One choice is a radio, checked. The primitive's web item says `button`, so the
          // role is set here, where it wins. Several are toggles: a pressed button on web,
          // a checked checkbox on native, both from the primitive.
          {...(type === 'single' ? { role: 'radio' as const, 'aria-checked': pressed } : null)}
          {...props}
        >
          {renderToggleContent(children, { pressed, color })}
        </Pressable>
      </ToggleGroupPrimitive.Item>
    </ToggleGroupItemContext.Provider>
  );
}

function ToggleGroupItemText({ className, style, ...props }: ToggleGroupItemTextProps) {
  const { pressed, size } = useContext(ToggleGroupItemContext);
  const visual = useVisualTokens();
  const typography = withoutClassOverrides(
    typographyStyle(visual, TOGGLE_GROUP_TEXT_ROLE[size ?? 'default'] ?? 'label'),
    className
  );
  return (
    <Text
      className={cn(toggleGroupItemTextVariants({ pressed, size }), className)}
      style={[typography, style]}
      {...props}
    />
  );
}

ToggleGroup.displayName = 'ToggleGroup';
ToggleGroupItem.displayName = 'ToggleGroupItem';
ToggleGroupItemText.displayName = 'ToggleGroupItemText';

export {
  ToggleGroup,
  ToggleGroupItem,
  ToggleGroupItemText,
  toggleGroupItemVariants,
  toggleGroupItemTextVariants,
};
