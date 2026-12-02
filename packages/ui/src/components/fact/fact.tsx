import type React from 'react';
import { View, type ViewProps } from 'react-native';
import { cn } from '../../lib/cn';
import { Text } from '../text';

// class-overrides: none -- spacing and type come from classes and Text variants, which a
// caller's `className` already beats

export interface FactProps extends ViewProps {
  /** What the value is, such as "Paid by". */
  label: string;
  /** The value. A string is drawn as body text; anything else as given. */
  value: React.ReactNode;
  /** A value that is absent rather than set, such as "Not set": drawn lighter. @default false */
  muted?: boolean;
  className?: string;
}

/**
 * One stored value at rest: its label above it, read as one element ("Paid by, Ash"). For
 * the details of a record; a grid of them is a wrapping `Row` with each `Fact` at
 * `min-w-[45%] flex-1`, two to a row on a phone.
 */
export function Fact({ label, value, muted = false, className, ...props }: FactProps) {
  return (
    <View
      accessible
      aria-label={typeof value === 'string' ? `${label}, ${value}` : undefined}
      className={cn('gap-0.5', className)}
      {...props}
    >
      <Text variant="eyebrow">{label}</Text>
      {typeof value === 'string' ? (
        <Text className={cn('leading-snug', muted && 'text-muted-foreground')}>{value}</Text>
      ) : (
        value
      )}
    </View>
  );
}
