import type { ComponentProps } from 'react';
import type { Feather } from '@expo/vector-icons';
import { addDays, dayMonth, monthProgress, shortDay } from './format';

/**
 * The demo's today. Every date the app shows or counts from comes from here, never the
 * device's clock, so Ledgerline reads the same on any day.
 */
export const TODAY = '2026-11-19';
/** The demo's clock: the time stamped on an expense added today. */
export const NOW = '19:24';
export const YESTERDAY = addDays(TODAY, -1);
const MONTH = monthProgress(TODAY);
/** Days of the month still to come after today. */
export const DAYS_LEFT = MONTH.left;
/** The share of the month gone, to say whether a category is on pace. */
export const MONTH_GONE = MONTH.day / MONTH.length;

export type IconName = ComponentProps<typeof Feather>['name'];

export type CategoryKey =
  | 'groceries'
  | 'dining'
  | 'transport'
  | 'home'
  | 'shopping'
  | 'subscriptions'
  | 'health'
  | 'income';

export interface Category {
  label: string;
  icon: IconName;
  color: string;
  /** The month's limit; income has none. */
  budget?: number;
  /** Last month's spend by the same day of the month, for the comparisons on Insights. */
  lastMonth?: number;
  /** Paid once a month, so there is no pace to keep. */
  fixed?: boolean;
}

export const CATEGORIES: Record<CategoryKey, Category> = {
  home: {
    label: 'Home',
    icon: 'home',
    color: '#8CC8F0',
    budget: 2450,
    lastMonth: 2338,
    fixed: true,
  },
  groceries: {
    label: 'Groceries',
    icon: 'shopping-bag',
    color: '#9FE2BF',
    budget: 600,
    lastMonth: 452,
  },
  dining: { label: 'Dining', icon: 'coffee', color: '#E9C46A', budget: 400, lastMonth: 352 },
  shopping: { label: 'Shopping', icon: 'tag', color: '#F2A7C3', budget: 300, lastMonth: 214 },
  health: { label: 'Health', icon: 'heart', color: '#7FD6D6', budget: 250, lastMonth: 210 },
  transport: {
    label: 'Transport',
    icon: 'navigation',
    color: '#AEB4F5',
    budget: 220,
    lastMonth: 158,
  },
  subscriptions: {
    label: 'Subscriptions',
    icon: 'repeat',
    color: '#C9B4F0',
    budget: 80,
    lastMonth: 62.97,
    fixed: true,
  },
  income: { label: 'Income', icon: 'arrow-down-left', color: '#9FE2BF' },
};

export const SPENDING_CATEGORIES = (Object.keys(CATEGORIES) as CategoryKey[]).filter(
  (key) => key !== 'income'
);

export type AccountKey = 'everyday' | 'savings' | 'brokerage' | 'card';

export interface Account {
  key: AccountKey;
  name: string;
  detail: string;
  balance: number;
  icon: IconName;
  /** Twelve weeks of balances, oldest first. */
  trend: number[];
}

export const ACCOUNTS: Account[] = [
  {
    key: 'everyday',
    name: 'Everyday',
    detail: 'Checking ··4821',
    balance: 8420.18,
    icon: 'credit-card',
    trend: [6120, 7410, 5980, 7020, 8110, 6640, 7290, 8350, 6910, 7720, 8890, 8420],
  },
  {
    key: 'savings',
    name: 'Rainy day',
    detail: 'Savings · 4.1% APY',
    balance: 24310,
    icon: 'umbrella',
    trend: [19800, 20150, 20500, 20900, 21300, 21650, 22100, 22500, 22900, 23400, 23850, 24310],
  },
  {
    key: 'brokerage',
    name: 'Brokerage',
    detail: 'Index funds',
    balance: 41882.55,
    icon: 'trending-up',
    trend: [36200, 36950, 36400, 37800, 38600, 38100, 39400, 40200, 39700, 40900, 41300, 41882],
  },
  {
    key: 'card',
    name: 'Card',
    detail: 'Credit ··0937',
    balance: -1284.4,
    icon: 'square',
    trend: [-820, -1140, -460, -930, -1310, -380, -760, -1190, -540, -880, -1420, -1284],
  },
];

export const NET_WORTH = ACCOUNTS.reduce((sum, account) => sum + account.balance, 0);

export type Range = '1M' | '3M' | '1Y' | 'All';

/** A gently wandering series from `from` to `to`, the same on every run. */
function wander(count: number, from: number, to: number, swing: number): number[] {
  return Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1);
    const drift = from + (to - from) * t;
    const wobble = Math.sin(i * 0.55) * swing + Math.sin(i * 0.23 + 1) * swing * 0.5;
    return i === count - 1 ? to : Math.round(drift + wobble * Math.sin(Math.PI * t));
  });
}

const MONTHS = ['Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'];
/** "20 Oct" for the day `back` days before today. */
function dayLabel(back: number): string {
  return dayMonth(addDays(TODAY, -back));
}

