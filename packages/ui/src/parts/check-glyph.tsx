import { View } from 'react-native';
import { cn } from '../lib/cn';

/**
 * A check mark from two borders of a rotated rectangle, the short arm half the long one,
 * centred optically in its box. The package carries no icon set; this keeps the stroke
 * weight in step with `ChevronGlyph`.
 */
export function CheckGlyph({ size = 16, className }: { size?: number; className?: string }) {
  const stroke = Math.max(2, Math.round(size * 0.14));
  return (
    <View
      testID="check-glyph"
      aria-hidden
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
    >
      <View
        className={cn('border-primary', className)}
        style={{
          width: size * 0.36,
          height: size * 0.68,
          borderRightWidth: stroke,
          borderBottomWidth: stroke,
          // Raised a little: the mark's weight sits low, so its box centre reads as low.
          transform: [{ translateY: -size * 0.08 }, { rotate: '45deg' }],
        }}
      />
    </View>
  );
}
