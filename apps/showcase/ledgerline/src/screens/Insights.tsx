import { View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { cn, focusRing, ListItem, Pressable, Text, useThemeColors } from '@thewhileloop/whileui';
import { BarChart } from '@thewhileloop/whileui/charts';
import { CATEGORIES, DAYS_LEFT, MONTHLY_SPEND, RENEWALS, TODAY, type IconName } from '../data';
import { formatMoney, formatPercent, formatWhole, monthName } from '../format';
import { useStore } from '../store';
import { CategoryTile, Panel, Screen, ScreenHeader, SectionHeading, tabular } from '../ui';

function Stat({
  label,
  value,
  tone,
  hint,
  onPress,
}: {
  label: string;
  value: string;
  tone?: 'mint';
  hint?: string;
  onPress?: () => void;
}) {
  const colors = useThemeColors();
  const content = (
    <>
      <View className="flex-row items-center justify-between">
        <Text size="xs" variant="caption">
          {label}
        </Text>
        {onPress ? <Feather name="chevron-right" size={16} color={colors.mutedForeground} /> : null}
      </View>
      <Text
        size="xl"
        className={cn('mt-2 font-light tracking-tight', tone === 'mint' && 'text-mint')}
        style={tabular}
      >
        {value}
      </Text>
    </>
  );
  const frame = 'flex-1 rounded-xl border border-hairline bg-card p-4';
  if (!onPress) return <View className={frame}>{content}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${value}`}
      accessibilityHint={hint}
      onPress={onPress}
      className={cn(frame, 'active:bg-state-pressed', focusRing)}
    >
      {content}
    </Pressable>
  );
}

export function InsightsScreen() {
  const colors = useThemeColors();
  const { spending, spent, income } = useStore();
  const month = monthName(TODAY);
  const months = [
    ...MONTHLY_SPEND.map(({ label, value }) => ({ label, value })),
    { label: month.slice(0, 3), value: Math.round(spent) },
  ];
  const last = MONTHLY_SPEND[MONTHLY_SPEND.length - 1]!;
  const saved = (income - spent) / income;

  // The three day-to-day categories that moved most against last month, by share.
  const changes = spending
    .filter((item) => !CATEGORIES[item.key].fixed)
    .map((item) => {
      const before = CATEGORIES[item.key].lastMonth ?? 0;
      return { ...item, before, delta: before ? (item.spent - before) / before : 0 };
    })
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
    .slice(0, 3);

  const renewing = RENEWALS.reduce((sum, item) => sum + item.amount, 0);
  const highest = MONTHLY_SPEND.reduce((top, item) => (item.value > top.value ? item : top));

  return (
    <Screen>
      <ScreenHeader eyebrow={`${MONTHLY_SPEND[0]!.month} to ${month}`} title="Insights" />

      <Panel className="mt-4 p-5">
        <Text size="sm" variant="caption">
          Spent in {month} so far
        </Text>
        <Text size="2xl" className="mt-1 font-light tracking-tight" style={tabular}>
          {formatWhole(spent)}
        </Text>
        <Text size="sm" variant="caption" className="mt-1" style={tabular}>
          {formatWhole(last.value - spent)} under {last.month}, with {DAYS_LEFT} days to go
        </Text>
        <BarChart
          className="mt-6"
          data={months}
          height={132}
          formatValue={formatWhole}
          accessibilityLabel={`Spending by month, ${MONTHLY_SPEND[0]!.month} to ${month}. Highest ${formatWhole(highest.value)} in ${highest.month}; ${month} so far ${formatWhole(spent)}.`}
        />
      </Panel>

      <View className="mt-3 flex-row gap-3 px-5">
        <Stat
          label="Money in"
          value={formatWhole(income)}
          hint="Shows this month's income in Activity"
          onPress={() => router.navigate({ pathname: '/activity', params: { filter: 'in' } })}
        />
        <Stat label="Kept" value={formatPercent(saved)} tone="mint" />
      </View>

      <SectionHeading title={`Against ${last.month}`} />
      <Panel className="overflow-hidden">
        {changes.map((item, i) => {
          const category = CATEGORIES[item.key];
          const up = item.delta > 0;
          const arrow: IconName = up ? 'arrow-up-right' : 'arrow-down-right';
          return (
            <ListItem
              key={item.key}
              icon={<CategoryTile icon={category.icon} color={category.color} />}
              title={`${category.label} is ${up ? 'up' : 'down'} ${formatPercent(Math.abs(item.delta))}`}
              subtitle={`${formatWhole(item.spent)} against ${formatWhole(item.before)} by now in ${last.month}`}
              showBorder={i < changes.length - 1}
              onPress={() => router.push(`/category/${item.key}`)}
              accessibilityHint={`Opens ${category.label}`}
              action={
                <Feather name={arrow} size={18} color={up ? colors.destructive : colors.primary} />
              }
            />
          );
        })}
      </Panel>

      <SectionHeading title="Renewing next week" />
      <Panel className="overflow-hidden">
        {RENEWALS.map((item) => (
          <ListItem
            key={item.merchant}
            icon={<CategoryTile icon={item.icon} color={CATEGORIES.subscriptions.color} />}
            title={item.merchant}
            subtitle={item.when}
            onPress={() => router.push('/category/subscriptions')}
            accessibilityHint="Opens Subscriptions"
            action={
              <Text size="base" className="font-medium" style={tabular}>
                {formatMoney(item.amount)}
              </Text>
            }
          />
        ))}
        <View className="flex-row justify-between bg-raised px-4 py-3">
          <Text size="sm" variant="caption">
            Due next week
          </Text>
          <Text size="sm" className="font-semibold" style={tabular}>
            {formatMoney(renewing)}
          </Text>
        </View>
      </Panel>
    </Screen>
  );
}
