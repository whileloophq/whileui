import type { ReactNode } from 'react';
import { View, type TextStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import {
  cn,
  colorWithOpacity,
  Container,
  focusRing,
  KeyboardAwareScrollView,
  ListItem,
  Pressable,
  Text,
} from '@thewhileloop/whileui';
import { CATEGORIES, type IconName, type Transaction } from './data';
import { formatSigned, splitMoney } from './format';

/** Room under the last block so the floating nav never covers it. */
export const NAV_CLEARANCE = 120;

/**
 * A screen's scroll root and column. It scrolls in `KeyboardAwareScrollView` because
 * Activity holds a search field; the column sits on the content container so the
 * scrollbar stays at the window's edge on a wide screen.
 */
export function Screen({ children, tabs = true }: { children: ReactNode; tabs?: boolean }) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAwareScrollView
      showsVerticalScrollIndicator={false}
      contentContainerClassName="w-full max-w-xl self-center"
      contentContainerStyle={{
        paddingTop: insets.top,
        paddingBottom: insets.bottom + (tabs ? NAV_CLEARANCE : 32),
      }}
    >
      <Container size="sm">{children}</Container>
    </KeyboardAwareScrollView>
  );
}

/** Figures line up in columns. */
export const tabular: TextStyle = { fontVariant: ['tabular-nums'] };

const MONEY_FIGURE = {
  md: { size: 'xl' },
  lg: { size: '2xl' },
  xl: { variant: 'display' },
} as const;
const MONEY_CENTS = { md: 'lg', lg: 'lg', xl: 'xl' } as const;

/**
 * An amount set light and large, its cents smaller and fainter: the balance reads at a
 * glance and the cents are there for anyone who looks.
 */
export function Money({
  value,
  size = 'lg',
  className,
}: {
  value: number;
  size?: 'md' | 'lg' | 'xl';
  className?: string;
}) {
  const { dollars, cents } = splitMoney(value);
  // Steps on the theme's type scale: the figure, and its cents a few steps down.
  const big = MONEY_FIGURE[size];
  return (
    <Text
      {...big}
      accessibilityLabel={`${dollars}${cents}`}
      className={cn('font-light tracking-tight text-foreground', className)}
      style={tabular}
    >
      {dollars}
      <Text size={MONEY_CENTS[size]} className="font-light text-muted-foreground" style={tabular}>
        {cents}
      </Text>
    </Text>
  );
}

/** A category's icon on a tile of its own colour. */
export function CategoryTile({
  icon,
  color,
  size = 40,
}: {
  icon: IconName;
  color: string;
  size?: number;
}) {
  return (
    <View
      aria-hidden
      // On the theme's radius scale, by the tile's size.
      className={cn(
        'items-center justify-center',
        size >= 48 ? 'rounded-lg' : size <= 24 ? 'rounded-sm' : 'rounded-md'
      )}
      style={{ width: size, height: size, backgroundColor: colorWithOpacity(color, 0.12) }}
    >
      <Feather name={icon} size={size * 0.42} color={color} />
    </View>
  );
}

/** A transaction: who, what and when on the left, the signed amount on the right. */
export function TransactionRow({
  item,
  onPress,
  showBorder = true,
}: {
  item: Transaction;
  onPress: () => void;
  showBorder?: boolean;
}) {
  const category = CATEGORIES[item.category];
  const income = item.amount > 0;
  return (
    <ListItem
      icon={<CategoryTile icon={category.icon} color={category.color} />}
      title={item.merchant}
      subtitle={`${category.label} · ${item.time}`}
      showBorder={showBorder}
      onPress={onPress}
      accessibilityHint="Opens the transaction"
      action={
        <Text
          size="base"
          className={cn('font-medium', income ? 'text-mint' : 'text-foreground')}
          style={tabular}
        >
          {formatSigned(item.amount)}
        </Text>
      }
    />
  );
}

/** A screen's title, with room on the right for one action. */
export function ScreenHeader({
  eyebrow,
  title,
  action,
}: {
  eyebrow?: string;
  title: string;
  action?: ReactNode;
}) {
  return (
    <View className="flex-row items-end justify-between px-5 pb-2 pt-4">
      <View className="flex-1">
        {eyebrow ? (
          <Text size="xs" variant="eyebrow" className="mb-1 uppercase tracking-widest">
            {eyebrow}
          </Text>
        ) : null}
        <Text size="2xl" accessibilityRole="header" className="font-semibold tracking-tight">
          {title}
        </Text>
      </View>
      {action}
    </View>
  );
}

/** A heading over a block, with an optional quiet link on the right. */
export function SectionHeading({
  title,
  action,
  onAction,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <View className="mb-3 mt-8 flex-row items-center justify-between px-5">
      <Text size="base" accessibilityRole="header" className="font-semibold">
        {title}
      </Text>
      {action && onAction ? (
        <Pressable
          accessibilityRole="button"
          onPress={onAction}
          hitSlop={10}
          className={cn('rounded-md', focusRing)}
        >
          <Text size="sm" className="font-medium text-mint">
            {action}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/** The raised surface every block sits on: graphite, a hairline, generous corners. */
export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <View className={cn('mx-5 rounded-xl border border-hairline bg-card', className)}>
      {children}
    </View>
  );
}
