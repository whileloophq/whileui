import { useState } from 'react';
import { View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import {
  Avatar,
  AvatarFallback,
  Button,
  ButtonText,
  cn,
  colorWithOpacity,
  focusRing,
  Pressable,
  ScrollFade,
  SegmentedControl,
  SegmentedControlItem,
  SegmentedControlItemText,
  Skeleton,
  Spinner,
  Text,
  useThemeColors,
} from '@thewhileloop/whileui';
import { LineChart, ProgressRing, Sparkline } from '@thewhileloop/whileui/charts';
import {
  ACCOUNTS,
  BROKERAGE_LAST_SEEN,
  CATEGORIES,
  DAYS_LEFT,
  NET_WORTH,
  NOW,
  NET_WORTH_HISTORY,
  RANGE_NAMES,
  TODAY,
  type Account,
  type Range,
} from '../data';
import { formatMoney, formatPercent, formatWhole, longDay, monthName } from '../format';
import { useStore } from '../store';
import { CategoryTile, Money, Panel, Screen, SectionHeading, TransactionRow, tabular } from '../ui';

const RANGES: Range[] = ['1M', '3M', '1Y', 'All'];

/** "Good evening" for a 24-hour "19:24". */
function greeting(time: string): string {
  const hour = Number(time.slice(0, 2));
  return hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
}

/** The brokerage card when its sign-in has lapsed: the last balance it saw, and a way back. */
function ReconnectCard({ account }: { account: Account }) {
  const colors = useThemeColors();
  const { brokerage, reconnect } = useStore();
  const busy = brokerage === 'reconnecting';
  return (
    <View className="w-44 rounded-xl border border-hairline bg-card p-4">
      <View className="flex-row items-center justify-between">
        <Feather name={account.icon} size={16} color={colors.mutedForeground} />
        <View className="flex-row items-center gap-1.5">
          <View className="h-1.5 w-1.5 rounded-full bg-coral" />
          <Text size="xs" className="text-coral">
            {busy ? 'Connecting' : 'Signed out'}
          </Text>
        </View>
      </View>
      <Text size="sm" className="mt-5 font-medium">
        {account.name}
      </Text>
      <Text size="xs" variant="caption">
        Last seen {BROKERAGE_LAST_SEEN}
      </Text>
      <Text
        size="lg"
        className="mt-3 font-light tracking-tight text-muted-foreground"
        style={tabular}
      >
        {formatMoney(account.balance)}
      </Text>
      <Button
        size="sm"
        variant="outline"
        className="mt-3 rounded-full"
        disabled={busy}
        onPress={reconnect}
        accessibilityHint="Signs in to the brokerage again to refresh this balance"
      >
        {busy ? <Spinner size="sm" /> : null}
        <ButtonText>{busy ? 'Reconnecting' : 'Reconnect'}</ButtonText>
      </Button>
    </View>
  );
}

/** Home while accounts sync: the same shapes as the page it becomes. */
function HomeSkeleton() {
  return (
    // A busy indicator with a name: a label on a role-less view is announced nowhere on web.
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Syncing your accounts"
      aria-busy
      className="px-5"
    >
      <Skeleton className="mt-9 h-3 w-24 rounded-sm" />
      <Skeleton className="mt-3 h-12 w-64 rounded-md" />
      <Skeleton className="mt-3 h-4 w-40 rounded-sm" />
      <Skeleton className="mt-8 h-40 w-full rounded-lg" />
      <Skeleton className="mt-6 h-11 w-full rounded-full" />
      <View className="mt-10 flex-row gap-3">
        <Skeleton className="h-40 w-44 rounded-xl" />
        <Skeleton className="h-40 w-44 rounded-xl" />
      </View>
    </View>
  );
}

/**
 * The credit card as the card itself: its proportions, a sheen of the brand's mint, the
 * last four digits. The one object in the app a reader would recognise in their wallet.
 */
function CardFace({ account }: { account: Account }) {
  const colors = useThemeColors();
  return (
    <View
      accessible
      accessibilityLabel={`${account.name}, ${account.detail}, owed ${formatMoney(Math.abs(account.balance))}`}
      className="h-40 w-64 justify-between overflow-hidden rounded-xl border border-hairline p-4"
      style={{
        // Gradients are styles in React Native 0.88, computed from the theme's colours.
        backgroundImage: `linear-gradient(135deg, ${colors.secondary} 0%, ${colors.background} 70%), radial-gradient(circle at 90% 0%, ${colorWithOpacity(colors.primary, 0.35)} 0%, ${colorWithOpacity(colors.primary, 0)} 55%)`,
      }}
    >
      <View className="flex-row items-center justify-between">
        <Text size="sm" className="font-semibold tracking-tight">
          Ledgerline
        </Text>
        <View
          className="h-6 w-8 rounded-sm"
          style={{ backgroundColor: colorWithOpacity(colors.foreground, 0.22) }}
        />
      </View>
      <View>
        <Text size="xs" variant="caption" style={tabular}>
          Owed · limit $6,000
        </Text>
        <Text size="lg" className="font-light tracking-tight" style={tabular}>
          −{formatMoney(Math.abs(account.balance))}
        </Text>
        <Text size="sm" className="mt-2 tracking-widest text-muted-foreground" style={tabular}>
          •••• •••• •••• 0937
        </Text>
      </View>
    </View>
  );
}

function AccountCard({ account }: { account: Account }) {
  const colors = useThemeColors();
  const { brokerage } = useStore();
  if (account.key === 'brokerage' && brokerage !== 'live') {
    return <ReconnectCard account={account} />;
  }
  if (account.key === 'card') return <CardFace account={account} />;
  const owed = account.balance < 0;
  return (
    <View
      accessible
      accessibilityLabel={`${account.name}, ${account.detail}, ${owed ? 'owed ' : ''}${formatMoney(Math.abs(account.balance))}`}
      className="w-44 rounded-xl border border-hairline bg-card p-4"
    >
      <View className="flex-row items-center justify-between">
        <Feather name={account.icon} size={16} color={colors.mutedForeground} />
        <Sparkline
          data={account.trend}
          width={64}
          height={22}
          color={owed ? colors.destructive : colors.primary}
          // Decoration: the card's own label already says the balance.
          accessibilityLabel=""
        />
      </View>
      <Text size="sm" className="mt-5 font-medium">
        {account.name}
      </Text>
      <Text size="xs" variant="caption">
        {account.detail}
      </Text>
      <Text size="lg" className="mt-3 font-light tracking-tight" style={tabular}>
        {owed ? '−' : ''}
        {formatMoney(Math.abs(account.balance))}
      </Text>
    </View>
  );
}

export function HomeScreen() {
  const colors = useThemeColors();
  const { transactions, spending, spent, budget, setOpenId, setAddOpen, synced } = useStore();
  const [range, setRange] = useState<Range>('1M');
  const history = NET_WORTH_HISTORY[range];
  const change = NET_WORTH - history[0]!.value;
  const share = change / history[0]!.value;
  const over = spending.filter((item) => item.spent > item.budget);
  const month = monthName(TODAY);

  return (
    <Screen>
      <View className="flex-row items-center justify-between px-5 pt-4">
        <View className="flex-row items-center gap-3">
          <Avatar size="sm">
            <AvatarFallback>MK</AvatarFallback>
          </Avatar>
          <View>
            <Text size="xs" variant="caption">
              {longDay(TODAY)}
            </Text>
            <Text size="base" className="font-medium">
              {greeting(NOW)}, Maya
            </Text>
          </View>
        </View>
        <Button
          size="icon"
          accessibilityLabel="Add an expense"
          className="h-11 w-11 rounded-full"
          onPress={() => setAddOpen(true)}
        >
          <Feather name="plus" size={20} color={colors.primaryForeground} />
        </Button>
      </View>

      {synced ? (
        <>
          {/* A glow of the brand's mint behind the figure: light, not a picture, leads here. */}
          <View
            pointerEvents="none"
            aria-hidden
            style={{
              position: 'absolute',
              top: -140,
              left: 0,
              right: 0,
              height: 560,
              backgroundImage: `radial-gradient(ellipse at 20% 35%, ${colorWithOpacity(colors.primary, 0.16)} 0%, ${colorWithOpacity(colors.primary, 0)} 60%)`,
            }}
          />
          <View className="mt-9 px-5">
            <Text size="xs" variant="eyebrow" className="uppercase tracking-widest">
              Net worth
            </Text>
            <Money value={NET_WORTH} size="xl" className="mt-2" />
            <View className="mt-2 flex-row items-center gap-1.5">
              <Feather
                name={change >= 0 ? 'arrow-up-right' : 'arrow-down-right'}
                size={15}
                color={change >= 0 ? colors.primary : colors.destructive}
              />
              <Text
                size="sm"
                className={cn('font-medium', change >= 0 ? 'text-mint' : 'text-coral')}
                style={tabular}
              >
                {formatWhole(Math.abs(change))} · {formatPercent(Math.abs(share))}
              </Text>
              <Text size="sm" variant="caption">
                {RANGE_NAMES[range]}
              </Text>
            </View>
          </View>

          {/* Edge to edge: the line runs off both sides of the screen. */}
          <View className="mt-6">
            <LineChart
              key={range}
              data={history}
              height={200}
              showLabels
              labelInset={20}
              formatValue={formatWhole}
              accessibilityLabel={`Net worth ${RANGE_NAMES[range]}, from ${formatWhole(history[0]!.value)} to ${formatWhole(NET_WORTH)}`}
            />
          </View>
          <View className="mt-5 px-5">
            <SegmentedControl
              value={range}
              onValueChange={(value) => setRange(value as Range)}
              wrap={false}
              accessibilityLabel="Chart range"
            >
              {RANGES.map((item) => (
                <SegmentedControlItem key={item} value={item}>
                  <SegmentedControlItemText>{item}</SegmentedControlItemText>
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
          </View>

          <SectionHeading title="Accounts" />
          <ScrollFade contentContainerClassName="gap-3 px-5">
            {[...ACCOUNTS]
              // Largest balance first: a stable order, so a card never jumps when its state changes.
              .sort((a, b) => b.balance - a.balance)
              .map((account) => (
                <AccountCard key={account.key} account={account} />
              ))}
          </ScrollFade>

          <SectionHeading
            title={month}
            action="All budgets"
            onAction={() => router.navigate('/budgets')}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityHint="Opens your budgets"
            onPress={() => router.navigate('/budgets')}
            className={cn('mx-5 rounded-xl', focusRing)}
          >
            <View className="flex-row items-center gap-5 rounded-xl border border-hairline bg-card p-5">
              <ProgressRing
                value={spent / budget}
                size={76}
                thickness={8}
                accessibilityLabel="Budget used"
              >
                <Text size="sm" className="font-semibold" style={tabular}>
                  {formatPercent(spent / budget)}
                </Text>
              </ProgressRing>
              <View className="flex-1">
                <Text size="xl" className="font-light tracking-tight" style={tabular}>
                  {formatWhole(spent)}
                </Text>
                <Text size="sm" variant="caption">
                  spent of {formatWhole(budget)} · {DAYS_LEFT} days left
                </Text>
                {over.length > 0 ? (
                  <View className="mt-3 flex-row items-center gap-2">
                    <CategoryTile
                      icon={CATEGORIES[over[0]!.key].icon}
                      color={CATEGORIES[over[0]!.key].color}
                      size={22}
                    />
                    <Text size="xs" className="font-medium text-coral" style={tabular}>
                      {CATEGORIES[over[0]!.key].label} is{' '}
                      {formatMoney(over[0]!.spent - over[0]!.budget)} over
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>
          </Pressable>

          <SectionHeading
            title="Recent"
            action="See all"
            onAction={() => router.navigate('/activity')}
          />
          <Panel className="overflow-hidden">
            {transactions.slice(0, 4).map((item, i) => (
              <TransactionRow
                key={item.id}
                item={item}
                showBorder={i < 3}
                onPress={() => setOpenId(item.id)}
              />
            ))}
          </Panel>
        </>
      ) : (
        <HomeSkeleton />
      )}
    </Screen>
  );
}
