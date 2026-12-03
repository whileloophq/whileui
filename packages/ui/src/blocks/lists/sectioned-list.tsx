import React, { Fragment } from 'react';
import { View, type ViewProps } from 'react-native';
import { Separator } from '../../components/separator';
import { Text } from '../../components/text';
import { cn } from '../../lib/cn';
import { AgentSection } from '../../lib/agent-control';

export interface SectionedListProps<T> extends ViewProps {
  /** In display order; a section starts wherever `sectionOf` changes. */
  items: readonly T[];
  /** The heading an item belongs under, such as its month. */
  sectionOf: (item: T) => string;
  keyOf: (item: T) => string;
  renderItem: (item: T) => React.ReactNode;
  /** Draw a divider between rows in a section. @default true */
  separators?: boolean;
  className?: string;
}

/**
 * Rows grouped under a heading wherever the section changes — a month, a day, a letter.
 * With every row in one section it draws no heading, which would only repeat what the
 * reader can see. Headings are headers, so a screen reader can jump between them, and
 * each section's rows are a list, so it says how many there are. An agent finds a row's
 * controls under its heading: `November 2026 > Ramen`.
 *
 * Every item renders: for a bounded list such as one page of results. Use a virtualized
 * `SectionList` for one that can grow without limit.
 */
export function SectionedList<T>({
  items,
  sectionOf,
  keyOf,
  renderItem,
  separators = true,
  className,
  ...props
}: SectionedListProps<T>) {
  // Consecutive runs, not a group-by: a section that recurs later is a new run, in order.
  // Each run is keyed by its title and how many runs of that title came before it, not by
  // its position, so a section added above does not remount the rows below it.
  const runs: { key: string; title: string; items: T[] }[] = [];
  const seen = new Map<string, number>();
  for (const item of items) {
    const title = sectionOf(item);
    const last = runs.at(-1);
    if (last && last.title === title) {
      last.items.push(item);
      continue;
    }
    const occurrence = seen.get(title) ?? 0;
    seen.set(title, occurrence + 1);
    runs.push({ key: `${occurrence}:${title}`, title, items: [item] });
  }
  const headed = new Set(runs.map((run) => run.title)).size > 1;

  return (
    <View className={cn('w-full', className)} {...props}>
      {runs.map((run) => (
        <Fragment key={run.key}>
          {headed ? (
            <Text
              variant="eyebrow"
              accessibilityRole="header"
              className="border-b border-border bg-muted px-3 py-1.5"
            >
              {run.title}
            </Text>
          ) : null}
          <AgentSection label={headed ? run.title : undefined}>
            <View role="list">
              {run.items.map((item, index) => (
                <View key={keyOf(item)} role="listitem">
                  {separators && index > 0 ? <Separator /> : null}
                  {renderItem(item)}
                </View>
              ))}
            </View>
          </AgentSection>
        </Fragment>
      ))}
    </View>
  );
}
