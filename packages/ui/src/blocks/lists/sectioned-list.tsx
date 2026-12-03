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
  const runs: { title: string; items: T[] }[] = [];
  for (const item of items) {
    const title = sectionOf(item);
    const last = runs.at(-1);
    if (last && last.title === title) last.items.push(item);
    else runs.push({ title, items: [item] });
  }
  const headed = new Set(runs.map((run) => run.title)).size > 1;

  return (
    <View className={cn('w-full', className)} {...props}>
      {runs.map((run, runIndex) => (
        <Fragment key={`${runIndex}:${run.title}`}>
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
