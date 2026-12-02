import type { ViewProps } from 'react-native';
import type { FormatValue } from './summary';

/** One value, with the label a reader and a screen reader know it by. */
export interface ChartDatum {
  label?: string;
  value: number;
}

export type ChartData = readonly number[] | readonly ChartDatum[];

export function toDatums(data: ChartData): ChartDatum[] {
  return (data as readonly (number | ChartDatum)[]).map((item) =>
    typeof item === 'number' ? { value: item } : item
  );
}

export interface ChartBaseProps extends Omit<ViewProps, 'children'> {
  /** Height of the drawing, in points. */
  height?: number;
  /** The series colour; the theme's primary by default. */
  color?: string;
  /** How a value reads in the spoken summary, such as a currency. */
  formatValue?: FormatValue;
  /** Replaces the spoken summary when you have a better one. */
  accessibilityLabel?: string;
  className?: string;
}
