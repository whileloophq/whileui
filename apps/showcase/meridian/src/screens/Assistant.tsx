import { useState } from 'react';
import { View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Button,
  ChatConversation,
  ChatMessageBubble,
  ChatSuggestions,
  cn,
  Container,
  DockedInput,
  focusRing,
  KeyboardAwareScreen,
  Pressable,
  SmartInput,
  Text,
  useThemeColors,
} from '@thewhileloop/whileui';
import { AgentRun } from '../agent-run';
import { BookingSheet } from '../booking-sheet';
import { DAYS, O_PATIO, type Stop } from '../data';
import { voice } from '../fonts';
import { SUGGESTIONS, ticketed, type Turn } from '../intents';
import { ProposalCard } from '../proposal-card';
import { useStore } from '../store';
import { KindTile, Print, RoundButton, useBack } from '../ui';

/** One place the assistant puts forward, and the note under its name. */
interface Choice {
  stop: Stop;
  /** The day it is on, or would join. */
  dayKey: string;
  note: string;
}

/**
 * Places to act on: a dinner to hold, a sight to book. Each opens its booking sheet; once
 * booked it opens the place's page instead.
 */
function PlaceChoices({ choices }: { choices: Choice[] }) {
  const colors = useThemeColors();
  const router = useRouter();
  const [open, setOpen] = useState<Choice | null>(null);
  const [visible, setVisible] = useState(false);
  return (
    <View className="mt-3 gap-2">
      {choices.map((choice) => {
        const { stop } = choice;
        const food = stop.kind === 'food';
        return (
          <Pressable
            key={stop.id}
            accessibilityRole="button"
            accessibilityHint={
              stop.booked ? 'Opens the place' : food ? 'Holds a table' : 'Books tickets'
            }
            onPress={() => {
              if (stop.booked) {
                router.push(`/place/${stop.id}`);
                return;
              }
              setOpen(choice);
              setVisible(true);
            }}
            className={cn(
              'flex-row items-center gap-3 rounded-xl border border-rule bg-sheet p-2 pr-4 active:opacity-80',
              focusRing
            )}
          >
            {stop.image ? (
              <Print image={stop.image} alt="" radius="lg" className="h-16 w-16" />
            ) : (
              <KindTile kind={stop.kind} />
            )}
            <View className="flex-1">
              <Text size="base" className="font-semibold">
                {stop.title}
              </Text>
              <Text size="sm" variant="caption">
                {choice.note}
              </Text>
            </View>
            {stop.booked ? (
              <View className="h-7 w-7 items-center justify-center rounded-full bg-sea">
                <Feather name="check" size={14} color={colors.accentForeground} />
              </View>
            ) : (
              <Text size="sm" className="font-semibold text-clay">
                {food ? 'Hold' : 'Book'}
              </Text>
            )}
          </Pressable>
        );
      })}
      {open ? (
        <BookingSheet
          key={open.stop.id}
          stop={open.stop}
          dayKey={open.dayKey}
          dayLabel={DAYS.find((day) => day.key === open.dayKey)?.date ?? ''}
          open={visible}
          onOpenChange={setVisible}
        />
      ) : null}
    </View>
  );
}

/** How far each dinner is from the hotel. */
const WALK: Record<string, string> = { lume: '9 min walk', patio: '6 min walk' };

/** Taberna Lume, already on the plan, and O Pátio, which would join Sunday. */
function DinnerCard() {
  const { stop } = useStore();
  const choices = [stop('lume'), stop('patio') ?? { stop: O_PATIO, day: DAYS[1]! }].flatMap(
    (found) => {
      if (!found) return [];
      const { stop: place, day } = found;
      const onPlan = place !== O_PATIO;
      const note = place.booked
        ? `Table held · ${day.short}, ${place.time}`
        : onPlan
          ? `On your ${day.short} at ${place.time} · ${WALK[place.id]}`
          : `Seafood rice under tiled arches · ${WALK[place.id]}`;
      return [{ stop: place, dayKey: day.key, note }];
    }
  );
  return <PlaceChoices choices={choices} />;
}

