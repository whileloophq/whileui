import { useState } from 'react';
import { View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import {
  Button,
  ButtonText,
  DataRow,
  DataRowCenter,
  DataRowLabel,
  DataRowRight,
  DataRowValue,
  EmptyState,
  HeroScrollView,
  SelectField,
  Text,
  useThemeColors,
  useToast,
} from '@thewhileloop/whileui';
import { BookingSheet } from '../booking-sheet';
import { KINDS } from '../data';
import { voice } from '../fonts';
import { useStore } from '../store';
import { HeroPhoto, RoundButton, useBack } from '../ui';

export function PlaceScreen({ id }: { id: string }) {
  const colors = useThemeColors();
  const { stop: find, days, moveStop, setDayKey, setReading } = useStore();
  const back = useBack();
  const { toast } = useToast();
  const [booking, setBooking] = useState(false);
  const [compact, setCompact] = useState(false);
  const insets = useSafeAreaInsets();
  const found = find(id);
  if (!found) {
    // A link to a place that is no longer on the plan.
    return (
      <View className="flex-1 justify-center px-5" style={{ paddingTop: insets.top }}>
        <EmptyState
          icon={<Feather name="map-pin" size={22} color={colors.mutedForeground} />}
          title="Not on your plan"
          description="This place was taken off the trip, or the link is from another one."
          action={{ label: 'Back to the trip', onPress: back }}
        />
      </View>
    );
  }
  const { stop, day } = found;
  const kind = KINDS[stop.kind];

  return (
    <>
      <StatusBar style={compact ? 'dark' : 'light'} />
      <HeroScrollView
        hero={
          stop.image ? (
            <HeroPhoto image={stop.image} alt={stop.title} />
          ) : (
            // A stop with no photograph leads with its kind, on the sea blue.
            <View className="flex-1 items-center justify-center bg-sea">
              <Feather name={kind.icon} size={44} color={colors.accentForeground} />
            </View>
          )
        }
        heroHeight={0.58}
        title={stop.title}
        leading={<RoundButton icon="arrow-left" label="Back" onPress={back} />}
        overlay={
          <View className="px-5">
            <Text variant="eyebrow" size="xs" className="uppercase tracking-widest text-white/85">
              {day.date} · {kind.label}
            </Text>
            <Text size="2xl" accessibilityRole="header" className="mt-2 font-bold text-white">
              {stop.title}
            </Text>
            <Text size="base" className="mt-1 text-white/80">
              {stop.area}
            </Text>
          </View>
        }
        onCompactChange={setCompact}
        onScrollDirectionChange={(direction) => setReading(direction === 'down')}
        contentContainerStyle={{ paddingBottom: insets.bottom + 120 }}
      >
        <View className="pt-2" />
        <View className="mx-5 mt-6 border-l-2 border-clay pl-4">
          <View className="flex-row items-center gap-2">
            <Feather name="feather" size={13} color={colors.primary} />
            <Text variant="eyebrow" size="xs" className="uppercase tracking-widest">
              Why it’s on your plan
            </Text>
          </View>
          <Text size="lg" style={voice} className="mt-2 text-ink">
            {stop.why}
          </Text>
        </View>

        <View className="mx-5 mt-8 overflow-hidden rounded-xl border border-rule bg-sheet">
          {(
            [
              ['When', `${stop.time} · ${stop.length}`],
              ['Hours', stop.hours],
              ['Price', stop.price],
            ] as [string, string | undefined][]
          )
            .flatMap(([label, value]) => (value ? [[label, value] as const] : []))
            .map(([label, value]) => (
              <DataRow key={label} className="border-b border-rule px-4">
                <DataRowCenter>
                  <DataRowLabel className="text-muted-foreground">{label}</DataRowLabel>
                </DataRowCenter>
                <DataRowRight>
                  <DataRowValue>{value}</DataRowValue>
                </DataRowRight>
              </DataRow>
            ))}
          <View className="px-4 py-3">
            <SelectField
              label="Day"
              value={day.key}
              options={days.map((item) => ({
                value: item.key,
                label: `${item.short} · ${item.title}`,
              }))}
              onValueChange={(target) => {
                if (target === day.key) return;
                moveStop(stop.id, target);
                setDayKey(target);
                const to = days.find((item) => item.key === target)!;
                toast({ title: `Moved to ${to.short}`, description: stop.title });
              }}
            />
          </View>
        </View>

        {stop.booked ? (
          <View className="mx-5 mt-6 flex-row items-center gap-3 rounded-xl bg-sea px-5 py-4">
            <Feather name="check-circle" size={18} color={colors.accentForeground} />
            <Text size="base" className="flex-1 font-medium text-sheet">
              Booked. The confirmation is under Tickets and stays.
            </Text>
          </View>
        ) : stop.bookable ? (
          <View className="mx-5 mt-6">
            <Button size="lg" className="rounded-full" onPress={() => setBooking(true)}>
              <ButtonText>{stop.kind === 'food' ? 'Book a table' : 'Book tickets'}</ButtonText>
            </Button>
          </View>
        ) : null}

        <BookingSheet
          stop={stop}
          dayKey={day.key}
          dayLabel={day.date}
          open={booking}
          onOpenChange={setBooking}
        />
      </HeroScrollView>
    </>
  );
}
