import React, { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import {
  Button,
  ButtonText,
  cn,
  focusRing,
  Pressable,
  Separator,
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SmartImage,
  Switch,
  Text,
  useIconColors,
  useMotionPolicy,
  useThemeColors,
  useToast,
} from '@thewhileloop/whileui';
import { DatePickerInline, formatDisplayDate } from '@thewhileloop/whileui/datepicker';
import {
  FIRING_PEAK,
  FIRING_STAGES,
  MEMBER,
  PIECES,
  FEATURED_SESSION,
  SESSIONS,
  STUDIO_BOARD,
  images,
  type Tone,
} from '../data';
import { FiringCurve } from '../firing-curve';
import { FiringSchedule } from '../firing-schedule';
import { mono, serifItalic, poster } from '../fonts';
import { useFiring, useFiringAlerts } from '../studio-state';
import { GUTTER, Reveal, Scrim, SectionHeader, TabScreen } from '../ui';
import { formatTemp, type LiveFiring } from '../use-live-firing';
import { WitnessCones } from '../witness-cones';

const HERO_HEIGHT = 430;

const AVATAR_TONE: Record<Tone, { bg: string; text: string }> = {
  primary: { bg: 'bg-primary', text: 'text-primary-foreground' },
  accent: { bg: 'bg-accent', text: 'text-accent-foreground' },
  muted: { bg: 'bg-secondary', text: 'text-secondary-foreground' },
};

function greetingFor(hour: number) {
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

function LiveDot() {
  const motion = useMotionPolicy();
  const opacity = useSharedValue(1);

  useEffect(() => {
    if (!motion.animationsEnabled) return;
    opacity.value = withRepeat(
      withSequence(withTiming(0.2, { duration: 700 }), withTiming(1, { duration: 700 })),
      -1
    );
  }, [motion.animationsEnabled, opacity]);

  const pulse = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return <Animated.View style={pulse} className="h-2 w-2 rounded-full bg-primary" />;
}

function Hero({ firing }: { firing: LiveFiring }) {
  const insets = useSafeAreaInsets();
  const stage = FIRING_STAGES[firing.stageIndex];
  const firstName = MEMBER.name.split(' ')[0];
  const hour = new Date().getHours();

  return (
    <View style={{ height: HERO_HEIGHT + insets.top }}>
      <SmartImage
        source={images.kiln}
        alt=""
        radius="none"
        className="absolute inset-0 h-full w-full"
      />
      <Scrim edge="top" height={insets.top + 120} tone="shade" />
      <Scrim edge="bottom" height={260} tone="page" />

      <View
        className="flex-1 justify-between"
        style={{ paddingTop: insets.top + 14, paddingHorizontal: GUTTER }}
      >
        <View>
          <Text size="2xl" className="text-white" style={serifItalic}>
            Clayhouse
          </Text>
          <Text size="sm" className="mt-1 text-white/80">
            {greetingFor(hour)}, {firstName}. Your pieces are in.
          </Text>
        </View>

        <View className="pb-2">
          <View className="flex-row items-center gap-2">
            <LiveDot />
            <Text
              variant="eyebrow"
              size="xs"
              className="uppercase tracking-widest text-foreground"
              style={mono}
            >
              Kiln 2 · glaze firing
            </Text>
          </View>
          <View
            accessible
            accessibilityLabel={`Kiln 2 is at ${formatTemp(firing.temp)}, ${stage.label}`}
            className="mt-1 flex-row items-start"
          >
            <Text className="font-bold text-foreground" style={poster.reading}>
              {firing.temp.toLocaleString('en-US')}
            </Text>
            <Text size="2xl" className="mt-3 font-bold text-muted-foreground">
              °C
            </Text>
          </View>
          <Text size="base" className="mt-1 text-foreground">
            {stage.label}
            <Text className="text-muted-foreground">
              {firing.atPeak ? ' · cone 10 is down' : ` · ${firing.minutesToPeak} min to cone 10`}
            </Text>
          </Text>
        </View>
      </View>
    </View>
  );
}

function FiringPanel({
  firing,
  alertAtPeak,
  onAlertAtPeakChange,
  onOpenSchedule,
}: {
  firing: LiveFiring;
  alertAtPeak: boolean;
  onAlertAtPeakChange: (next: boolean) => void;
  onOpenSchedule: () => void;
}) {
  return (
    <View style={{ paddingHorizontal: GUTTER }}>
      <Pressable
        accessibilityRole="button"
        accessibilityHint="Opens tonight's firing schedule"
        onPress={onOpenSchedule}
        className={cn('rounded-lg active:opacity-80', focusRing)}
      >
        <FiringCurve temp={firing.temp} />
      </Pressable>

      <Separator className="mt-6" />
      <View className="flex-row items-center justify-between py-4">
        <View className="gap-2">
          <Text variant="eyebrow" size="xs" className="uppercase tracking-widest" style={mono}>
            Witness cones
          </Text>
          <WitnessCones temp={firing.temp} />
        </View>
        <View className="items-end gap-2">
          <Text variant="eyebrow" size="xs" className="uppercase tracking-widest" style={mono}>
            Alert at {formatTemp(FIRING_PEAK)}
          </Text>
          <Switch
            checked={alertAtPeak}
            onCheckedChange={onAlertAtPeakChange}
            accessibilityLabel="Alert me when cone 10 drops"
          />
        </View>
      </View>
      <Separator />
    </View>
  );
}

function PiecesInKiln() {
  return (
    // The strip holds no controls, so it is the Tab stop itself: a keyboard can reach it
    // and scroll it with the arrow keys.
    <ScrollView
      horizontal
      tabIndex={0}
      role="region"
      aria-label="Your pieces in this firing"
      showsHorizontalScrollIndicator={false}
      className={cn('rounded-sm', focusRing)}
      contentContainerStyle={{ paddingHorizontal: GUTTER, gap: 12 }}
    >
      {PIECES.map((piece) => (
        <View key={piece.id} className="w-40">
          <SmartImage source={images[piece.image]} alt="" radius="xl" className="h-48 w-40" />
          <Text size="base" className="mt-3 font-semibold text-foreground">
            {piece.name}
          </Text>
          <Text size="sm" className="text-muted-foreground">
            {piece.glaze}
          </Text>
          <Text size="xs" className="mt-1 text-muted-foreground" style={mono}>
            {piece.spot.toUpperCase()}
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}

function StudioBoard() {
  return (
    <View style={{ paddingHorizontal: GUTTER }}>
      {STUDIO_BOARD.map((post, i) => (
        <View key={post.id}>
          {i > 0 ? <Separator /> : null}
          <View className="flex-row gap-3 py-4">
            <View
              className={cn(
                'h-10 w-10 items-center justify-center rounded-full',
                AVATAR_TONE[post.tone].bg
              )}
            >
              <Text size="sm" className={cn('font-semibold', AVATAR_TONE[post.tone].text)}>
                {post.initials}
              </Text>
            </View>
            <View className="flex-1">
              <View className="flex-row items-baseline justify-between">
                <Text size="base" className="font-semibold text-foreground">
                  {post.author}
                </Text>
                <Text size="xs" className="text-muted-foreground" style={mono}>
                  {post.time}
                </Text>
              </View>
              <Text size="base" className="mt-0.5 leading-snug text-foreground/85">
                {post.message}
              </Text>
              {post.image ? (
                <SmartImage
                  source={images[post.image]}
                  alt={post.imageAlt ?? ''}
                  radius="xl"
                  className="mt-3 h-44 w-full"
                />
              ) : null}
            </View>
          </View>
        </View>
      ))}
    </View>
  );
}

const SESSION_TINT = {
  primary: { tile: 'bg-primary-soft', icon: 'primary' },
  accent: { tile: 'bg-secondary-soft', icon: 'accent' },
} as const;

/** A bento of what's bookable: one photo-led tile and the quieter sessions beside it. */
function Sessions({ onBook }: { onBook: () => void }) {
  const colors = useIconColors();
  const themeColors = useThemeColors();
  return (
    <View className="h-80 flex-row gap-3" style={{ paddingHorizontal: GUTTER }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Book ${FEATURED_SESSION.title}, ${FEATURED_SESSION.when}`}
        onPress={onBook}
        className={cn('flex-[1.15] overflow-hidden rounded-xl active:opacity-90', focusRing)}
      >
        <SmartImage
          source={images[FEATURED_SESSION.image]}
          alt=""
          radius="none"
          className="absolute inset-0 h-full w-full"
        />
        <Scrim edge="bottom" height={160} tone="shade" />
        <View className="flex-1 justify-between p-4">
          <View className="h-9 w-9 items-center justify-center self-end rounded-full bg-background/90">
            <Feather name="arrow-up-right" size={18} color={colors.foreground} />
          </View>
          <View>
            <Text size="xl" className="font-bold text-white">
              {FEATURED_SESSION.title}
            </Text>
            <Text size="sm" className="text-white/80">
              {FEATURED_SESSION.when}
            </Text>
          </View>
        </View>
      </Pressable>
      <View className="flex-1 gap-3">
        {SESSIONS.map((session) => (
          <Pressable
            key={session.id}
            accessibilityRole="button"
            accessibilityLabel={`Book ${session.title}, ${session.when}`}
            onPress={onBook}
            className={cn(
              'flex-1 justify-between rounded-xl p-4 active:opacity-90',
              SESSION_TINT[session.tint].tile,
              focusRing
            )}
          >
            <View className="self-end">
              <Feather
                name={session.icon}
                size={18}
                color={themeColors[SESSION_TINT[session.tint].icon]}
              />
            </View>
            <View>
              <Text size="xl" className="font-bold text-foreground">
                {session.title}
              </Text>
              <Text size="sm" className="text-muted-foreground">
                {session.when}
              </Text>
            </View>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

/** Tonight's schedule, stage by stage, with the live reading in its description. */
function ScheduleSheet({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (next: boolean) => void;
}) {
  const firing = useFiring();
  return (
    <Sheet open={open} onOpenChange={onOpenChange} maxHeight="half">
      <SheetHeader
        title="Cone 10 reduction"
        description={`Kiln 2 is at ${formatTemp(firing.temp)}`}
      />
      <SheetContent>
        <FiringSchedule stageIndex={firing.stageIndex} />
      </SheetContent>
    </Sheet>
  );
}

function BookingSheet({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (next: boolean) => void;
}) {
  const { toast } = useToast();
  const [date, setDate] = useState<string | null>(null);
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetHeader
        title="Book studio time"
        description="Three-hour slots. Cancel up to a day ahead."
      />
      <SheetContent>
        <DatePickerInline value={date} onValueChange={setDate} />
      </SheetContent>
      <SheetFooter>
        <Button variant="outline" onPress={() => onOpenChange(false)}>
          <ButtonText>Not now</ButtonText>
        </Button>
        <Button
          disabled={!date}
          onPress={() => {
            onOpenChange(false);
            toast({
              title: 'Booked',
              description: `${formatDisplayDate(date)}, 9:00 – 12:00 on wheel 3`,
              variant: 'success',
            });
          }}
        >
          <ButtonText>Book</ButtonText>
        </Button>
      </SheetFooter>
    </Sheet>
  );
}

export function StudioScreen() {
  const firing = useFiring();
  const alerts = useFiringAlerts();
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [bookingOpen, setBookingOpen] = useState(false);
  const openSchedule = () => setScheduleOpen(true);
  const book = () => setBookingOpen(true);

  return (
    <TabScreen>
      <Hero firing={firing} />
      <Reveal order={0}>
        <FiringPanel
          firing={firing}
          alertAtPeak={alerts.enabled}
          onAlertAtPeakChange={alerts.setEnabled}
          onOpenSchedule={openSchedule}
        />
      </Reveal>

      <Reveal order={1}>
        <SectionHeader title="In this firing" action="Schedule" onAction={openSchedule} />
        <PiecesInKiln />
      </Reveal>

      <Reveal order={2}>
        <SectionHeader title="This week" action="Book" onAction={book} />
        <Sessions onBook={book} />
      </Reveal>

      <Reveal order={3}>
        <SectionHeader title="Studio board" />
        <StudioBoard />
      </Reveal>

      <ScheduleSheet open={scheduleOpen} onOpenChange={setScheduleOpen} />
      <BookingSheet open={bookingOpen} onOpenChange={setBookingOpen} />
    </TabScreen>
  );
}
