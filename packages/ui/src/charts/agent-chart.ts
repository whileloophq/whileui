// A chart as an agent reads it: the values a screen reader hears only as a summary, each
// with its label and as the chart formats it. Read-only; there is nothing to operate.
import { useAgentControl } from '../lib/agent-control';
import { defaultFormat, type FormatValue, type LabelledValue } from './summary';

/** Registers a chart while mounted. A decorative one, labelled `""`, registers nothing. */
export function useAgentChart({
  label,
  summary,
  values,
  formatValue = defaultFormat,
}: {
  /** The caller's `accessibilityLabel`, when it gave one. */
  label?: string;
  /** The spoken summary, which names the chart when the caller did not. */
  summary: string;
  values: readonly LabelledValue[];
  formatValue?: FormatValue;
}) {
  useAgentControl(
    label === ''
      ? null
      : {
          kind: 'chart',
          label: label ?? summary,
          read: () => ({
            summary,
            values: values.map((item, index) => ({
              label: item.label ?? `point ${index + 1}`,
              value: item.value,
              text: formatValue(item.value),
            })),
          }),
          actions: {},
        }
  );
}
