import { useState } from 'react';
import { Rating, Text, View } from '@thewhileloop/whileui';

const THANKS = [
  '',
  'Sorry it missed.',
  'Thanks, noted.',
  'Glad it was useful.',
  'Lovely to hear.',
  'Wonderful!',
];

/** A class's average, read-only beside its review count, and a member rating their own. */
export function ClassReview() {
  const [stars, setStars] = useState(0);
  return (
    <View className="gap-4">
      <View className="flex-row items-center gap-2">
        <Rating label="Average rating" value={4.5} readOnly size="sm" />
        <Text variant="caption">4.5 · 128 reviews</Text>
      </View>
      <View className="gap-1">
        <Text variant="label">How was Saturday’s wheel workshop?</Text>
        <Rating label="Rate Saturday’s wheel workshop" value={stars} onValueChange={setStars} />
        <Text variant="caption">{stars === 0 ? 'Tap a star to rate it.' : THANKS[stars]}</Text>
      </View>
    </View>
  );
}
