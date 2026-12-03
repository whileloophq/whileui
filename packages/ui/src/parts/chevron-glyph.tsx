import { View } from 'react-native';
import { cn } from '../lib/cn';

export type ChevronDirection = 'left' | 'right' | 'up' | 'down';

const ROTATION: Record<ChevronDirection, string> = {
  left: '45deg',
  right: '-135deg',
  up: '135deg',
  down: '-45deg',
};

/**
 * A chevron drawn from two borders of a rotated square, centred in its box. A "‹" or "›"
 * character is small in most fonts and sits off-centre, so a back button looked like a
 * stray mark with empty space beside it.
 */
export function ChevronGlyph({
  direction,
  size = 12,
  className,
}: {
  direction: ChevronDirection;
  size?: number;
  className?: string;
}) {
  const stroke = Math.max(2, Math.round(size * 0.18));
  // Nudged toward the open side so the point, not the box, looks centred.
  const nudge = size * 0.12;
  const offset =
    direction === 'left'
      ? { translateX: nudge }
      : direction === 'right'
        ? { translateX: -nudge }
        : direction === 'up'
          ? { translateY: nudge }
          : { translateY: -nudge };
  return (
    <View
      testID="chevron-glyph"
      aria-hidden
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
    >
      <View
        className={cn('border-foreground', className)}
        style={{
          width: size * 0.7,
          height: size * 0.7,
          borderLeftWidth: stroke,
          borderBottomWidth: stroke,
          transform: [offset, { rotate: ROTATION[direction] }],
        }}
      />
    </View>
  );
}
