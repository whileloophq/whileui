import { useId } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedProps } from 'react-native-reanimated';
import Svg, { Circle, ClipPath, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { Text } from '../components/text';
import { cn } from '../lib/cn';
import { useThemeColors } from '../lib/theme-colors';
import { useChartReveal, useChartWidth } from './reveal';
import { closeToBaseline, extentOf, linePath, linearScale, smoothPath, spread } from './scale';
import { seriesSummary } from './summary';
import { useAgentChart } from './agent-chart';
import { toDatums, type ChartBaseProps, type ChartData } from './types';

const AnimatedRect = Animated.createAnimatedComponent(Rect);

export interface LineChartProps extends ChartBaseProps {
  /** Values in order, or `{ label, value }` pairs; labels name the points for the reader. */
  data: ChartData;
  /** A soft fill under the line. @default true */
  area?: boolean;
  /** A curve through the points rather than straight segments. It never overshoots. @default true */
  smooth?: boolean;
  /** Start the scale at zero rather than at the lowest value. @default false */
  fromZero?: boolean;
  /** Mark the last value, where the reader looks first. @default true */
  showLastPoint?: boolean;
  /** Show the data's labels under the chart, thinned so they never crowd. @default false */
  showLabels?: boolean;
  /** Width in points; measured from layout when left out. */
  width?: number;
  /**
   * Moves the first and last labels in from the edges, in points, for a chart that runs
   * edge to edge while its labels keep the page's margin. @default 0
   */
  labelInset?: number;
}

const PAD = 6;
const LABEL_WIDTH = 48;

/**
 * A series over time: a line, a soft area under it and a mark on the latest value. It
 * draws itself in from the left once, under the motion policy, and is one image to a
 * screen reader, named by a summary of the series.
 */
export function LineChart({
  data,
  height = 160,
  color,
  area = true,
  smooth = true,
  fromZero = false,
  showLastPoint = true,
  showLabels = false,
  width: fixedWidth,
  labelInset = 0,
  formatValue,
  accessibilityLabel,
  className,
  style,
  ...props
}: LineChartProps) {
  const colors = useThemeColors();
  const stroke = color ?? colors.primary;
  const ids = useId().replace(/:/g, '');
  const { width, onLayout } = useChartWidth(fixedWidth);
  const progress = useChartReveal();
  const datums = toDatums(data);
  const summary = seriesSummary('Line chart', datums, formatValue);
  useAgentChart({ label: accessibilityLabel, summary, values: datums, formatValue });
  const values = datums.map((datum) => datum.value);

  const y = linearScale(extentOf(values, fromZero), [height - PAD, PAD]);
  const xs = spread(values.length, Math.max(0, width - PAD * 2)).map((x) => x + PAD);
  const points = values.map((value, i) => [xs[i]!, y(value)] as const);
  const line = smooth ? smoothPath(points) : linePath(points);
  const last = points[points.length - 1];

  const clip = useAnimatedProps(() => ({ width: progress.value * width }));

  const labelEvery = Math.max(1, Math.ceil(datums.length / 6));

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel ?? summary}
      className={cn('w-full', className)}
      style={style}
      onLayout={onLayout}
      {...props}
    >
      <View style={{ height }}>
        {width > 0 && points.length > 0 ? (
          <Svg width={width} height={height}>
            <Defs>
              <LinearGradient id={`fill${ids}`} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={stroke} stopOpacity={0.28} />
                <Stop offset="1" stopColor={stroke} stopOpacity={0} />
              </LinearGradient>
              <ClipPath id={`reveal${ids}`}>
                <AnimatedRect height={height} animatedProps={clip} />
              </ClipPath>
            </Defs>
            <G clipPath={`url(#reveal${ids})`}>
              {area ? (
                <Path d={closeToBaseline(line, points, height)} fill={`url(#fill${ids})`} />
              ) : null}
              <Path
                d={line}
                stroke={stroke}
                strokeWidth={2.5}
                strokeLinejoin="round"
                strokeLinecap="round"
                fill="none"
              />
              {showLastPoint && last ? (
                <>
                  <Circle cx={last[0]} cy={last[1]} r={6} fill={stroke} opacity={0.2} />
                  <Circle cx={last[0]} cy={last[1]} r={3.5} fill={stroke} />
                </>
              ) : null}
            </G>
          </Svg>
        ) : null}
      </View>
      {showLabels && width > 0 && datums.some((datum) => datum.label) ? (
        // Each label sits under its own point; the end ones align to the chart's edges.
        <View className="mt-2" style={{ height: 16 }}>
          {datums.map((datum, i) => {
            if (i % labelEvery !== 0 && i !== datums.length - 1) return null;
            const edge = i === 0 ? 'start' : i === datums.length - 1 ? 'end' : 'middle';
            const x = xs[i]!;
            // The first and last labels always show, so a middle one that would touch either
            // gives way rather than run into it.
            if (
              edge === 'middle' &&
              (x - LABEL_WIDTH / 2 < labelInset + LABEL_WIDTH ||
                x + LABEL_WIDTH / 2 > width - labelInset - LABEL_WIDTH)
            ) {
              return null;
            }
            return (
              <Text
                key={i}
                variant="caption"
                numberOfLines={1}
                style={{
                  position: 'absolute',
                  width: LABEL_WIDTH,
                  left:
                    edge === 'start'
                      ? labelInset
                      : edge === 'end'
                        ? width - LABEL_WIDTH - labelInset
                        : x - LABEL_WIDTH / 2,
                  textAlign: edge === 'start' ? 'left' : edge === 'end' ? 'right' : 'center',
                }}
              >
                {datum.label}
              </Text>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}
