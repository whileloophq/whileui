import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { EmptyState, useThemeColors } from '@thewhileloop/whileui';
import { Screen } from '../src/ui';

/** A link to a page Ledgerline does not have, from a deep link or a typed URL. */
export default function NotFound() {
  const colors = useThemeColors();
  return (
    <Screen tabs={false}>
      <EmptyState
        className="mt-24"
        icon={<Feather name="compass" size={28} color={colors.mutedForeground} />}
        title="Nothing here"
        description="This link points to a page Ledgerline does not have."
        action={{ label: 'Go to Home', onPress: () => router.replace('/') }}
      />
    </Screen>
  );
}
