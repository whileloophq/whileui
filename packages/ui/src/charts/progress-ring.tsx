import type { ReactNode } from 'react';
import { View, type ViewProps } from 'react-native';
import Animated, { useAnimatedProps } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { cn } from '../lib/cn';
import { useThemeColors } from '../lib/theme-colors';
import { useChartReveal } from './reveal';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export interface ProgressRingProps extends Omit<ViewProps, 'children'> {
  /** How far along, from 0 to 1. */
  value: number;
  /** Outer diameter, in points. @default 64 */
  size?: number;
  /** Ring thickness, in points. @default 7 */
  thickness?: number;
  /** The ring's colour; the theme's primary by default. */
  color?: string;
  /** Shown in the middle: a figure, an icon. */
  children?: ReactNode;
  /** What the ring measures, for the screen reader: "Food budget". */
  accessibilityLabel?: string;
  className?: string;
}

/**
 * How far along something is, as a ring that fills once to its value, with room in the
 * middle. A screen reader hears it as a progress bar with its percentage.
 */
export function ProgressRing({
  value,
  size = 64,
  thickness = 7,
  color,
  children,
  accessibilityLabel,
  className,
  style,
  ...props
}: ProgressRingProps) {
  const colors = useThemeColors();
  const progress = useChartReveal();
  const clamped = Math.max(0, Math.min(1, value));
  const center = size / 2;
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;

  const fill = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - clamped * progress.value),
  }));

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      // The aria props, which React Native Web keeps; it drops `accessibilityValue`.
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped * 100)}
      className={cn('items-center justify-center', className)}
      style={[{ width: size, height: size }, style]}
      {...props}
    >
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={colors.muted}
          strokeWidth={thickness}
          fill="none"
        />
        {clamped > 0 ? (
          <AnimatedCircle
            cx={center}
            cy={center}
            r={radius}
            stroke={color ?? colors.primary}
            strokeWidth={thickness}
            strokeLinecap="round"
            strokeDasharray={[circumference, circumference]}
            fill="none"
            transform={`rotate(-90 ${center} ${center})`}
            animatedProps={fill}
          />
        ) : null}
      </Svg>
      {children}
    </View>
  );
}
