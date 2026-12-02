import { useState } from 'react';
import { View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import {
  Avatar,
  AvatarFallback,
  cn,
  EmptyState,
  focusRing,
  HeroScrollView,
  Pressable,
  SegmentedControl,
  SegmentedControlItem,
  SegmentedControlItemText,
  Text,
  useThemeColors,
} from '@thewhileloop/whileui';
import { BOOKINGS, KINDS, TRIP, type IconName, type Stop } from '../data';
import { voice } from '../fonts';
import { FREE_DAY_QUESTION } from '../intents';
import { ProposalCard } from '../proposal-card';
import { useStore } from '../store';
import { Fact, KindTile, Print, HeroPhoto } from '../ui';

/** Stops booked before the trip began, listed under Tickets and stays already. */
const BOOKED_AHEAD = new Set(['casa', 'flight']);

/** The icon for how you get to the next stop. */
function legIcon(leg: string): IconName {
  if (leg.includes('walk')) return 'navigation-2';
  if (leg.includes('train') || leg.includes('bus')) return 'git-commit';
  return 'navigation';
}

function StopRow({ stop, last }: { stop: Stop; last: boolean }) {
  const colors = useThemeColors();
  const router = useRouter();
  const kind = KINDS[stop.kind];
  return (
    <View>
      <View className="flex-row px-5">
        <Text
          size="sm"
          className="w-12 pt-4 font-semibold"
          style={{ fontVariant: ['tabular-nums'] }}
        >
          {stop.time}
        </Text>
        <View aria-hidden className="w-5 items-center">
          <View className="mt-[22px] h-2.5 w-2.5 rounded-full border-2 border-clay bg-paper" />
          {!last || stop.next ? <View className="w-px flex-1 bg-rule" /> : null}
        </View>
        <Pressable
          accessibilityRole="button"
          // Named by the words it shows; the time sits beside it and is read just before.
          accessibilityHint="Opens the place"
          onPress={() => router.push(`/place/${stop.id}`)}
          className={cn(
            'ml-2 flex-1 flex-row items-center gap-3 rounded-xl border border-rule bg-sheet p-3 active:opacity-80',
            focusRing
          )}
        >
          {stop.image ? (
            <Print image={stop.image} alt="" radius="lg" className="h-16 w-16" />
          ) : (
            <KindTile kind={stop.kind} />
          )}
          <View className="flex-1 gap-0.5">
            <Text variant="eyebrow" size="xs" className="uppercase tracking-widest">
              {kind.label}
            </Text>
            <Text size="base" className="font-semibold" numberOfLines={1}>
              {stop.title}
            </Text>
            <Text size="sm" variant="caption" numberOfLines={1}>
              {stop.area} · {stop.length}
            </Text>
          </View>
          {stop.booked ? (
            <View
              role="img"
              aria-label="Booked"
              className="h-7 w-7 items-center justify-center rounded-full bg-sea"
            >
              <Feather name="check" size={14} color={colors.accentForeground} />
            </View>
          ) : (
            <View aria-hidden>
              <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
            </View>
          )}
        </Pressable>
      </View>
      {stop.next ? (
        <View className="flex-row px-5">
          <View className="w-12" />
          <View aria-hidden className="w-5 items-center">
            <View className="h-11 w-px bg-rule" />
          </View>
          <View className="ml-3 justify-center">
            <Fact icon={legIcon(stop.next)}>{stop.next}</Fact>
          </View>
        </View>
      ) : (
        <View className="h-3" />
      )}
    </View>
  );
}

export function TripScreen() {
  const colors = useThemeColors();
  const router = useRouter();
  const { days, dayKey, setDayKey, applied, setReading, ask } = useStore();
  const insets = useSafeAreaInsets();
  const [compact, setCompact] = useState(false);
  const day = days.find((item) => item.key === dayKey) ?? days[0]!;
  // What was booked on the trip joins the flights and the stay, so a booking can be found.
  const bookings = [
    ...BOOKINGS,
    ...days.flatMap((item) =>
      item.stops
        .filter((stop) => stop.booked && !BOOKED_AHEAD.has(stop.id))
        .map((stop) => ({
          id: stop.id,
          icon: KINDS[stop.kind].icon,
          title: stop.title,
          detail: `${item.short} Dec · ${stop.time}`,
          meta: stop.kind === 'food' ? 'Table held' : 'Tickets booked',
        }))
    ),
  ];

  return (
    <>
      <StatusBar style={compact ? 'dark' : 'light'} />
      <HeroScrollView
        hero={<HeroPhoto image={day.photo} alt={`${day.short}: ${day.title}`} />}
        heroHeight={0.62}
        title={TRIP.title}
        trailing={
          <Avatar size="sm">
            <AvatarFallback>MK</AvatarFallback>
          </Avatar>
        }
        overlay={
          <View>
            <Text size="lg" style={voice} className="text-white/85">
              Meridian · {TRIP.countdown.toLowerCase()}
            </Text>
            <Text
              variant="display"
              accessibilityRole="header"
              className="mt-1 font-bold tracking-tight text-white"
            >
              {TRIP.title}
            </Text>
            <Text size="base" className="mt-1 text-white/80">
              {TRIP.dates} · {TRIP.length}
            </Text>
          </View>
        }
        onCompactChange={setCompact}
        onScrollDirectionChange={(direction) => setReading(direction === 'down')}
        contentContainerStyle={{ paddingBottom: insets.bottom + 120 }}
      >
        <View className="pt-2" />
        {applied.includes('drier-day') ? null : (
          // The proposal itself, not a link to it: one way into the conversation, "Ask Meridian".
          <View className="mx-5 mt-8">
            <View className="flex-row items-center gap-2">
              <Feather name="feather" size={14} color={colors.primary} />
              <Text variant="eyebrow" size="xs" className="uppercase tracking-widest text-clay">
                From Meridian
              </Text>
            </View>
            <Text size="lg" style={voice} className="mt-3 text-ink">
              Showers in Sintra on Monday morning. Here is a drier order for the day.
            </Text>
            <ProposalCard id="drier-day" onSee={setDayKey} />
          </View>
        )}

        <View className="mt-10 px-5">
          <SegmentedControl
            value={dayKey}
            onValueChange={setDayKey}
            wrap={false}
            accessibilityLabel="Day"
          >
            {days.map((item) => (
              <SegmentedControlItem key={item.key} value={item.key}>
                <SegmentedControlItemText>{item.short}</SegmentedControlItemText>
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        </View>

        <View className="px-5 pb-3 pt-7">
          <Text variant="eyebrow" size="xs" className="uppercase tracking-widest">
            {day.date}
          </Text>
          <Text size="2xl" accessibilityRole="header" className="mt-2 font-bold">
            {day.title}
          </Text>
          <View className="mt-2 flex-row gap-4">
            <Fact icon={day.weather.icon}>{day.weather.text}</Fact>
            <Fact icon="flag">
              {day.stops.length} {day.stops.length === 1 ? 'stop' : 'stops'}
            </Fact>
          </View>
        </View>

        <View className="pt-2">
          {day.stops.length > 0 ? (
            day.stops.map((stop, i) => (
              <StopRow key={stop.id} stop={stop} last={i === day.stops.length - 1} />
            ))
          ) : (
            <EmptyState
              className="mx-5 rounded-xl border border-dashed border-rule py-10"
              icon={<Feather name="sun" size={22} color={colors.mutedForeground} />}
              title="A free day"
              description="Nothing is planned yet. Move a place here from another day, or ask Meridian for ideas."
              action={{
                label: 'Ask Meridian',
                onPress: () => {
                  ask(FREE_DAY_QUESTION);
                  router.push('/assistant');
                },
              }}
            />
          )}
        </View>

        <View className="mt-10 px-5">
          <Text size="xl" accessibilityRole="header" className="font-bold">
            Tickets and stays
          </Text>
          <View className="mt-4 overflow-hidden rounded-xl border border-rule bg-sheet">
            {bookings.map((booking, i) => (
              <View
                key={booking.id}
                accessible
                className={cn(
                  'flex-row items-center gap-4 px-4 py-4',
                  i < bookings.length - 1 && 'border-b border-rule'
                )}
              >
                <View className="h-10 w-10 items-center justify-center rounded-full bg-sand">
                  <Feather name={booking.icon} size={16} color={colors.mutedForeground} />
                </View>
                <View className="flex-1">
                  <Text size="base" className="font-semibold">
                    {booking.title}
                  </Text>
                  <Text size="sm" variant="caption">
                    {booking.detail}
                  </Text>
                </View>
                <Text size="xs" variant="caption">
                  {booking.meta}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </HeroScrollView>
    </>
  );
}
