import { formatHex, parseColor, toOklch } from '../core/color';

/**
 * `count` series colours that belong to the theme: the brand colour first, then steps
 * around the hue wheel at its lightness and chroma, so every look and scheme gets a
 * palette without chart tokens of its own. A golden-angle step keeps neighbours apart
 * however many there are.
 */
export function seriesPalette(base: string, count: number): string[] {
  const parsed = parseColor(base);
  const oklch = parsed ? toOklch(parsed) : undefined;
  if (!oklch) return Array.from({ length: count }, () => base);
  // A near-grey brand has no hue to step from; give the others some colour.
  const chroma = Math.max(oklch.c ?? 0, 0.08);
  const hue = oklch.h ?? 250;
  return Array.from({ length: count }, (_, i) =>
    i === 0
      ? base
      : formatHex({ mode: 'oklch', l: oklch.l, c: chroma, h: (hue + i * 137.508) % 360 })
  );
}
