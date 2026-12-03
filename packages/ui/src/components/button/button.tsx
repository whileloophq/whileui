import React, { createContext, useContext, useMemo } from 'react';
import { Text, View, type PressableInstance, type TextProps, type ViewProps } from 'react-native';
import { Pressable, type PressableProps } from '../pressable';
import { agentNameOf } from '../../lib/agent-control';
import { Spinner } from '../spinner';
import { AgentTextScope, markAgentTextPart, useAgentText } from '../../lib/agent-control';
import { cn } from '../../lib/cn';
import { withoutClassOverrides } from '../../lib/class-overrides';
import { focusRing } from '../../lib/focus-ring';
import { tv, type VariantProps } from '../../lib/tv';
import { useResolveFontFamily } from '../../lib/font-context';
import { useThemeColors } from '../../lib/theme-colors';
import { useVisualTokens } from '../../lib/visual-tokens';
import {
  controlHitSlop,
  controlRecipe,
  typographyStyle,
  type TypographyRole,
} from '../../lib/recipes';
import type { ForwardRefComponent } from '../../lib/ref-types';
import { linkInk } from '../../lib/link-ink';

interface ButtonContextValue {
  variant: VariantProps<typeof buttonVariants>['variant'];
  size: VariantProps<typeof buttonVariants>['size'];
  /** The colour class a link's text takes in this theme. */
  linkInk: string;
}

const ButtonContext = createContext<ButtonContextValue>({
  variant: 'default',
  size: 'default',
  linkInk: 'text-primary',
});

const buttonVariants = tv({
  base: 'flex-row items-center justify-center gap-2',
  variants: {
    variant: {
      default: 'bg-primary',
      destructive: 'bg-destructive',
      outline: 'border border-input bg-background',
      secondary: 'bg-secondary',
      ghost: 'bg-transparent',
      // A short label alone is narrower than the 24px target WCAG 2.5.8 asks for.
      link: 'min-w-6',
    },
    size: {
      default: '',
      sm: '',
      lg: '',
      icon: '',
      'icon-sm': '',
    },
  },
  defaultVariants: {
    variant: 'default',
    size: 'default',
  },
});

function getButtonStyleTokens(
  visual: ReturnType<typeof useVisualTokens>,
  size: NonNullable<VariantProps<typeof buttonVariants>['size']>,
  variant: NonNullable<VariantProps<typeof buttonVariants>['variant']>
) {
  if (variant === 'link') {
    // A link is as tall as its text, 16-19px, under WCAG 2.5.8's 24px; keep its look and
    // give it the height.
    return { minHeight: 24, justifyContent: 'center' as const };
  }

  const recipe = controlRecipe(visual, size);
  if (variant === 'outline') {
    return { ...recipe, borderWidth: visual.borderWidthControl };
  }
  return recipe;
}

const BUTTON_TEXT_ROLE: Record<string, TypographyRole> = {
  default: 'label',
  // Label size: a small control is shorter, not harder to read. Caption text (11px in
  // most presets) made the action look like a footnote.
  sm: 'label',
  lg: 'body',
  icon: 'label',
  'icon-sm': 'label',
};

const buttonTextVariants = tv({
  base: 'font-medium text-center',
  variants: {
    variant: {
      default: 'text-primary-foreground',
      destructive: 'text-destructive-foreground',
      outline: 'text-foreground',
      secondary: 'text-secondary-foreground',
      ghost: 'text-foreground',
      link: 'text-primary underline',
    },
    size: {
      default: '',
      sm: '',
      lg: '',
      icon: '',
      'icon-sm': '',
    },
  },
  defaultVariants: {
    variant: 'default',
    size: 'default',
  },
});

export interface ButtonProps
  extends
    Omit<PressableProps, 'children' | 'feedback' | 'loading'>,
    VariantProps<typeof buttonVariants> {
  children?: React.ReactNode;
  /** Additional classes. */
  className?: string;
  /** Disable the button. */
  disabled?: boolean;
  /**
   * Shows a centered spinner over the hidden children, exposes busy state, and prevents
   * interaction. The button keeps the name its children gave it, unless `aria-label` or
   * `accessibilityLabel` names it.
   */
  loading?: boolean;
}

export interface ButtonTextProps extends TextProps {
  variant?: VariantProps<typeof buttonTextVariants>['variant'];
  size?: VariantProps<typeof buttonTextVariants>['size'];
  className?: string;
}

