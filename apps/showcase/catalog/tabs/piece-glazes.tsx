import { useState } from 'react';
import { Text, TokenInput, View } from '@thewhileloop/whileui';

const GLAZES = ['Celadon', 'Tenmoku', 'Shino', 'Raku crackle', 'Oribe', 'Ash', 'Satin white'];

/** Logging a fired piece: the glazes on it, typed, suggested, or removed, at most four. */
export function PieceGlazes() {
  const [glazes, setGlazes] = useState<string[]>(['Celadon', 'Shino']);
  return (
    <View className="gap-2">
      <Text variant="label">Glazes on this bowl</Text>
      <TokenInput
        label="Glazes on this bowl"
        placeholder="Add a glaze"
        value={glazes}
        onValueChange={setGlazes}
        suggestions={GLAZES}
        maxTokens={4}
      />
      <Text variant="caption">
        {glazes.length === 4
          ? 'Four layers is the kiln’s limit for one piece.'
          : 'Return or a comma adds one; your own recipes count too.'}
      </Text>
    </View>
  );
}
