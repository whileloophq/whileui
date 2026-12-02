import type React from 'react';
import { View, type ViewProps } from 'react-native';
import { withoutClassOverrides } from '../../lib/class-overrides';
import { cn } from '../../lib/cn';
import { useThemeColors } from '../../lib/theme-colors';
import { useVisualTokens } from '../../lib/visual-tokens';

export interface IconTileProps extends ViewProps {
  /** The tile's fill, such as a tint picked for what it shows. @default the theme's muted colour */
  color?: string;
  /** Width and height in points. @default 40 */
  size?: number;
  /** Faded, for an entry that no longer counts, such as a voided one. @default false */
  dimmed?: boolean;
  className?: string;
  /** The picture or icon, sized to sit inside the tile. */
  children: React.ReactNode;
}

/**
 * A picture or icon on a tinted tile, leading a row or standing for a group. Decorative:
 * the row it sits in names what it shows. The corner grows with the tile, as an app
 * icon's does, but never rounder than the theme's largest radius, so a square theme
 * draws square tiles.
 */
export function IconTile({
  color,
  size = 40,
  dimmed = false,
  className,
  style,
  children,
  ...props
}: IconTileProps) {
  const colors = useThemeColors();
  const visual = useVisualTokens();
  return (
    <View
      aria-hidden
      className={cn('items-center justify-center', className)}
      style={[
        { width: size, height: size, opacity: dimmed ? 0.45 : 1 },
        withoutClassOverrides(
          {
            backgroundColor: color ?? colors.muted,
            borderRadius: Math.min(visual.radiusXl, Math.round(size * 0.28)),
          },
          className
        ),
        style,
      ]}
      {...props}
    >
      {children}
    </View>
  );
}