// Placement comes from where the icon sits among the button's children — React Native
// has no `order`, so a `position` prop could only ever have been decorative.
export interface ButtonIconProps extends ViewProps {
  className?: string;
}

const Button: ForwardRefComponent<PressableInstance, ButtonProps> = React.forwardRef(
  (
    {
      className,
      variant = 'default',
      size = 'default',
      disabled,
      loading = false,
      children,
      style: styleProp,
      ...props
    },
    ref
  ) => {
    const visual = useVisualTokens();
    const colors = useThemeColors();
    const tokenStyle = withoutClassOverrides(
      getButtonStyleTokens(visual, size, variant),
      className
    );
    const link = linkInk(colors);
    const contextValue = useMemo(
      () => ({ variant, size, linkInk: link.className }),
      [size, variant, link.className]
    );
    // While loading, the children are hidden under the spinner, and a screen reader skips a
    // hidden view; the button carries the name they gave it, unless the caller named it.
    const loadingName =
      loading && props['aria-label'] === undefined && props.accessibilityLabel === undefined
        ? agentNameOf({ children })
        : undefined;
    const spinnerColor =
      variant === 'default'
        ? colors.primaryForeground
        : variant === 'destructive'
          ? colors.destructiveForeground
          : variant === 'secondary'
            ? colors.secondaryForeground
            : variant === 'link'
              ? link.color
              : colors.foreground;

    return (
      <ButtonContext.Provider value={contextValue}>
        <Pressable
          ref={ref}
          accessibilityRole={variant === 'link' ? 'link' : 'button'}
          className={cn(buttonVariants({ variant, size }), focusRing, className)}
          // The caller's style comes last: Uniwind applies `style` after `className`, so
          // it is the only per-instance way to change the geometry set here.
          style={(state) => [
            tokenStyle ?? null,
            typeof styleProp === 'function' ? styleProp(state) : styleProp,
          ]}
          disabled={disabled}
          loading={loading}
          feedback={variant === 'link' ? 'none' : 'strong'}
          hitSlop={variant === 'link' ? undefined : controlHitSlop(visual, size)}
          // A destructive press waits for a person's approval when an agent makes it.
          agentConfirm={variant === 'destructive'}
          aria-label={loadingName}
          {...props}
        >
          {loading ? (
            <>
              {/* Keeps the button's width; every child is hidden, whatever it draws. */}
              <View className="flex-row items-center justify-center gap-2" style={HIDDEN}>
                {children}
              </View>
              {/* Out of the name on both platforms: `busy` already says it is loading. */}
              <View
                pointerEvents="none"
                aria-hidden
                importantForAccessibility="no-hide-descendants"
                className="absolute inset-0 items-center justify-center"
              >
                <Spinner color={spinnerColor} accessible={false} accessibilityLabel={undefined} />
              </View>
            </>
          ) : (
            children
          )}
        </Pressable>
      </ButtonContext.Provider>
    );
  }
);

Button.displayName = 'Button';

const HIDDEN = { opacity: 0 } as const;

function ButtonText({
  className,
  variant: variantProp,
  size: sizeProp,
  style,
  ...props
}: ButtonTextProps) {
  const context = useContext(ButtonContext);
  const visual = useVisualTokens();
  const variant = variantProp ?? context.variant;
  const size = sizeProp ?? context.size;
  const resolved = cn(
    buttonTextVariants({ variant, size }),
    variant === 'link' && context.linkInk,
    className
  );
  const font = useResolveFontFamily(resolved);
  const typography = withoutClassOverrides(
    typographyStyle(visual, BUTTON_TEXT_ROLE[size ?? 'default'] ?? 'label'),
    className
  );
  const scoped = useAgentText(props.children, { hidden: props['aria-hidden'] === true });

  const text = (
    <Text
      className={font ? font.className : resolved}
      style={font ? [typography, font.style, style] : [typography, style]}
      {...props}
    />
  );
  return scoped ? <AgentTextScope>{text}</AgentTextScope> : text;
}

ButtonText.displayName = 'ButtonText';
markAgentTextPart(ButtonText);

/** Decorative: the button is named by its text, so an icon glyph must not join that name. */
function ButtonIcon({ className, ...props }: ButtonIconProps) {
  return <View aria-hidden className={cn('items-center justify-center', className)} {...props} />;
}

ButtonIcon.displayName = 'ButtonIcon';

export { Button, ButtonText, ButtonIcon, buttonVariants, buttonTextVariants };
