import { View, type ViewProps } from 'react-native';
import { cn } from '../../lib/cn';
import { tv, type VariantProps } from '../../lib/tv';

/**
 * A centred content column with a maximum width, so lines stay readable and related
 * controls stay together on a wide screen. Every size is wider than any phone, so on iOS
 * and Android the cap never engages and this renders as a plain full-width `View`.
 */
const containerVariants = tv({
  base: 'w-full self-center',
  variants: {
    size: {
      /** Forms, auth, single-column reading. */
      sm: 'max-w-xl',
      /** Default. Feeds, dashboards, most app screens. */
      md: 'max-w-3xl',
      /** Multi-column dashboards and wide tables. */
      lg: 'max-w-5xl',
      /** Near-full width, still stops short of an ultrawide monitor. */
      xl: 'max-w-7xl',
      /** Opt out — edge-to-edge at every width. */
      full: 'max-w-none',
    },
    /** Fill the available height, for a container used as a screen root. */
    fill: {
      true: 'flex-1',
      false: '',
    },
  },
  defaultVariants: { size: 'md', fill: false },
});

export interface ContainerProps extends ViewProps, VariantProps<typeof containerVariants> {
  className?: string;
}

export function Container({ size, fill, className, children, ...props }: ContainerProps) {
  return (
    <View className={cn(containerVariants({ size, fill }), className)} {...props}>
      {children}
    </View>
  );
}

export { containerVariants };