export const NET_WORTH_HISTORY: Record<Range, { label: string; value: number }[]> = {
  '1M': wander(30, 72124, NET_WORTH, 360).map((value, i) => ({
    label: dayLabel(29 - i),
    value,
  })),
  '3M': wander(13, 67150, NET_WORTH, 700).map((value, i) => ({
    label: ['Aug', '', '', '', 'Sep', '', '', '', 'Oct', '', '', '', 'Nov'][i]!,
    value,
  })),
  '1Y': [
    58200,
    59140,
    60310,
    59880,
    61950,
    63420,
    64010,
    66280,
    67150,
    69930,
    72124,
    NET_WORTH,
  ].map((value, i) => ({ label: MONTHS[i]!, value })),
  All: [21400, 30850, 38900, 47200, 58200, NET_WORTH].map((value, i) => ({
    label: String(2021 + i),
    value,
  })),
};

export const RANGE_NAMES: Record<Range, string> = {
  '1M': 'this month',
  '3M': 'in three months',
  '1Y': 'this year',
  All: 'since 2021',
};

/** Spending by month before this one, oldest first: `label` for the chart, `month` for copy. */
export const MONTHLY_SPEND = [
  { label: 'Jun', month: 'June', value: 4620 },
  { label: 'Jul', month: 'July', value: 4980 },
  { label: 'Aug', month: 'August', value: 4410 },
  { label: 'Sep', month: 'September', value: 4750 },
  { label: 'Oct', month: 'October', value: 4890 },
];

export interface Transaction {
  id: string;
  merchant: string;
  category: CategoryKey;
  /** Negative for money out. */
  amount: number;
  /** ISO date. */
  date: string;
  time: string;
  account: AccountKey;
  note?: string;
}

let next = 0;
function t(
  date: string,
  time: string,
  merchant: string,
  category: CategoryKey,
  amount: number,
  account: AccountKey = 'card',
  note?: string
): Transaction {
  next += 1;
  return {
    id: `t${next}`,
    // This month's: the day of the month against today's year and month.
    date: `${TODAY.slice(0, 8)}${date}`,
    time,
    merchant,
    category,
    amount,
    account,
    note,
  };
}

export const TRANSACTIONS: Transaction[] = [
  t('19', '08:12', 'Larkspur Coffee', 'dining', -6.75),
  t('19', '08:40', 'Hopline', 'transport', -18.4),
  t('19', '18:05', 'Greenmarket Grocers', 'groceries', -86.32, 'everyday'),
  t('18', '09:00', 'Northwind Labs', 'income', 5240, 'everyday', 'Salary'),
  t('18', '11:30', 'Tonewave', 'subscriptions', -11.99),
  t('18', '12:48', 'Leaf & Grain', 'dining', -16.85),
  t('17', '07:55', 'Bayside Power', 'home', -94.2, 'everyday', 'Gas and electric, October'),
  t('17', '17:20', 'Corner Pantry', 'groceries', -54.1),
  t('17', '08:02', 'Transit pass', 'transport', -20),
  t('16', '14:16', 'Plainweave', 'shopping', -79.9),
  t('16', '10:31', 'Morning Crumb Bakery', 'dining', -38.5),
  t('15', '07:00', 'Ironhall Gym', 'health', -210),
  t('15', '16:44', 'Harvest Co-op', 'groceries', -63.48),
  t('14', '20:12', 'Saltroom', 'dining', -92.4, 'card', 'Dinner with Sam and Priya'),
  t('14', '23:05', 'Hopline', 'transport', -24.1),
  t('13', '06:00', 'Cloudbox storage', 'subscriptions', -2.99),
  t('13', '15:22', 'Quietgoods', 'shopping', -46),
  t('12', '18:30', 'Sunfield Market', 'groceries', -41.27),
  t('12', '09:00', 'Fiberway Internet', 'home', -75, 'everyday'),
  t('10', '06:00', 'Reelhouse', 'subscriptions', -22.99),
  t('10', '19:40', 'Copper Pot Café', 'dining', -74.3),
  t('10', '12:10', 'Greenmarket Grocers', 'groceries', -92.15, 'everyday'),
  t('08', '13:05', 'Thread & Seam', 'shopping', -128),
  t('08', '08:15', 'Transit pass', 'transport', -40),
  t('06', '08:20', 'Daybreak Coffee', 'dining', -5.5),
  t('06', '18:02', 'Corner Pantry', 'groceries', -48.62),
  t('06', '00:01', 'Rainy day interest', 'income', 82.14, 'savings'),
  t('04', '09:00', 'Northwind Labs', 'income', 5240, 'everyday', 'Salary'),
  t('04', '06:00', 'The Evening Review', 'subscriptions', -25),
  t('04', '22:40', 'Hopline', 'transport', -31.2),
  t('04', '19:15', 'Golden Lotus Kitchen', 'dining', -58.8),
  t('01', '09:00', 'Maple St rent', 'home', -2150, 'everyday', 'November rent'),
  t('01', '16:30', 'Summitline Outfitters', 'shopping', -89),
].sort((a, b) => (a.date + a.time < b.date + b.time ? 1 : -1));

/** Subscriptions that renew in the next week. */
export const RENEWALS = [
  { merchant: 'Inkwell Studio', amount: 59.99, when: shortDay(addDays(TODAY, 2)), icon: 'feather' },
  { merchant: 'Notebook Pro', amount: 10, when: shortDay(addDays(TODAY, 4)), icon: 'file-text' },
  {
    merchant: 'Stride Tracker',
    amount: 11.99,
    when: shortDay(addDays(TODAY, 6)),
    icon: 'activity',
  },
] as const;

/** When the brokerage's sign-in lapsed: the last balance it reported is from then. */
export const BROKERAGE_LAST_SEEN = dayMonth(addDays(TODAY, -2));