/** Every sight on the plan that takes a timed ticket. */
function TicketsCard() {
  const { days } = useStore();
  const choices = ticketed(days).map((place) => {
    const day = days.find((item) => item.stops.includes(place))!;
    return {
      stop: place,
      dayKey: day.key,
      note: place.booked
        ? `Booked · ${day.short}, ${place.time}`
        : [`${day.short} at ${place.time}`, place.price].filter(Boolean).join(' · '),
    };
  });
  return <PlaceChoices choices={choices} />;
}

function AssistantTurn({ turn, onSee }: { turn: Turn; onSee: (dayKey: string) => void }) {
  if (turn.role === 'user') {
    return <ChatMessageBubble message={{ id: turn.id, role: 'user', content: turn.text }} />;
  }
  return (
    <View className="w-full">
      <Text size="lg" style={voice} className="text-ink">
        {turn.text}
      </Text>
      {turn.card === 'drier-day' || turn.card === 'tram-early' ? (
        <ProposalCard id={turn.card} onSee={onSee} />
      ) : null}
      {turn.card === 'dinner' ? <DinnerCard /> : null}
      {turn.card === 'tickets' ? <TicketsCard /> : null}
      {turn.card === 'hold-patio' ? (
        <AgentRun id={turn.id}>
          <DinnerCard />
        </AgentRun>
      ) : null}
    </View>
  );
}

/** The conversation. */
export function AssistantScreen() {
  const colors = useThemeColors();
  const router = useRouter();
  const back = useBack();
  const { turns, ask, writing, setDayKey } = useStore();
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState('');
  const [dock, setDock] = useState(0);

  function send(question: string) {
    if (!question.trim() || writing) return;
    ask(question);
    setDraft('');
  }

  const see = (dayKey: string) => {
    setDayKey(dayKey);
    router.dismissTo('/');
  };

  return (
    <KeyboardAwareScreen className="flex-1 bg-paper">
      <Container size="sm" fill>
        <View
          className="flex-row items-center gap-3 border-b border-rule px-5 pb-3"
          style={{ paddingTop: insets.top + 8 }}
        >
          <RoundButton icon="arrow-left" label="Back" onPress={back} />
          <View className="flex-1">
            <Text size="lg" style={voice} accessibilityRole="header" className="text-ink">
              Meridian
            </Text>
            <Text size="xs" variant="caption">
              Planning Lisbon & Sintra with you
            </Text>
          </View>
        </View>

        <ChatConversation
          className="flex-1"
          contentContainerClassName="px-5 pt-6"
          contentContainerStyle={{ paddingBottom: dock + 8 }}
        >
          <View className="gap-6">
            {turns.map((turn) => (
              <AssistantTurn key={turn.id} turn={turn} onSee={see} />
            ))}
            {writing ? (
              <View className="flex-row items-center gap-2">
                <Feather name="feather" size={13} color={colors.primary} />
                <Text size="base" style={voice} className="text-muted-foreground">
                  Meridian is writing…
                </Text>
              </View>
            ) : null}
          </View>
          <ChatSuggestions suggestions={SUGGESTIONS} onSelect={send} className="-mx-5 mt-4" />
        </ChatConversation>

        <DockedInput onHeightChange={setDock} safeArea className="bg-paper">
          <SmartInput
            variant="card"
            safeArea={false}
            value={draft}
            onChangeText={setDraft}
            placeholder="Ask about your trip"
            submitBehavior="blurAndSubmit"
            onSubmitEditing={() => send(draft)}
            rightSlot={
              <Button
                size="icon-sm"
                accessibilityLabel="Send"
                disabled={!draft.trim() || writing}
                onPress={() => send(draft)}
                className={cn('rounded-full', draft.trim() ? 'bg-clay' : 'bg-sand')}
              >
                <Feather
                  name="arrow-up"
                  size={18}
                  color={draft.trim() ? colors.primaryForeground : colors.foreground}
                />
              </Button>
            }
          />
        </DockedInput>
      </Container>
    </KeyboardAwareScreen>
  );
}
