import { View } from 'react-native';
import { cn, focusRingInset, Pressable, Text, useThemeColors } from '@thewhileloop/whileui';
import { DonutChart, ProgressRing } from '@thewhileloop/whileui/charts';
import { CATEGORIES, DAYS_LEFT, MONTH_GONE, TODAY } from '../data';
import { formatWhole, monthName } from '../format';
import { useStore, type CategorySpend } from '../store';
import { CategoryTile, Panel, Screen, ScreenHeader, SectionHeading, tabular } from '../ui';

function BudgetRow({ item, last }: { item: CategorySpend; last: boolean }) {
  const colors = useThemeColors();
  const { setEditing } = useStore();
  const category = CATEGORIES[item.key];
  const share = item.spent / item.budget;
  const over = item.spent > item.budget;
  const ahead = !over && !category.fixed && share > MONTH_GONE + 0.1;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Edits this budget"
      onPress={() => setEditing(item.key)}
      className={cn(
        'flex-row items-center gap-4 px-4 py-4 active:bg-state-pressed',
        !last && 'border-b border-hairline',
        focusRingInset
      )}
    >
      <CategoryTile icon={category.icon} color={category.color} />
      <View className="flex-1">
        <Text size="base" className="font-medium">
          {category.label}
        </Text>
        <Text size="sm" variant="caption" style={tabular}>
          {formatWhole(item.spent)} of {formatWhole(item.budget)}
        </Text>
      </View>
      <View className="items-end">
        <Text
          size="sm"
          className={cn(
            'font-medium',
            over ? 'text-coral' : ahead ? 'text-sand' : 'text-foreground'
          )}
          style={tabular}
        >
          {over
            ? `${formatWhole(item.spent - item.budget)} over`
            : `${formatWhole(item.budget - item.spent)} left`}
        </Text>
        <Text size="xs" variant="caption">
          {over
            ? 'Over budget'
            : category.fixed
              ? 'Monthly bills'
              : ahead
                ? 'Ahead of pace'
                : 'On pace'}
        </Text>
      </View>
      <ProgressRing
        value={share}
        size={34}
        thickness={4}
        color={over ? colors.destructive : category.color}
        accessibilityLabel={`${category.label} budget used`}
      />
    </Pressable>
  );
}

export function BudgetsScreen() {
  const { spending, spent, budget } = useStore();
  const ordered = [...spending].sort((a, b) => b.spent / b.budget - a.spent / a.budget);
  const segments = spending
    .filter((item) => item.spent > 0)
    .map((item) => ({
      label: CATEGORIES[item.key].label,
      value: item.spent,
      color: CATEGORIES[item.key].color,
    }));

  return (
    <Screen>
      <ScreenHeader eyebrow={`${monthName(TODAY)} · ${DAYS_LEFT} days left`} title="Budgets" />

      <View className="mt-6 items-center">
        <DonutChart segments={segments} size={232} thickness={16} gap={4} formatValue={formatWhole}>
          <Text size="xs" variant="caption" className="uppercase tracking-widest">
            Spent
          </Text>
          <Text size="2xl" className="mt-1 font-light tracking-tight" style={tabular}>
            {formatWhole(spent)}
          </Text>
          <Text size="sm" variant="caption" style={tabular}>
            of {formatWhole(budget)}
          </Text>
        </DonutChart>
      </View>

      <View className="mt-7 flex-row flex-wrap justify-center gap-x-4 gap-y-2 px-8">
        {segments.map((segment) => (
          <View key={segment.label} className="flex-row items-center gap-1.5">
            <View className="h-2 w-2 rounded-full" style={{ backgroundColor: segment.color }} />
            <Text size="xs" variant="caption">
              {segment.label}
            </Text>
          </View>
        ))}
      </View>

      <SectionHeading title="By category" />
      <Panel className="overflow-hidden">
        {ordered.map((item, i) => (
          <BudgetRow key={item.key} item={item} last={i === ordered.length - 1} />
        ))}
      </Panel>
    </Screen>
  );
}
