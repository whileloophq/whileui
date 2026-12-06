import { View } from 'react-native';
import { cn } from '../lib/cn';

/**
 * A close cross drawn from two rotated bars, centred exactly in its box: a "×" text glyph
 * sits low and to one side in most fonts.
 */
export function CrossGlyph({ size = 12, className }: { size?: number; className?: string }) {
  const bar = {
    position: 'absolute' as const,
    width: size,
    height: Math.max(1.5, Math.round(size * 0.14 * 2) / 2),
    borderRadius: 1,
  };
  return (
    <View
      testID="cross-glyph"
      aria-hidden
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
    >
      <View
        className={cn('bg-muted-foreground', className)}
        style={[bar, { transform: [{ rotate: '45deg' }] }]}
      />
      <View
        className={cn('bg-muted-foreground', className)}
        style={[bar, { transform: [{ rotate: '-45deg' }] }]}
      />
    </View>
  );
}
