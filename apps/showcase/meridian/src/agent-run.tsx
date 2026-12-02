import { useEffect, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Spinner, Text, useThemeColors } from '@thewhileloop/whileui';
import { agentAct, agentQuery, type AgentStep } from '@thewhileloop/whileui/agent';
import { useStore } from './store';

type Status = 'waiting' | 'doing' | 'done' | 'yours' | 'failed';

interface Step {
  title: string;
  status: Status;
  /** Why it failed, or what the person does next. */
  note?: string;
}

/**
 * What Meridian does on the screen, one step at a time, through the same controls a person
 * taps: the place, the guests, the time. The last step holds a table, which waits for the
 * person; `Hold the table` is marked `agentConfirm`, so the bridge refuses it to any agent.
 */
const PLAN: { title: string; steps: () => AgentStep[] }[] = [
  {
    title: 'Open O Pátio',
    // Found the way an outside agent finds it: by its words, then by its ref.
    steps: () => {
      const row = agentQuery('O Pátio')
        .filter((control) => control.kind === 'button')
        .at(-1);
      return [{ ref: row?.ref ?? 'missing', action: 'press' }];
    },
  },
  { title: 'Three guests', steps: () => [{ label: 'Guests', action: 'select', args: ['3'] }] },
  {
    title: 'The 20:30 sitting',
    steps: () => [{ label: 'Time', action: 'select', args: ['20:30'] }],
  },
  { title: 'Hold the table', steps: () => [{ label: 'Hold the table', action: 'press' }] },
];

/** Whether the step's control waits for a person, as the snapshot says. */
function needsPerson(step: AgentStep | undefined): boolean {
  const label = step?.label;
  if (!label) return false;
  return agentQuery(label).some((control) => control.label === label && control.confirm);
}

/** Long enough to see each change land, as a person would make it. */
const PACE_MS = 700;

/** Each run's progress, kept across remounts, so leaving the conversation never reruns it. */
const runs = new Map<string, Step[]>();

/**
 * A booking Meridian makes on the screen while you watch, stopping where you decide. The
 * choices it acts on are its children, so the row it presses is in view.
 */
export function AgentRun({ id, children }: { id: string; children: ReactNode }) {
  const colors = useThemeColors();
  const { stop } = useStore();
  const held = stop('patio')?.stop.booked ?? false;
  const [steps, setSteps] = useState<Step[]>(
    () => runs.get(id) ?? PLAN.map(({ title }) => ({ title, status: 'waiting' }))
  );

  useEffect(() => {
    if (runs.has(id)) return undefined;
    let current = PLAN.map(({ title }): Step => ({ title, status: 'waiting' }));
    runs.set(id, current);
    let stopped = false;
    const update = (index: number, change: Partial<Step>) => {
      current = current.map((step, at) => (at === index ? { ...step, ...change } : step));
      runs.set(id, current);
      if (!stopped) setSteps(current);
    };
    const pause = () => new Promise((resolve) => setTimeout(resolve, PACE_MS));

    void (async () => {
      for (const [index, planned] of PLAN.entries()) {
        await pause();
        if (stopped) return;
        update(index, { status: 'doing' });
        const steps = planned.steps();
        const result = await agentAct(steps);
        if (result.ok) {
          update(index, { status: 'done' });
        } else if (needsPerson(steps.at(-1))) {
          update(index, { status: 'yours', note: 'Your tap: check the details, then hold it.' });
          return;
        } else {
          update(index, {
            status: 'failed',
            note: 'I could not finish this one. O Pátio is above; you can hold it yourself.',
          });
          return;
        }
      }
    })();
    return () => {
      stopped = true;
    };
  }, [id]);

  // The last step is done once the table is held, by whoever tapped.
  const shown = steps.map((step, index) =>
    held && index === PLAN.length - 1 && step.status !== 'done'
      ? { ...step, status: 'done' as const, note: 'Held by you.' }
      : step
  );

  return (
    <View className="mt-3 gap-3">
      {children}
      <View className="gap-2.5 rounded-xl border border-rule bg-sheet p-4">
        <Text variant="eyebrow" size="xs" className="uppercase tracking-widest">
          On your screen
        </Text>
        {shown.map((step) => (
          <View key={step.title} className="flex-row items-start gap-3">
            <View className="h-5 w-5 items-center justify-center">
              {step.status === 'doing' ? (
                <Spinner size="sm" />
              ) : step.status === 'done' ? (
                <Feather name="check" size={15} color={colors.success} />
              ) : step.status === 'yours' ? (
                <Feather name="arrow-right" size={15} color={colors.primary} />
              ) : step.status === 'failed' ? (
                <Feather name="x" size={15} color={colors.destructive} />
              ) : (
                <View className="h-1.5 w-1.5 rounded-full bg-muted-foreground" />
              )}
            </View>
            <View className="flex-1">
              <Text
                size="base"
                className={step.status === 'waiting' ? 'text-muted-foreground' : 'text-ink'}
              >
                {step.title}
              </Text>
              {step.note ? (
                <Text size="sm" variant="caption">
                  {step.note}
                </Text>
              ) : null}
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}
