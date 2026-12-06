import { useState } from 'react';
import {
  AmountInput,
  amountToMinor,
  FieldTrigger,
  RadioGroup,
  RadioGroupItem,
  Text,
  useDisclosure,
  View,
} from '@thewhileloop/whileui';

const MEMBERS = 4;

const FIRINGS = {
  bisque: { label: 'Bisque', detail: 'Cone 04 · Tuesday overnight' },
  glaze: { label: 'Glaze', detail: 'Cone 6 · Thursday' },
  raku: { label: 'Raku', detail: 'Outdoor kiln · Saturday morning' },
} as const;
type Firing = keyof typeof FIRINGS;

/** A shared firing fee: which firing, the amount in euros, and each member's share. */
export function KilnShare() {
  const [firing, setFiring] = useState<Firing>('glaze');
  const [fee, setFee] = useState('');
  const chooser = useDisclosure({ label: 'Firing' });
  const cents = amountToMinor(fee, 2);
  // Rounded up to the cent, so the shares never fall short of the fee.
  const share = cents && cents > 0 ? Math.ceil(cents / MEMBERS) : null;
  return (
    <View className="gap-2">
      <Text variant="label">Firing</Text>
      <FieldTrigger
        {...chooser.getTriggerProps()}
        value={FIRINGS[firing].label}
        description={FIRINGS[firing].detail}
      />
      {chooser.open ? (
        <RadioGroup
          value={firing}
          onValueChange={(next) => {
            setFiring(next as Firing);
            chooser.toggle();
          }}
          accessibilityLabel="Firing"
        >
          {(Object.keys(FIRINGS) as Firing[]).map((key) => (
            <RadioGroupItem
              key={key}
              value={key}
              label={FIRINGS[key].label}
              description={FIRINGS[key].detail}
            />
          ))}
        </RadioGroup>
      ) : null}
      <Text variant="label" className="mt-2">
        Fee
      </Text>
      <AmountInput
        currency="EUR"
        label="Firing fee in EUR"
        value={fee}
        onValueChange={setFee}
        className="border-b border-border pb-1"
      />
      <Text variant="caption">
        {share
          ? `€${(share / 100).toFixed(2)} each, split four ways.`
          : 'Split four ways between the members on the shelf.'}
      </Text>
    </View>
  );
}
