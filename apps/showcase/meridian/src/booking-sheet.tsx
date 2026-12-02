import { useState } from 'react';
import { View } from 'react-native';
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  ButtonText,
  SegmentedControl,
  SegmentedControlItem,
  SegmentedControlItemText,
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  Text,
  ToggleGroup,
  ToggleGroupItem,
  ToggleGroupItemText,
  useToast,
} from '@thewhileloop/whileui';
import { isAgentActing } from '@thewhileloop/whileui/agent';
import type { Stop } from './data';
import { useStore } from './store';

const TABLE_TIMES = ['19:00', '19:30', '20:00', '20:30', '21:00'];
const ENTRY_TIMES = ['11:00', '12:30', '14:00'];

const unique = (times: string[]) => [...new Set(times)].sort();

/**
 * A table or timed tickets for one place, from its page or from the assistant. Holding one
 * marks the place booked at the time chosen; a place not yet on the plan joins `dayKey`.
 * Mount it with `key={stop.id}` when one sheet serves several places.
 */
export function BookingSheet({
  stop,
  dayKey,
  dayLabel,
  open,
  onOpenChange,
}: {
  stop: Stop;
  /** The day a place not yet on the plan joins. */
  dayKey: string;
  /** "Sunday 13 December": said in the sheet, so the reader knows which evening. */
  dayLabel: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { hold } = useStore();
  const { toast } = useToast();
  const food = stop.kind === 'food';
  const [party, setParty] = useState('2');
  const [time, setTime] = useState(food ? stop.time : '');
  // Set once an agent changes a choice here, so the sheet says who filled it in.
  const [filledByAgent, setFilledByAgent] = useState(false);
  const noteAgent = () => {
    if (isAgentActing()) setFilledByAgent(true);
  };
  // The planned entry sells out while you look at it, as it does in December.
  const [soldOut, setSoldOut] = useState<string | null>(null);
  const slots = unique([stop.time, ...(food ? TABLE_TIMES : ENTRY_TIMES)]);
  const instead =
    slots.find((slot) => soldOut !== null && slot > soldOut) ??
    slots.find((slot) => slot !== soldOut);

  return (
    <Sheet open={open} onOpenChange={onOpenChange} maxHeight={560}>
      <SheetHeader
        title={food ? `A table at ${stop.title}` : `Tickets for ${stop.title}`}
        description={
          food
            ? `${dayLabel}. Held for 15 minutes. Cancel free until noon.`
            : `${dayLabel}. Timed entry. Free to change until the day before.`
        }
      />
      <SheetContent>
        <View className="gap-6 pb-2">
          {filledByAgent ? (
            <Alert variant="info">
              <AlertTitle>Meridian filled this in</AlertTitle>
              <AlertDescription>
                Check the guests and the time, then hold it yourself.
              </AlertDescription>
            </Alert>
          ) : null}
          {soldOut ? (
            <Alert variant="destructive" announce>
              <AlertTitle>The {soldOut} entry just sold out</AlertTitle>
              <AlertDescription>
                {instead ? `${instead} still has tickets.` : 'Try another day.'}
              </AlertDescription>
            </Alert>
          ) : null}
          <View className="gap-2">
            <Text size="sm" variant="caption">
              {food ? 'Guests' : 'Tickets'}
            </Text>
            <SegmentedControl
              value={party}
              onValueChange={(next) => {
                noteAgent();
                setParty(next);
              }}
              wrap={false}
              accessibilityLabel={food ? 'Guests' : 'Tickets'}
            >
              {['1', '2', '3', '4'].map((count) => (
                <SegmentedControlItem key={count} value={count}>
                  <SegmentedControlItemText>{count}</SegmentedControlItemText>
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
          </View>
          <View className="gap-2">
            <Text size="sm" variant="caption">
              {food ? 'Time' : 'Entry'}
            </Text>
            <ToggleGroup
              type="single"
              variant="outline"
              size="sm"
              value={time}
              onValueChange={(value) => {
                noteAgent();
                setTime(value as string);
              }}
              accessibilityLabel={food ? 'Time' : 'Entry'}
              className="flex-wrap"
            >
              {slots.map((slot) => (
                <ToggleGroupItem key={slot} value={slot} disabled={slot === soldOut}>
                  <ToggleGroupItemText>{slot}</ToggleGroupItemText>
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </View>
        </View>
      </SheetContent>
      <SheetFooter>
        <Button variant="outline" onPress={() => onOpenChange(false)}>
          <ButtonText>Not now</ButtonText>
        </Button>
        <Button
          disabled={!time}
          // Holding or paying is the person's to do: an agent fills the sheet and stops here.
          agentConfirm={food ? `Hold a table at ${stop.title}` : `Book tickets for ${stop.title}`}
          onPress={() => {
            if (!food && time === stop.time && soldOut === null) {
              setSoldOut(time);
              setTime('');
              return;
            }
            hold(stop, time, dayKey);
            onOpenChange(false);
            toast({
              title: food ? `Table for ${party} at ${time}` : `${party} tickets for ${time}`,
              description: `${stop.title} is on your plan and booked.`,
              variant: 'success',
            });
          }}
        >
          <ButtonText>{food ? 'Hold the table' : 'Book tickets'}</ButtonText>
        </Button>
      </SheetFooter>
    </Sheet>
  );
}
