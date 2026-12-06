import React, { createContext, useContext, useMemo } from 'react';
import { type TextProps, type ViewStyle } from 'react-native';
import { Text } from '../text';
import { agentNameOf } from '../../lib/agent-control';
import { useToggle } from '../../behavior/toggle';
import { plainTextChildren } from '../../lib/node-text';
import { cn } from '../../lib/cn';
import { withoutClassOverrides } from '../../lib/class-overrides';
import { tv, type VariantProps } from '../../lib/tv';
import { useVisualTokens } from '../../lib/visual-tokens';
import {
  controlHitSlop,
  controlRecipe,
  typographyStyle,
  type TypographyRole,
} from '../../lib/recipes';
import { Pressable, type PressableProps } from '../pressable';
import { useThemeColors } from '../../lib/theme-colors';

interface ToggleContextValue {
  pressed: boolean;
  size: VariantProps<typeof toggleVariants>['size'];
}

/** The state `ToggleText` draws from: a `Toggle`'s, or a `ToggleGroupItem`'s. */
export const ToggleContext = createContext<ToggleContextValue>({
  pressed: false,
  size: 'default',
});

const toggleVariants = tv({
  base: 'inline-flex items-center justify-center active:bg-state-pressed',
  variants: {
    variant: {
      // A resting fill, as ToggleGroup items have, so the toggle reads as a control.
      default: 'bg-muted',
      outline: 'border border-input bg-transparent',
    },
    size: {
      default: '',
      sm: '',
      lg: '',
      icon: '',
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

const TOGGLE_TEXT_ROLE: Record<string, TypographyRole> = {
  default: 'label',
  // Label size: a small control is shorter, not harder to read.
  sm: 'label',
  lg: 'body',
  icon: 'label',
};

const toggleTextVariants = tv({
  base: 'font-medium',
  variants: {
    pressed: {
      true: 'text-accent-foreground',
      // Full strength: the fill or border already says "off", and dim text reads as disabled.
      false: 'text-foreground',
    },
    size: {
      default: '',
      sm: '',
      lg: '',
      icon: '',
    },
  },
  defaultVariants: {
    pressed: false,
    size: 'default',
  },
});

/** What a toggle tells its content about itself. */
export interface ToggleContentState {
  /** Whether it is on. */
  pressed: boolean;
  /** The colour its text uses in that state, as a value an icon component accepts. */
  color: string;
}

/**
 * A toggle's content. Pass a function to colour an icon with the toggle: an icon font takes
 * a colour value, not a class, so this is how it follows `ToggleText` onto the accent fill.
 * A plain element is drawn as given.
 *
 * @example {({ color }) => <Feather name="bold" size={16} color={color} />}
 */
export type ToggleContent = React.ReactNode | ((state: ToggleContentState) => React.ReactNode);

/** The colour `ToggleText` and `ToggleGroupItemText` take for this state. */
export function useToggleContentColor(pressed: boolean) {
  const colors = useThemeColors();
  return pressed ? colors.accentForeground : colors.foreground;
}

/** The control's size and, outlined, its border: a toggle's and a toggle group item's. */
export function toggleTokenStyle(
  visual: ReturnType<typeof useVisualTokens>,
  size: ToggleProps['size'],
  variant: ToggleProps['variant'],
  className: string | undefined
): ViewStyle {
  return withoutClassOverrides(
    {
      ...controlRecipe(visual, size ?? 'default'),
      ...(variant === 'outline' ? { borderWidth: visual.borderWidthControl } : null),
    },
    className
  );
}

export function renderToggleContent(content: ToggleContent, state: ToggleContentState) {
  const drawn = typeof content === 'function' ? content(state) : content;
  return plainTextChildren(drawn) !== undefined ? <ToggleText>{drawn}</ToggleText> : drawn;
}

export interface ToggleProps extends Omit<PressableProps, 'children'> {
  pressed?: boolean;
  defaultPressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
  variant?: VariantProps<typeof toggleVariants>['variant'];
  /** `icon` is square with no padding, for a toggle that is only an icon. @default 'default' */
  size?: VariantProps<typeof toggleVariants>['size'];
  className?: string;
  /** Content, or a function of `{ pressed, color }` to colour an icon with the toggle. */
  children?: ToggleContent;
}

export interface ToggleTextProps extends TextProps {
  className?: string;
}

function Toggle({
  pressed: controlledPressed,
  defaultPressed = false,
  onPressedChange,
  variant = 'default',
  size = 'default',
  className,
  children,
  style: styleProp,
  ...props
}: ToggleProps) {
  const control = useToggle({
    role: 'button',
    checked: controlledPressed,
    defaultChecked: defaultPressed,
    onCheckedChange: onPressedChange,
    disabled: Boolean(props.disabled),
    label: agentNameOf({ ...props, children }),
  });
  const pressed = control.checked;
  const color = useToggleContentColor(pressed);
  const visual = useVisualTokens();

  const tokenStyle = toggleTokenStyle(visual, size, variant, className);
  const contextValue = useMemo(() => ({ pressed, size }), [pressed, size]);

  return (
    <ToggleContext.Provider value={contextValue}>
      <Pressable
        className={cn(toggleVariants({ variant, size, pressed }), className)}
        style={(state) => [
          tokenStyle,
          typeof styleProp === 'function' ? styleProp(state) : styleProp,
        ]}
        hitSlop={controlHitSlop(visual, size ?? 'default')}
        // Pressed on web and selected on native; `useToggle` explains why.
        {...control.getToggleProps()}
        {...props}
      >
        {renderToggleContent(children, { pressed, color })}
      </Pressable>
    </ToggleContext.Provider>
  );
}

/** A toggle's label, in the colour of its state; a `ToggleGroupItem`'s too. */
function ToggleText({ className, style, ...props }: ToggleTextProps) {
  const { pressed, size } = useContext(ToggleContext);
  const visual = useVisualTokens();
  const typography = withoutClassOverrides(
    typographyStyle(visual, TOGGLE_TEXT_ROLE[size ?? 'default'] ?? 'label'),
    className
  );
  return (
    <Text
      className={cn(toggleTextVariants({ pressed, size }), className)}
      style={[typography, style]}
      {...props}
    />
  );
}

Toggle.displayName = 'Toggle';
ToggleText.displayName = 'ToggleText';

export { Toggle, ToggleText, toggleVariants, toggleTextVariants };
