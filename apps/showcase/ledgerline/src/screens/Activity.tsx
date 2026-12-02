import { useState } from 'react';
import { View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import {
  EmptyState,
  SearchField,
  SectionedList,
  SegmentedControl,
  SegmentedControlItem,
  SegmentedControlItemText,
  Text,
  useThemeColors,
} from '@thewhileloop/whileui';
import { CATEGORIES, TODAY } from '../data';
import { dayHeading, formatWhole, monthName } from '../format';
import { useStore } from '../store';
import { Panel, Screen, ScreenHeader, TransactionRow, tabular } from '../ui';

const FILTERS = ['all', 'out', 'in'] as const;
type Filter = (typeof FILTERS)[number];

function isFilter(value: unknown): value is Filter {
  return FILTERS.includes(value as Filter);
}

export function ActivityScreen() {
  const colors = useThemeColors();
  const { transactions, setOpenId } = useStore();
  const [query, setQuery] = useState('');
  // The filter lives in the URL (`/activity?filter=in`), so Insights can open income alone
  // and a link or a reload keeps it.
  const params = useLocalSearchParams<{ filter?: string }>();
  const filter: Filter = isFilter(params.filter) ? params.filter : 'all';
  const setFilter = (next: Filter) =>
    router.setParams({ filter: next === 'all' ? undefined : next });

  const needle = query.trim().toLowerCase();
  const shown = transactions.filter((item) => {
    if (filter === 'out' && item.amount > 0) return false;
    if (filter === 'in' && item.amount < 0) return false;
    if (!needle) return true;
    return (
      item.merchant.toLowerCase().includes(needle) ||
      CATEGORIES[item.category].label.toLowerCase().includes(needle)
    );
  });
  const moneyIn = shown.filter((item) => item.amount > 0).reduce((s, i) => s + i.amount, 0);
  const moneyOut = shown.filter((item) => item.amount < 0).reduce((s, i) => s - i.amount, 0);

  return (
    <Screen>
      <ScreenHeader eyebrow={monthName(TODAY)} title="Activity" />
      <View className="gap-3 px-5 pt-3">
        <SearchField
          value={query}
          onChangeText={setQuery}
          placeholder="Search merchants or categories"
          icon={<Feather name="search" size={16} color={colors.mutedForeground} />}
        />
        <SegmentedControl
          value={filter}
          onValueChange={(value) => isFilter(value) && setFilter(value)}
          wrap={false}
          accessibilityLabel="Show"
        >
          <SegmentedControlItem value="all">
            <SegmentedControlItemText>All</SegmentedControlItemText>
          </SegmentedControlItem>
          <SegmentedControlItem value="out">
            <SegmentedControlItemText>Spending</SegmentedControlItemText>
          </SegmentedControlItem>
          <SegmentedControlItem value="in">
            <SegmentedControlItemText>Income</SegmentedControlItemText>
          </SegmentedControlItem>
        </SegmentedControl>
      </View>

      {shown.length > 0 ? (
        <>
          <View className="flex-row gap-3 px-5 pt-5">
            <View className="flex-1 rounded-lg border border-hairline bg-card px-4 py-3">
              <Text size="xs" variant="caption">
                Money in
              </Text>
              <Text size="lg" className="mt-1 font-light text-mint" style={tabular}>
                {formatWhole(moneyIn)}
              </Text>
            </View>
            <View className="flex-1 rounded-lg border border-hairline bg-card px-4 py-3">
              <Text size="xs" variant="caption">
                Money out
              </Text>
              <Text size="lg" className="mt-1 font-light" style={tabular}>
                {formatWhole(moneyOut)}
              </Text>
            </View>
          </View>
          <Panel className="mt-5 overflow-hidden pb-1">
            <SectionedList
              items={shown}
              keyOf={(item) => item.id}
              sectionOf={(item) => dayHeading(item.date, TODAY)}
              renderItem={(item) => (
                <TransactionRow item={item} showBorder={false} onPress={() => setOpenId(item.id)} />
              )}
              separators={false}
            />
          </Panel>
        </>
      ) : (
        <EmptyState
          className="mt-10"
          icon={<Feather name="search" size={28} color={colors.mutedForeground} />}
          title="Nothing matches"
          description={`No transactions in ${monthName(TODAY)} match “${query.trim()}”.`}
          action={{ label: 'Clear search', onPress: () => setQuery('') }}
        />
      )}
    </Screen>
  );
}
