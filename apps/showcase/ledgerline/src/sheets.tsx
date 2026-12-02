import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import {
  AmountInput,
  amountToMinor,
  Button,
  ButtonText,
  DataRow,
  DataRowCenter,
  DataRowLabel,
  DataRowRight,
  DataRowValue,
  FormControl,
  FormField,
  FormHint,
  FormLabel,
  FormMessage,
  Input,
  Label,
  NumericInput,
  SegmentedControl,
  SegmentedControlItem,
  SegmentedControlItemText,
  SelectField,
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  Text,
  ToggleGroup,
  ToggleGroupItem,
  ToggleGroupItemText,
  cn,
  useToast,
} from '@thewhileloop/whileui';
import {
  ACCOUNTS,
  CATEGORIES,
  NOW,
  SPENDING_CATEGORIES,
  TODAY,
  YESTERDAY,
  type AccountKey,
  type CategoryKey,
} from './data';
import { dayHeading, formatMoney, formatSigned, formatWhole, monthName } from './format';
import { useStore } from './store';
import { CategoryTile, tabular } from './ui';

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View className="gap-2">
      <Label className="text-muted-foreground">{label}</Label>
      {children}
    </View>
  );
}

/** A new expense: amount first and large, then where, what and from which account. */
export function AddExpenseSheet() {
  const { addOpen, setAddOpen, addTransaction, spending } = useStore();
  const { toast } = useToast();
  const [typed, setTyped] = useState('');
  // Dollars from exact cents: the field holds text, so no float creeps into the total.
  const cents = amountToMinor(typed, 2);
  const amount = cents === null ? null : cents / 100;
  const [merchant, setMerchant] = useState('');
  const [category, setCategory] = useState<CategoryKey | ''>('');
  const [account, setAccount] = useState<AccountKey>('card');
  const [day, setDay] = useState(TODAY);

  const ready = amount !== null && amount > 0 && category !== '';

  function reset() {
    setTyped('');
    setMerchant('');
    setCategory('');
    setAccount('card');
    setDay(TODAY);
  }

  function save() {
    if (!ready || amount === null) return;
    addTransaction({
      merchant: merchant.trim() || CATEGORIES[category].label,
      category,
      amount: -amount,
      date: day,
      // The demo's clock, not the device's: see TODAY.
      time: day === TODAY ? NOW : '12:00',
      account,
    });
    const budget = spending.find((item) => item.key === category)!;
    const left = budget.budget - budget.spent - amount;
    toast({
      title: `${formatMoney(amount)} added to ${CATEGORIES[category].label}`,
      description:
        left >= 0
          ? `${formatMoney(left)} left this month`
          : `${formatMoney(-left)} over this month`,
      variant: left >= 0 ? 'success' : 'default',
    });
    setAddOpen(false);
    reset();
  }

  return (
    <Sheet open={addOpen} onOpenChange={setAddOpen}>
      <SheetHeader title="New expense" />
      <SheetContent keyboardShouldPersistTaps="handled">
        <View className="gap-6 pb-2">
          <View className="items-center py-2">
            <AmountInput
              currency="USD"
              label="Amount"
              value={typed}
              onValueChange={setTyped}
              prefix={
                <Text size="2xl" className="font-light text-muted-foreground">
                  $
                </Text>
              }
              className="w-60 self-center"
              inputClassName="tracking-tight"
            />
          </View>

          <Field label="Where">
            <Input value={merchant} onChangeText={setMerchant} placeholder="Merchant" />
          </Field>

          <Field label="Category">
            <ToggleGroup
              type="single"
              variant="outline"
              size="sm"
              value={category}
              onValueChange={(value) => setCategory(value as CategoryKey | '')}
              accessibilityLabel="Category"
              className="flex-wrap"
            >
              {SPENDING_CATEGORIES.map((key) => (
                <ToggleGroupItem key={key} value={key} accessibilityLabel={CATEGORIES[key].label}>
                  {({ color }) => (
                    <View className="flex-row items-center gap-1.5">
                      <Feather name={CATEGORIES[key].icon} size={14} color={color} />
                      <ToggleGroupItemText>{CATEGORIES[key].label}</ToggleGroupItemText>
                    </View>
                  )}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </Field>

          <Field label="Paid from">
            <SegmentedControl
              value={account}
              onValueChange={(value) => setAccount(value as AccountKey)}
              wrap={false}
              accessibilityLabel="Paid from"
            >
              <SegmentedControlItem value="card">
                <SegmentedControlItemText>Card ··0937</SegmentedControlItemText>
              </SegmentedControlItem>
              <SegmentedControlItem value="everyday">
                <SegmentedControlItemText>Everyday ··4821</SegmentedControlItemText>
              </SegmentedControlItem>
            </SegmentedControl>
          </Field>

          <Field label="When">
            <SegmentedControl
              value={day}
              onValueChange={setDay}
              wrap={false}
              accessibilityLabel="When"
            >
              <SegmentedControlItem value={TODAY}>
                <SegmentedControlItemText>Today</SegmentedControlItemText>
              </SegmentedControlItem>
              <SegmentedControlItem value={YESTERDAY}>
                <SegmentedControlItemText>Yesterday</SegmentedControlItemText>
              </SegmentedControlItem>
            </SegmentedControl>
          </Field>
        </View>
      </SheetContent>
      <SheetFooter>
        <Button variant="outline" onPress={() => setAddOpen(false)}>
          <ButtonText>Cancel</ButtonText>
        </Button>
        <Button disabled={!ready} onPress={save}>
          <ButtonText>Add expense</ButtonText>
        </Button>
      </SheetFooter>
    </Sheet>
  );
}

/** One transaction, with its category open to change. */
export function TransactionSheet() {
  const { transactions, openId, setOpenId, updateTransaction } = useStore();
  const item = transactions.find((entry) => entry.id === openId);
  const category = item ? CATEGORIES[item.category] : null;
  const account = item ? ACCOUNTS.find((entry) => entry.key === item.account) : null;

  return (
    <Sheet
      open={item !== undefined}
      onOpenChange={(open) => !open && setOpenId(null)}
      maxHeight={620}
    >
      {item && category && account ? (
        <>
          <SheetHeader title={item.merchant} description={item.note} />
          <SheetContent>
            <View className="items-center gap-3 py-4">
              <CategoryTile icon={category.icon} color={category.color} size={56} />
              <Text
                variant="display"
                className={cn('font-light tracking-tight', item.amount > 0 && 'text-mint')}
                style={tabular}
              >
                {formatSigned(item.amount)}
              </Text>
            </View>
            <View className="mt-2 rounded-lg border border-hairline">
              {(
                [
                  ['Date', `${dayHeading(item.date, TODAY)}, ${item.time}`],
                  ['Account', `${account.name} · ${account.detail}`],
                ] as const
              ).map(([label, value]) => (
                <DataRow key={label} className="border-b border-hairline px-4">
                  <DataRowCenter>
                    <DataRowLabel className="text-muted-foreground">{label}</DataRowLabel>
                  </DataRowCenter>
                  <DataRowRight>
                    <DataRowValue>{value}</DataRowValue>
                  </DataRowRight>
                </DataRow>
              ))}
              <View className="px-4 py-3">
                {item.category === 'income' ? (
                  <DataRow>
                    <DataRowCenter>
                      <DataRowLabel className="text-muted-foreground">Category</DataRowLabel>
                    </DataRowCenter>
                    <DataRowRight>
                      <DataRowValue>Income</DataRowValue>
                    </DataRowRight>
                  </DataRow>
                ) : (
                  <SelectField
                    label="Category"
                    value={item.category}
                    options={SPENDING_CATEGORIES.map((key) => ({
                      value: key,
                      label: CATEGORIES[key].label,
                    }))}
                    onValueChange={(value) =>
                      updateTransaction(item.id, { category: value as CategoryKey })
                    }
                  />
                )}
              </View>
            </View>
          </SheetContent>
          <SheetFooter>
            <Button onPress={() => setOpenId(null)}>
              <ButtonText>Done</ButtonText>
            </Button>
          </SheetFooter>
        </>
      ) : null}
    </Sheet>
  );
}

/** The most a monthly limit can be, so a slipped digit cannot set a six-figure budget. */
const BUDGET_CEILING = 20_000;

function budgetError(amount: number | null): string | null {
  if (amount === null || amount <= 0) return 'Enter a monthly limit above $0.';
  if (amount > BUDGET_CEILING) return `Keep the limit under ${formatWhole(BUDGET_CEILING)}.`;
  return null;
}

/** One category's monthly limit, opened from its row on Budgets or its own page. */
export function BudgetSheet() {
  const { editing, setEditing } = useStore();
  // Keep the last category while the sheet animates closed, so its content does not vanish,
  // and count openings, so each one starts from that category's current limit.
  const [shown, setShown] = useState({ key: editing, open: false, opening: 0 });
  const open = editing !== null;
  if (open !== shown.open || (open && editing !== shown.key)) {
    setShown({
      key: editing ?? shown.key,
      open,
      opening: open ? shown.opening + 1 : shown.opening,
    });
  }

  return (
    <Sheet open={open} onOpenChange={(next) => !next && setEditing(null)} maxHeight="half">
      {shown.key ? <BudgetForm key={`${shown.key}-${shown.opening}`} category={shown.key} /> : null}
    </Sheet>
  );
}

function BudgetForm({ category }: { category: CategoryKey }) {
  const { spending, setBudget, setEditing } = useStore();
  const { toast } = useToast();
  const item = spending.find((entry) => entry.key === category)!;
  const label = CATEGORIES[category].label;
  const [amount, setAmount] = useState<number | null>(item.budget);
  // The message waits for a save attempt: an empty field mid-edit is not yet a mistake.
  const [tried, setTried] = useState(false);
  const error = budgetError(amount);
  const showError = tried && error !== null;

  function save() {
    setTried(true);
    if (error !== null || amount === null) return;
    const limit = Math.round(amount);
    setBudget(category, limit);
    const left = limit - item.spent;
    toast({
      title: `${label} budget is now ${formatWhole(limit)}`,
      description:
        left >= 0
          ? `${formatMoney(left)} left this month`
          : `${formatMoney(-left)} over this month`,
      variant: left >= 0 ? 'success' : 'default',
    });
    setEditing(null);
  }

  const month = monthName(TODAY);
  return (
    <>
      <SheetHeader
        title={`${label} budget`}
        description={`${formatMoney(item.spent)} spent so far in ${month}`}
      />
      <SheetContent>
        <View className="gap-6 pb-2">
          <FormField required invalid={showError}>
            <FormLabel>Monthly limit</FormLabel>
            <FormControl>
              <NumericInput
                value={amount}
                onValueChange={setAmount}
                min={0}
                step={10}
                showSteppers
                selectTextOnFocus
                returnKeyType="done"
                onSubmitEditing={save}
                prefix={
                  <Text size="lg" className="text-muted-foreground">
                    $
                  </Text>
                }
                inputClassName="tracking-tight"
                style={tabular}
              />
            </FormControl>
            {showError ? (
              <FormMessage>{error}</FormMessage>
            ) : (
              <FormHint>
                Whole dollars, for {month} and every month after. Last month {label} came to{' '}
                {formatWhole(CATEGORIES[category].lastMonth ?? 0)} by today.
              </FormHint>
            )}
          </FormField>
        </View>
      </SheetContent>
      <SheetFooter>
        <Button variant="outline" onPress={() => setEditing(null)}>
          <ButtonText>Cancel</ButtonText>
        </Button>
        <Button onPress={save}>
          <ButtonText>Save budget</ButtonText>
        </Button>
      </SheetFooter>
    </>
  );
}
