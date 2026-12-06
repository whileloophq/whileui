import type { ViewProps } from 'react-native';
import { Feather } from '@expo/vector-icons';
import {
  Button,
  ButtonText,
  Card,
  CardContent,
  cn,
  focusRing,
  Pressable,
  Progress,
  Text,
  useIconColors,
  useStepper,
  useSteps,
  View,
} from '@thewhileloop/whileui';

const BOOKING_STEPS = [
  { id: 'shelves', label: 'Shelves', note: 'Choose how much kiln space your pieces need.' },
  { id: 'firing', label: 'Firing', note: 'Cone 6 stoneware · Friday 09:00 load.' },
  { id: 'confirm', label: 'Confirm', note: 'Pieces are ready to unload on Sunday morning.' },
];

/**
 * Two behaviour hooks under a studio's own look: a tactile shelf stepper with hold-to-repeat
 * and adjustable VoiceOver actions, and a three-step booking strip with progress and direct
 * step navigation.
 */
export function KilnBooking() {
  const icons = useIconColors();
  const shelves = useStepper({
    label: 'Kiln shelves',
    min: 1,
    max: 6,
    defaultValue: 2,
    formatValue: (n) => (n === 1 ? '1 shelf' : `${n} shelves`),
  });
  const flow = useSteps({
    steps: BOOKING_STEPS,
    label: 'Kiln booking steps',
  });
  const active = BOOKING_STEPS[flow.index] ?? BOOKING_STEPS[0];

  return (
    <Card>
      <CardContent className="gap-4">
        <View {...flow.getGroupProps()} className="flex-row gap-2">
          {BOOKING_STEPS.map((step, idx) => {
            const status = flow.statusOf(step.id);
            return (
              <Pressable
                key={step.id}
                {...flow.getStepProps(step.id)}
                className={cn(
                  'min-h-12 flex-1 flex-row items-center justify-center gap-1.5 rounded-lg border px-2 active:opacity-70',
                  status === 'current'
                    ? 'border-primary bg-primary'
                    : status === 'complete'
                      ? 'border-primary bg-muted'
                      : 'border-border bg-background'
                )}
              >
                {status === 'complete' ? (
                  <Feather aria-hidden name="check" size={14} color={icons.primary} />
                ) : (
                  <Text
                    variant="caption"
                    className={status === 'current' ? 'text-primary-foreground' : undefined}
                  >
                    {idx + 1}.
                  </Text>
                )}
                <Text
                  variant="label"
                  className={status === 'current' ? 'text-primary-foreground' : undefined}
                >
                  {step.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Progress value={Math.round(flow.progress * 100)} />

        <View className="flex-row items-center justify-between gap-3">
          <View className="flex-1 gap-0.5">
            <Text variant="label">Kiln shelves</Text>
            <Text variant="caption">{active.note}</Text>
          </View>

          <View
            {...(shelves.getGroupProps() as ViewProps)}
            className={cn(
              'flex-row items-center gap-1 rounded-full border border-border bg-background p-1',
              focusRing
            )}
          >
            <Pressable
              {...shelves.getDecrementProps()}
              className="h-11 w-11 items-center justify-center rounded-full bg-muted active:opacity-70"
            >
              <Feather aria-hidden name="minus" size={16} color={icons.foreground} />
            </Pressable>
            <Text variant="label" className="min-w-8 text-center">
              {shelves.value}
            </Text>
            <Pressable
              {...shelves.getIncrementProps()}
              className="h-11 w-11 items-center justify-center rounded-full bg-muted active:opacity-70"
            >
              <Feather aria-hidden name="plus" size={16} color={icons.foreground} />
            </Pressable>
          </View>
        </View>

        <View className="flex-row items-center justify-between gap-2">
          <Button variant="outline" size="sm" disabled={flow.isFirst} onPress={flow.back}>
            <ButtonText>Previous step</ButtonText>
          </Button>
          <Text variant="caption">
            Step {flow.index + 1} of {flow.count} · {shelves.value}{' '}
            {shelves.value === 1 ? 'shelf' : 'shelves'}
          </Text>
          <Button size="sm" disabled={flow.isLast} onPress={flow.next}>
            <ButtonText>Next step</ButtonText>
          </Button>
        </View>
      </CardContent>
    </Card>
  );
}
