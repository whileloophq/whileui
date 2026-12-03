import React from 'react';
import { Text as RNText, type TextInstance, type TextProps as RNTextProps } from 'react-native';
import { cn } from '../../lib/cn';
import { withoutClassOverrides } from '../../lib/class-overrides';
import { tv, type VariantProps } from '../../lib/tv';
import { useResolveFontFamily } from '../../lib/font-context';
import { useTypography, type TypographyRole } from '../../lib/recipes';
import type { ForwardRefComponent } from '../../lib/ref-types';
import { AgentTextScope, markAgentTextPart, useAgentText } from '../../lib/agent-control';

const textVariants = tv({
  base: 'text-foreground',
  variants: {
    variant: {
      default: 'font-normal',
      heading: 'font-display font-bold tracking-tight',
      /** An amount, a total or a metric that leads its screen. */
      display: 'font-display font-bold tracking-tight',
      title: 'font-semibold',
      subtitle: 'font-medium',
      body: 'font-normal',
      caption: 'text-muted-foreground font-normal',
      label: 'font-medium leading-tight',
      eyebrow: 'text-muted-foreground font-medium',
      code: 'font-mono bg-muted rounded px-1 py-0.5',
    },
    size: {
      xs: '',
      sm: '',
      base: '',
      lg: '',
      xl: '',
      '2xl': '',
      '3xl': '',
    },
  },
  defaultVariants: {
    variant: 'default',
  },
});

export interface TextProps extends RNTextProps, VariantProps<typeof textVariants> {}

const VARIANT_ROLES: Record<NonNullable<TextProps['variant']>, TypographyRole> = {
  default: 'body',
  heading: 'headline',
  display: 'display',
  title: 'title',
  subtitle: 'emphasis',
  body: 'body',
  caption: 'caption',
  label: 'label',
  eyebrow: 'label',
  code: 'label',
};

const SIZE_ROLES: Record<NonNullable<TextProps['size']>, TypographyRole> = {
  xs: 'caption',
  sm: 'label',
  base: 'body',
  lg: 'emphasis',
  xl: 'title',
  '2xl': 'headline',
  // The scale has no step between headline and display, so 3xl is display rather than a
  // second name for 2xl.
  '3xl': 'display',
};

const Text: ForwardRefComponent<TextInstance, TextProps> = React.forwardRef(
  ({ className, variant, size, style, accessibilityRole, ...props }, ref) => {
    const effectiveVariant = variant ?? 'default';
    const resolved = cn(textVariants({ variant: effectiveVariant, size }), className);
    const font = useResolveFontFamily(resolved);
    const semanticStyle = useTypography(size ? SIZE_ROLES[size] : VARIANT_ROLES[effectiveVariant]);
    const role = accessibilityRole ?? (effectiveVariant === 'heading' ? 'header' : undefined);
    // Agents read what a person sees: its words, unless hidden from assistive technology.
    const scoped = useAgentText(props.children, {
      heading: role === 'header' || props.role === 'heading',
      hidden: props['aria-hidden'] === true,
    });

    const text = (
      <RNText
        ref={ref}
        className={font ? font.className : resolved}
        accessibilityRole={role}
        style={[
          variant || size ? withoutClassOverrides(semanticStyle, className) : undefined,
          font?.style,
          style,
        ]}
        {...props}
      />
    );
    return scoped ? <AgentTextScope>{text}</AgentTextScope> : text;
  }
);

Text.displayName = 'Text';
markAgentTextPart(Text);

export { Text, textVariants };
