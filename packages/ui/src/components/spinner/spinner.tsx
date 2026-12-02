import { ActivityIndicator, type ActivityIndicatorProps } from 'react-native';
import { useThemeColors } from '../../lib/theme-colors';

const NATIVE_SIZE = { sm: 'small', default: 'small', lg: 'large' } as const;

export interface SpinnerProps extends Omit<ActivityIndicatorProps, 'size'> {
  /**
   * The platform indicator's size: `lg` draws the large one, `sm` and `default` the small
   * one, the only two the native indicator has.
   * @default 'default'
   */
  size?: 'sm' | 'default' | 'lg';
  className?: string;
}

function Spinner({ size = 'default', color, ...props }: SpinnerProps) {
  const colors = useThemeColors();

  return (
    <ActivityIndicator
      size={NATIVE_SIZE[size]}
      color={color ?? colors.foreground}
      // `ActivityIndicator` renders `role="progressbar"`, and a progressbar with no name
      // fails WCAG 4.1.2. Override with what is loading when you know it.
      accessibilityLabel="Loading"
      {...props}
    />
  );
}

Spinner.displayName = 'Spinner';

export { Spinner };
