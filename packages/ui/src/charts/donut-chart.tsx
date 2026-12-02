import type { ReactNode } from 'react';
import { View, type ViewProps } from 'react-native';
import Animated, { useAnimatedProps, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { cn } from '../lib/cn';
import { useThemeColors } from '../lib/theme-colors';
import { seriesPalette } from './palette';
import { useChartReveal } from './reveal';
import { donutArcs } from './scale';
import { partsSummary, type FormatValue } from './summary';
import { useAgentChart } from './agent-chart';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export interface DonutSegment {
  label: string;
  value: number;
  /** Its colour; a step from the theme's primary by default. */
  color?: string;
}

export interface DonutChartProps extends Omit<ViewProps, 'children'> {
  segments: readonly DonutSegment[];
  /** Outer diameter, in points. @default 168 */
  size?: number;
  /** Ring thickness, in points. @default 18 */
  thickness?: number;
  /** The space between segments, in points along the ring. @default 3 */
  gap?: number;
  /** Shown in the hole: usually the total and what it is. */
  children?: ReactNode;
  formatValue?: FormatValue;
  /** Replaces the spoken summary when you have a better one. */
  accessibilityLabel?: string;
  className?: string;
}

function Segment({
  radius,
  circumference,
  start,
  length,
  round,
  thickness,
  color,
  progress,
  center,
}: {
  radius: number;
  circumference: number;
  start: number;
  length: number;
  round: boolean;
  thickness: number;
  color: string;
  progress: SharedValue<number>;
  center: number;
}) {
  // The ring sweeps round from twelve o'clock: each segment shows only the part the sweep
  // has reached.
  const sweep = useAnimatedProps(() => {
    const reached = progress.value * circumference;
    const shown = Math.max(0, Math.min(length, reached - start));
    // Hidden until the sweep reaches it: a round end on an empty stroke still paints a dot.
    return { strokeDasharray: [shown, circumference], strokeOpacity: shown > 0 ? 1 : 0 };
  });
  return (
    <AnimatedCircle
      cx={center}
      cy={center}
      r={radius}
      stroke={color}
      strokeWidth={thickness}
      strokeLinecap={round ? 'round' : 'butt'}
      fill="none"
      // Start at twelve o'clock and at this segment's offset round the ring.
      transform={`rotate(${-90 + (start / circumference) * 360} ${center} ${center})`}
      animatedProps={sweep}
    />
  );
}

/**
 * Parts of a whole on a ring, swept round once as it appears, with room in the middle for
 * the total. One image to a screen reader, named by every part and its share.
 */
export function DonutChart({
  segments,
  size = 168,
  thickness = 18,
  gap = 3,
  children,
  formatValue,
  accessibilityLabel,
  className,
  style,
  ...props
}: DonutChartProps) {
  const colors = useThemeColors();
  const progress = useChartReveal();
  const summary = partsSummary(segments, formatValue);
  useAgentChart({ label: accessibilityLabel, summary, values: segments, formatValue });
  const palette = seriesPalette(colors.primary, segments.length);
  const center = size / 2;
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  const arcs = donutArcs(
    segments.map((segment) => segment.value),
    circumference,
    thickness,
    gap
  ).map((arc, i) => ({ ...arc, color: segments[i]!.color ?? palette[i]! }));

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel ?? summary}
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
        {arcs.map((arc, i) => (
          <Segment
            key={i}
            radius={radius}
            circumference={circumference}
            start={arc.start}
            length={arc.length}
            round={arc.round}
            thickness={thickness}
            color={arc.color}
            progress={progress}
            center={center}
          />
        ))}
      </Svg>
      {children ? <View className="items-center">{children}</View> : null}
    </View>
  );
}

/** The colour each segment is drawn in, for a legend beside the chart. */
export function useDonutColors(segments: readonly DonutSegment[]): string[] {
  const colors = useThemeColors();
  const palette = seriesPalette(colors.primary, segments.length);
  return segments.map((segment, i) => segment.color ?? palette[i]!);
}
