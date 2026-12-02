import { View } from 'react-native';
import Animated, { useAnimatedProps, type SharedValue } from 'react-native-reanimated';
import Svg, { Rect } from 'react-native-svg';
import { Text } from '../components/text';
import { cn } from '../lib/cn';
import { useThemeColors } from '../lib/theme-colors';
import { useChartReveal, useChartWidth } from './reveal';
import { extentOf, linearScale } from './scale';
import { seriesSummary } from './summary';
import { useAgentChart } from './agent-chart';
import { toDatums, type ChartBaseProps, type ChartData } from './types';

const AnimatedRect = Animated.createAnimatedComponent(Rect);

export interface BarChartProps extends ChartBaseProps {
  /** Values in order, or `{ label, value }` pairs; labels show under the bars. */
  data: ChartData;
  /**
   * The bar drawn at full strength; the rest are softened so it stands out. The last bar
   * by default, the one a reader compares the rest with. Pass `null` for all at full.
   */
  highlight?: number | null;
  /** Width in points; measured from layout when left out. */
  width?: number;
}

/** One bar that grows from the baseline as the chart reveals. */
function Bar({
  x,
  width,
  height,
  baseline,
  color,
  opacity,
  progress,
}: {
  x: number;
  width: number;
  height: number;
  baseline: number;
  color: string;
  opacity: number;
  progress: SharedValue<number>;
}) {
  // Geometry goes through animated props: react-native-svg is retiring `x` and `y` as
  // props in favour of transforms.
  const grow = useAnimatedProps(() => ({
    x,
    y: baseline - height * progress.value,
    height: height * progress.value,
  }));
  return (
    <AnimatedRect
      width={width}
      rx={Math.min(6, width / 2)}
      fill={color}
      opacity={opacity}
      animatedProps={grow}
    />
  );
}

/**
 * Amounts side by side, from a zero baseline: bars that grow once as the chart appears,
 * one of them highlighted. One image to a screen reader, named by a summary.
 */
export function BarChart({
  data,
  height = 160,
  color,
  highlight,
  width: fixedWidth,
  formatValue,
  accessibilityLabel,
  className,
  style,
  ...props
}: BarChartProps) {
  const colors = useThemeColors();
  const fill = color ?? colors.primary;
  const { width, onLayout } = useChartWidth(fixedWidth);
  const progress = useChartReveal();
  const datums = toDatums(data);
  const summary = seriesSummary('Bar chart', datums, formatValue);
  useAgentChart({ label: accessibilityLabel, summary, values: datums, formatValue });
  const strong = highlight === undefined ? datums.length - 1 : highlight;

  const extent = extentOf(
    datums.map((datum) => datum.value),
    true
  );
  const y = linearScale(extent, [height, 4]);
  const baseline = y(0);
  const slot = datums.length > 0 ? width / datums.length : 0;
  const barWidth = Math.max(2, Math.min(slot * 0.62, 40));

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
        {width > 0 ? (
          <Svg width={width} height={height}>
            {datums.map((datum, i) => (
              <Bar
                key={i}
                x={i * slot + (slot - barWidth) / 2}
                width={barWidth}
                height={Math.max(0, baseline - y(Math.max(0, datum.value)))}
                baseline={baseline}
                color={fill}
                opacity={strong === null || strong === i ? 1 : 0.32}
                progress={progress}
              />
            ))}
          </Svg>
        ) : null}
      </View>
      {datums.some((datum) => datum.label) ? (
        <View className="mt-2 flex-row">
          {datums.map((datum, i) => (
            <Text
              key={i}
              variant="caption"
              numberOfLines={1}
              className={cn('flex-1 text-center', strong === i && 'font-semibold text-foreground')}
            >
              {datum.label ?? ''}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}
