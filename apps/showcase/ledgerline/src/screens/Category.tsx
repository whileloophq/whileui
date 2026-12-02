import { View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import {
  Button,
  ButtonText,
  cn,
  EmptyState,
  ListItem,
  Text,
  useThemeColors,
} from '@thewhileloop/whileui';
import { ProgressRing } from '@thewhileloop/whileui/charts';
import {
  CATEGORIES,
  DAYS_LEFT,
  MONTH_GONE,
  RENEWALS,
  SPENDING_CATEGORIES,
  TODAY,
  type CategoryKey,
} from '../data';
import { formatMoney, formatPercent, formatWhole, monthName } from '../format';
import { useStore } from '../store';
import {
  CategoryTile,
  Panel,
  Screen,
  ScreenHeader,
  SectionHeading,
  TransactionRow,
  tabular,
} from '../ui';

export function isSpendingCategory(value: unknown): value is CategoryKey {
  return (SPENDING_CATEGORIES as readonly unknown[]).includes(value);
}

/** Back where the reader came from; to Budgets when they arrived by a link. */
function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/budgets');
}

function BackButton() {
  const colors = useThemeColors();
  return (
    <Button
      size="icon"
      variant="outline"
      accessibilityLabel="Back"
      className="h-11 w-11 rounded-full border-hairline bg-card"
      onPress={goBack}
    >
      <Feather name="chevron-left" size={20} color={colors.foreground} />
    </Button>
  );
}

/** One category's month: its budget against the pace, what is renewing, every transaction. */
export function CategoryScreen({ categoryKey }: { categoryKey: string | undefined }) {
  const colors = useThemeColors();
  const { spending, transactions, setOpenId, setEditing } = useStore();
  const month = monthName(TODAY);

  if (!isSpendingCategory(categoryKey)) {
    return (
      <Screen tabs={false}>
        <View className="flex-row px-5 pt-4">
          <BackButton />
        </View>
        <EmptyState
          className="mt-16"
          icon={<Feather name="pie-chart" size={28} color={colors.mutedForeground} />}
          title="No such category"
          description="This link points to a category Ledgerline does not track."
          action={{ label: 'Open budgets', onPress: () => router.replace('/budgets') }}
        />
      </Screen>
    );
  }

  const category = CATEGORIES[categoryKey];
  const item = spending.find((entry) => entry.key === categoryKey)!;
  const share = item.budget > 0 ? item.spent / item.budget : 0;
  const over = item.spent > item.budget;
  const ahead = !over && !category.fixed && share > MONTH_GONE + 0.1;
  const rows = transactions.filter((entry) => entry.category === categoryKey);
  const renewals = categoryKey === 'subscriptions' ? RENEWALS : [];

  return (
    <Screen tabs={false}>
      <View className="flex-row items-center gap-3 px-5 pt-4">
        <BackButton />
      </View>
      <ScreenHeader eyebrow={month} title={category.label} />

      <Panel className="mt-4 p-5">
        <View className="flex-row items-center gap-5">
          <ProgressRing
            value={share}
            size={76}
            thickness={8}
            color={over ? colors.destructive : category.color}
            accessibilityLabel={`${formatPercent(share)} of the ${category.label} budget used`}
          >
            <CategoryTile icon={category.icon} color={category.color} size={32} />
          </ProgressRing>
          <View className="flex-1">
            <Text size="xl" className="font-light tracking-tight" style={tabular}>
              {formatWhole(item.spent)}
            </Text>
            <Text size="sm" variant="caption" style={tabular}>
              spent of {formatWhole(item.budget)} · {DAYS_LEFT} days left
            </Text>
            <Text
              size="sm"
              className={cn(
                'mt-2 font-medium',
                over ? 'text-coral' : ahead ? 'text-sand' : 'text-mint'
              )}
              style={tabular}
            >
              {over
                ? `${formatMoney(item.spent - item.budget)} over`
                : category.fixed
                  ? `${formatMoney(item.budget - item.spent)} left for monthly bills`
                  : ahead
                    ? `Ahead of pace, ${formatMoney(item.budget - item.spent)} left`
                    : `On pace, ${formatMoney(item.budget - item.spent)} left`}
            </Text>
          </View>
        </View>
        <Button
          variant="outline"
          className="mt-5"
          onPress={() => setEditing(categoryKey)}
          accessibilityHint={`Changes the monthly limit for ${category.label}`}
        >
          <ButtonText>Edit budget</ButtonText>
        </Button>
      </Panel>

      {renewals.length > 0 ? (
        <>
          <SectionHeading title="Renewing next week" />
          <Panel className="overflow-hidden">
            {renewals.map((renewal, i) => (
              <ListItem
                key={renewal.merchant}
                icon={<CategoryTile icon={renewal.icon} color={category.color} />}
                title={renewal.merchant}
                subtitle={renewal.when}
                showBorder={i < renewals.length - 1}
                action={
                  <Text size="base" className="font-medium" style={tabular}>
                    {formatMoney(renewal.amount)}
                  </Text>
                }
              />
            ))}
          </Panel>
        </>
      ) : null}

      <SectionHeading title={`${category.label} in ${month}`} />
      {rows.length > 0 ? (
        <Panel className="overflow-hidden">
          {rows.map((entry, i) => (
            <TransactionRow
              key={entry.id}
              item={entry}
              showBorder={i < rows.length - 1}
              onPress={() => setOpenId(entry.id)}
            />
          ))}
        </Panel>
      ) : (
        <EmptyState
          className="mt-4"
          icon={<Feather name={category.icon} size={28} color={colors.mutedForeground} />}
          title={`Nothing in ${category.label} yet`}
          description={`No ${category.label.toLowerCase()} spending so far in ${month}.`}
        />
      )}
    </Screen>
  );
}
