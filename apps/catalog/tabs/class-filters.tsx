import { useState } from 'react';
import { RangeSlider, Slider, Text, View } from '@thewhileloop/whileui';

const dollars = (value: number) => `$${value}`;

/**
 * Filters for a class finder: how far to travel, and what a class may cost. The count
 * below follows the sliders as they move, as a results list would.
 */
export function ClassFilters() {
  const [distance, setDistance] = useState(5);
  const [price, setPrice] = useState<[number, number]>([20, 60]);
  const matches = Math.max(0, Math.round(distance * 3 - (price[0] - 20) / 4 + (price[1] - 60) / 5));

  return (
    <View className="gap-5">
      <View className="gap-1">
        <View className="flex-row items-baseline justify-between">
          <Text variant="label">Distance</Text>
          <Text variant="caption">Within {distance} km</Text>
        </View>
        <Slider
          label="Distance"
          value={distance}
          onValueChange={setDistance}
          min={1}
          max={25}
          formatValue={(value) => `${value} kilometres`}
        />
      </View>
      <View className="gap-1">
        <View className="flex-row items-baseline justify-between">
          <Text variant="label">Price per class</Text>
          <Text variant="caption">
            {dollars(price[0])} – {dollars(price[1])}
          </Text>
        </View>
        <RangeSlider
          label="Price per class"
          value={price}
          onValueChange={setPrice}
          min={0}
          max={120}
          step={5}
          formatValue={dollars}
        />
      </View>
      <Text variant="caption">{matches} classes match</Text>
    </View>
  );
}
