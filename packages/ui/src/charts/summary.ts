/**
 * What a screen reader says for a chart. A chart is one image to assistive technology, so
 * its label carries the part a sighted reader takes from it at a glance: how many values,
 * the range, where it peaks, and how it ends.
 */

export type FormatValue = (value: number) => string;

const NUMBER = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });

export const defaultFormat: FormatValue = (value) => NUMBER.format(value);

export interface LabelledValue {
  label?: string;
  value: number;
}

function at(item: LabelledValue, index: number) {
  return item.label ?? `point ${index + 1}`;
}

/** A line or bar series: its range, its highest and lowest, and its last value. */
export function seriesSummary(
  kind: 'Line chart' | 'Bar chart',
  data: readonly LabelledValue[],
  format: FormatValue = defaultFormat
): string {
  if (data.length === 0) return `${kind}, no data.`;
  let high = 0;
  let low = 0;
  data.forEach((item, index) => {
    if (item.value > data[high]!.value) high = index;
    if (item.value < data[low]!.value) low = index;
  });
  const first = data[0]!;
  const last = data[data.length - 1]!;
  const parts = [
    `${kind}, ${data.length} ${data.length === 1 ? 'value' : 'values'}`,
    `highest ${format(data[high]!.value)} at ${at(data[high]!, high)}`,
    `lowest ${format(data[low]!.value)} at ${at(data[low]!, low)}`,
  ];
  if (data.length > 1) {
    parts.push(`from ${format(first.value)} to ${format(last.value)}`);
  }
  return `${parts.join(', ')}.`;
}

/** Parts of a whole, largest first, each with its share. */
export function partsSummary(
  parts: readonly LabelledValue[],
  format: FormatValue = defaultFormat
): string {
  const total = parts.reduce((sum, part) => sum + Math.max(0, part.value), 0);
  if (total === 0) return 'Donut chart, no data.';
  const described = [...parts]
    .map((part, index) => ({ part, index }))
    .sort((a, b) => b.part.value - a.part.value)
    .map(
      ({ part, index }) =>
        `${at(part, index)} ${format(part.value)}, ${Math.round((part.value / total) * 100)}%`
    );
  return `Donut chart, ${parts.length} parts totalling ${format(total)}: ${described.join('; ')}.`;
}
