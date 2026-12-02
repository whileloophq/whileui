import { useState } from 'react';
import { Feather } from '@expo/vector-icons';
import { Autocomplete, Text, useIconColors, View } from '@thewhileloop/whileui';

const CITIES = [
  { id: 'lisbon', label: 'Lisbon', description: '14 studios · Portugal' },
  { id: 'porto', label: 'Porto', description: '6 studios · Portugal' },
  { id: 'lyon', label: 'Lyon', description: '9 studios · France' },
  { id: 'malaga', label: 'Málaga', description: '4 studios · Spain' },
  { id: 'london', label: 'London', description: '31 studios · United Kingdom' },
  { id: 'leeds', label: 'Leeds', description: '5 studios · United Kingdom' },
  { id: 'ljubljana', label: 'Ljubljana', description: 'Coming soon · Slovenia', disabled: true },
  { id: 'lucca', label: 'Lucca', description: '2 studios · Italy' },
];

/** Where a member throws: a city field that suggests as they type, accents optional. */
export function StudioCity() {
  const [city, setCity] = useState<string | null>(null);
  const icons = useIconColors();
  const chosen = CITIES.find((entry) => entry.id === city);
  return (
    <View className="gap-2">
      <Text variant="label">Home studio city</Text>
      <Autocomplete
        label="Home studio city"
        placeholder="Start typing a city"
        options={CITIES}
        value={city}
        onValueChange={setCity}
        emptyText="No studios there yet"
        prefix={<Feather aria-hidden name="map-pin" size={16} color={icons.muted} />}
      />
      <Text variant="caption">
        {chosen ? `Showing classes near ${chosen.label}.` : 'We show classes near this city.'}
      </Text>
    </View>
  );
}
