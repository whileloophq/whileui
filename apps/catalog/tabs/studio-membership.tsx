import { Feather } from '@expo/vector-icons';
import {
  cn,
  Pressable,
  Text,
  useDisclosure,
  useIconColors,
  useSingleSelection,
  useToggle,
  View,
} from '@thewhileloop/whileui';

const PLANS = [
  {
    id: 'drop-in',
    label: 'Drop-in',
    price: '$28 a session',
    note: 'Book a wheel when you want one.',
  },
  { id: 'monthly', label: 'Monthly', price: '$140 a month', note: 'Eight sessions and a shelf.' },
  {
    id: 'founding',
    label: 'Founding',
    price: 'Full',
    note: 'Opens again in spring.',
    disabled: true,
  },
];

/**
 * Three behaviour hooks under a studio's own look: plan cards that are radios, a renewal
 * switch drawn by hand, and a disclosure for what the plan includes. Each hook supplies
 * the roles, state, keyboard and agent registration; the screen owns every pixel.
 */
export function StudioMembership() {
  const icons = useIconColors();
  const plan = useSingleSelection({
    items: PLANS,
    label: 'Membership plan',
    defaultValue: 'monthly',
  });
  const renew = useToggle({ role: 'switch', label: 'Renew each month', defaultChecked: true });
  const included = useDisclosure({ label: 'What the plan includes' });

  return (
    <View className="gap-4">
      <View {...plan.getGroupProps()} className="gap-2">
        {PLANS.map(({ id, label, price, note }) => {
          const item = plan.getItemProps(id);
          const chosen = item['aria-checked'];
          return (
            <Pressable
              key={id}
              {...item}
              className={cn(
                'min-h-12 flex-row items-center gap-3 rounded-lg border p-3 active:opacity-70',
                chosen ? 'border-primary bg-muted' : 'border-border bg-background'
              )}
            >
              <View
                aria-hidden
                className={cn(
                  'h-5 w-5 items-center justify-center rounded-full border-2',
                  chosen ? 'border-primary' : 'border-border'
                )}
              >
                {chosen ? <View className="h-2.5 w-2.5 rounded-full bg-primary" /> : null}
              </View>
              <View className="flex-1 gap-0.5">
                <View className="flex-row items-baseline justify-between gap-2">
                  <Text variant="label">{label}</Text>
                  <Text variant="caption">{price}</Text>
                </View>
                <Text variant="caption">{note}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      <Pressable
        {...renew.getToggleProps()}
        className="min-h-12 flex-row items-center justify-between gap-3 active:opacity-70"
      >
        <Text>Renew each month</Text>
        <View
          aria-hidden
          className={cn(
            'h-7 w-12 justify-center rounded-full px-1',
            renew.checked ? 'items-end bg-primary' : 'items-start bg-muted'
          )}
        >
          <View className="h-5 w-5 rounded-full bg-background" />
        </View>
      </Pressable>

      <Pressable
        {...included.getTriggerProps()}
        className="min-h-12 flex-row items-center justify-between active:opacity-70"
      >
        <Text variant="label">What the plan includes</Text>
        <Feather
          aria-hidden
          name={included.open ? 'chevron-up' : 'chevron-down'}
          size={18}
          color={icons.muted}
        />
      </Pressable>
      {included.open ? (
        <Text variant="caption">
          A shelf for work in progress, glaze and firing at cone 6, and one guest pass a month.
        </Text>
      ) : null}
    </View>
  );
}
