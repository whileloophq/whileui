import {
  createContext,
  useContext,
  useState,
  useCallback,
  useMemo,
  useRef,
  type RefObject,
} from 'react';
import { StyleSheet, type ViewProps } from 'react-native';
import * as ToggleGroupPrimitive from '@rn-primitives/toggle-group';
import {
  AgentChoicesProvider,
  agentNameOf,
  useAgentChoice,
  useAgentChoiceGroup,
} from '../../lib/agent-control';
import { cn } from '../../lib/cn';
import { tv } from '../../lib/tv';
import { Pressable, type PressableProps } from '../pressable';
import {
  renderToggleContent,
  ToggleContext,
  ToggleText,
  toggleTextVariants,
  toggleTokenStyle,
  useToggleContentColor,
  type ToggleContent,
  type ToggleTextProps,
} from '../toggle/toggle';
import { useVisualTokens } from '../../lib/visual-tokens';
import { controlHitSlop } from '../../lib/recipes';

type ToggleGroupType = 'single' | 'multiple';

interface ToggleGroupContextValue {
  type: ToggleGroupType;
  value: string[];
  variant?: 'default' | 'outline';
  size?: 'default' | 'sm' | 'lg';
  /** Chooses one item, in a single group. */
  select?: (value: string) => void;
  /** Whether a key that moves between the items is down, in a single group. */
  movingRef?: RefObject<boolean>;
}

const ToggleGroupContext = createContext<ToggleGroupContextValue>({
  type: 'single',
  value: [],
});

// The keys the primitive moves focus with, in either direction and orientation.
const MOVE_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End']);

const toggleGroupItemVariants = tv({
  base: 'inline-flex items-center justify-center',
  variants: {
    variant: {
      // A resting fill, so an item reads as a control before anyone presses it.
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

/** An item's label: `ToggleText`, which reads the item's state as it reads a toggle's. */
const ToggleGroupItemText = ToggleText;
const toggleGroupItemTextVariants = toggleTextVariants;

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

export type ToggleGroupItemTextProps = ToggleTextProps;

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
  // says "nothing selected".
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

  // A single group is a radio group, whose arrow keys choose as they move: the item focus
  // lands on while a move key is down is selected. Focus by Tab or pointer selects nothing.
  const movingRef = useRef(false);
  const select = useCallback((id: string) => handleValueChange([id]), [handleValueChange]);
  const contextValue = useMemo(
    () => ({ type, value, variant, size, select, movingRef }),
    [select, size, type, value, variant]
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
        // array becomes numeric keys the browser rejects.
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
  const { type, value, variant, size, select, movingRef } = useContext(ToggleGroupContext);
  const pressed = value.includes(itemValue);
  // Radix selects a radio on focus the same way, while an arrow key is down.
  const choosesOnMove =
    type === 'single' && select && movingRef
      ? {
          onKeyDown: (event: Parameters<NonNullable<PressableProps['onKeyDown']>>[0]) => {
            if (MOVE_KEYS.has(event.nativeEvent.key)) movingRef.current = true;
            props.onKeyDown?.(event);
          },
          onKeyUp: (event: Parameters<NonNullable<PressableProps['onKeyUp']>>[0]) => {
            movingRef.current = false;
            props.onKeyUp?.(event);
          },
          onFocus: (event: Parameters<NonNullable<PressableProps['onFocus']>>[0]) => {
            if (movingRef.current && !pressed) select(itemValue);
            props.onFocus?.(event);
          },
        }
      : null;
  useAgentChoice({
    id: itemValue,
    label: agentNameOf({ ...props, children }),
    disabled: Boolean(props.disabled),
  });
  const color = useToggleContentColor(pressed);
  const visual = useVisualTokens();
  const contextValue = useMemo(() => ({ pressed, size }), [pressed, size]);
  const tokenStyle = toggleTokenStyle(visual, size, variant, className);

  return (
    <ToggleContext.Provider value={contextValue}>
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
          {...choosesOnMove}
        >
          {renderToggleContent(children, { pressed, color })}
        </Pressable>
      </ToggleGroupPrimitive.Item>
    </ToggleContext.Provider>
  );
}

ToggleGroup.displayName = 'ToggleGroup';
ToggleGroupItem.displayName = 'ToggleGroupItem';

export {
  ToggleGroup,
  ToggleGroupItem,
  ToggleGroupItemText,
  toggleGroupItemVariants,
  toggleGroupItemTextVariants,
};
