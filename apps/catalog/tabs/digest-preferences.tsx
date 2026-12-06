import { useState } from 'react';
import { Feather } from '@expo/vector-icons';
import {
  Button,
  ButtonText,
  cn,
  Pressable,
  Sheet,
  SheetClose,
  SheetContent,
  SheetFooter,
  SheetHeader,
  Text,
  useIconColors,
  useMultiSelection,
  View,
} from '@thewhileloop/whileui';

const DAYS = [
  { id: 'tue', label: 'Tuesday' },
  { id: 'thu', label: 'Thursday' },
];
const TOPICS = [
  { id: 'events', label: 'Local events', description: 'Open studios and workshops nearby.' },
  {
    id: 'stories',
    label: 'Studio stories',
    description: 'A look inside the work of local makers.',
  },
  {
    id: 'offers',
    label: 'Member offers',
    description: 'Available with a studio membership.',
    disabled: true,
  },
];

export function DigestPreferences() {
  const days = useMultiSelection({
    items: DAYS,
    label: 'Delivery days',
    defaultValue: ['tue'],
  });
  const topics = useMultiSelection({
    items: TOPICS,
    label: 'Digest topics',
    defaultValue: ['events'],
  });
  const [open, setOpen] = useState(false);
  const icons = useIconColors();

  return (
    <View className="gap-3">
      <Text variant="label">Delivery days</Text>
      <View {...days.getGroupProps()} className="flex-row flex-wrap gap-2">
        {DAYS.map(({ id, label }) => {
          const item = days.getItemProps(id);
          return (
            <Pressable
              key={id}
              {...item}
              className={cn(
                'min-h-12 flex-row items-center gap-1.5 rounded-full border px-4 active:opacity-70',
                item['aria-checked'] ? 'border-primary bg-primary' : 'border-border bg-background'
              )}
            >
              {item['aria-checked'] ? (
                <Feather aria-hidden name="check" size={16} color={icons.primaryForeground} />
              ) : null}
              <Text className={item['aria-checked'] ? 'text-primary-foreground' : undefined}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Button variant="outline" className="self-start" onPress={() => setOpen(true)}>
        <ButtonText>Choose digest topics</ButtonText>
      </Button>
      <Text variant="caption">
        {topics.selected.length === 1
          ? '1 topic selected'
          : `${topics.selected.length} topics selected`}
      </Text>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetHeader title="Digest topics" description="Choose what you want to read about." />
        <SheetContent>
          <View {...topics.getGroupProps()} className="gap-3">
            {TOPICS.map(({ id, label, description }) => {
              const item = topics.getItemProps(id);
              return (
                <Pressable
                  key={id}
                  {...item}
                  // Named by its title, so VoiceOver reads the description once, as the hint,
                  // and not again inside the name.
                  aria-label={label}
                  accessibilityHint={description}
                  aria-describedby={`digest-${id}-about`}
                  className={cn(
                    'min-h-12 gap-1 rounded-lg border p-3 active:opacity-70',
                    item['aria-checked'] ? 'border-primary bg-muted' : 'border-border bg-background'
                  )}
                >
                  <View className="flex-row items-center gap-1.5">
                    {item['aria-checked'] ? (
                      <Feather aria-hidden name="check" size={16} color={icons.primary} />
                    ) : null}
                    <Text variant="label">{label}</Text>
                  </View>
                  <Text variant="caption" nativeID={`digest-${id}-about`}>
                    {description}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </SheetContent>
        <SheetFooter>
          <SheetClose asChild>
            <Button>
              <ButtonText>Done</ButtonText>
            </Button>
          </SheetClose>
        </SheetFooter>
      </Sheet>
    </View>
  );
}
