import { useState } from 'react';
import { ReorderableList, Text, View } from '@thewhileloop/whileui';

const PIECES = [
  { id: 'platters', label: 'Platters', note: 'Widest first, on the bottom shelf' },
  { id: 'bowls', label: 'Nesting bowls', note: 'Celadon, cone 6' },
  { id: 'mugs', label: 'Mugs', note: 'Twelve, glazed inside only' },
  { id: 'tiles', label: 'Test tiles', note: 'Top shelf, near the spy hole' },
];

/** The order a kiln is loaded in, bottom shelf first: drag a piece by its grip. */
export function KilnOrder() {
  const [pieces, setPieces] = useState(PIECES);
  return (
    <View className="overflow-hidden rounded-lg border border-border">
      <ReorderableList
        label="Kiln loading order"
        items={pieces}
        onReorder={(order) =>
          setPieces(order.map((id) => PIECES.find((piece) => piece.id === id)!))
        }
        renderItem={(piece) => (
          <View className="min-h-16 flex-row items-center gap-3 border-b border-border px-4 py-3">
            <Text variant="caption" className="w-6">
              {pieces.indexOf(piece) + 1}
            </Text>
            <View className="flex-1 gap-0.5">
              <Text variant="label">{piece.label}</Text>
              <Text variant="caption">{piece.note}</Text>
            </View>
          </View>
        )}
      />
    </View>
  );
}
