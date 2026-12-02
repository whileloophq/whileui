import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { cn } from '../lib/cn';
import { useThemeColors } from '../lib/theme-colors';
import { useChartWidth } from './reveal';
import { extentOf, linearScale, smoothPath, spread } from './scale';
import { seriesSummary } from './summary';
import { useAgentChart } from './agent-chart';
import { toDatums, type ChartBaseProps, type ChartData } from './types';

export interface SparklineProps extends ChartBaseProps {
  data: ChartData;
  /** Width in points; measured from layout when left out. */
  width?: number;
  /**
   * Replaces the spoken summary. Pass `""` when the line only decorates figures a screen
   * reader already reads beside it: the sparkline is then hidden from assistive tech
   * rather than announced as an unnamed image.
   */
  accessibilityLabel?: string;
}

/**
 * A trend at a glance, in a row or beside a figure: a line with no axes, no fill and no
 * animation, small enough to repeat down a list.
 */
export function Sparkline({
  data,
  height = 28,
  width: fixedWidth,
  color,
  formatValue,
  accessibilityLabel,
  className,
  style,
  ...props
}: SparklineProps) {
  const colors = useThemeColors();
  const { width, onLayout } = useChartWidth(fixedWidth);
  const datums = toDatums(data);
  const summary = seriesSummary('Line chart', datums, formatValue);
  useAgentChart({ label: accessibilityLabel, summary, values: datums, formatValue });
  const values = datums.map((datum) => datum.value);
  const y = linearScale(extentOf(values), [height - 2, 2]);
  const xs = spread(values.length, Math.max(0, width - 4)).map((x) => x + 2);
  const path = smoothPath(values.map((value, i) => [xs[i]!, y(value)] as const));
  const decorative = accessibilityLabel === '';
  const a11y = decorative
    ? ({
        accessible: false,
        'aria-hidden': true,
        importantForAccessibility: 'no-hide-descendants',
        accessibilityElementsHidden: true,
      } as const)
    : ({
        accessible: true,
        accessibilityRole: 'image',
        accessibilityLabel: accessibilityLabel ?? summary,
      } as const);

  return (
    <View
      {...a11y}
      className={cn(fixedWidth === undefined && 'w-full', className)}
      style={[{ height, width: fixedWidth }, style]}
      onLayout={onLayout}
      {...props}
    >
      {width > 0 && values.length > 1 ? (
        <Svg width={width} height={height}>
          <Path
            d={path}
            stroke={color ?? colors.primary}
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </Svg>
      ) : null}
    </View>
  );
}
