import { View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Button, ButtonText, Text, useThemeColors, useToast } from '@thewhileloop/whileui';
import { PROPOSALS, type ProposalId } from './intents';
import { useStore } from './store';
import { Print } from './ui';

/**
 * A change to the plan, ready to take: the day's new order, a button that makes it and one
 * that shows the day. Taken once, it says so wherever it appears.
 */
export function ProposalCard({ id, onSee }: { id: ProposalId; onSee: (dayKey: string) => void }) {
  const colors = useThemeColors();
  const { apply, applied } = useStore();
  const { toast } = useToast();
  const proposal = PROPOSALS[id];
  const done = applied.includes(id);
  return (
    <View className="mt-3 overflow-hidden rounded-xl border border-rule bg-sheet">
      <Print image={proposal.image} alt={proposal.alt} radius="lg" className="m-2 h-32" />
      <View className="px-4 pb-4 pt-2">
        <Text variant="eyebrow" size="xs" className="uppercase tracking-widest">
          {proposal.eyebrow}
        </Text>
        <Text size="lg" className="mt-1 font-bold">
          {proposal.title}
        </Text>
        <View className="mt-3 gap-2">
          {proposal.preview.map((stop) => (
            <View key={stop.time} className="flex-row items-center gap-3">
              <Text
                size="sm"
                className="w-12 font-semibold"
                style={{ fontVariant: ['tabular-nums'] }}
              >
                {stop.time}
              </Text>
              <Text size="base" className="flex-1">
                {stop.title}
              </Text>
            </View>
          ))}
        </View>
        <View className="mt-4 flex-row flex-wrap items-center gap-2">
          {done ? (
            <View className="flex-row items-center gap-2 pr-2">
              <Feather name="check" size={15} color={colors.success} />
              <Text size="sm" className="font-medium text-success">
                On your plan
              </Text>
            </View>
          ) : (
            <Button
              size="sm"
              className="rounded-full"
              onPress={() => {
                apply(id);
                toast({ ...proposal.toast, variant: 'success' });
              }}
            >
              <ButtonText>{proposal.accept}</ButtonText>
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            className="rounded-full"
            onPress={() => onSee(proposal.dayKey)}
          >
            <ButtonText>{proposal.see}</ButtonText>
          </Button>
        </View>
      </View>
    </View>
  );
}
