import { blendOver, contrastRatio, parseColor } from '../core/color';

/**
 * A link is text, so it wears the brand colour only where that colour reads on the page at
 * 4.5:1 (WCAG 1.4.3). A pale brand, such as yellow on cream, leaves its links in the ink,
 * still underlined, so they stay links and stay readable.
 */
export function linkInk(colors: { primary: string; foreground: string; background: string }): {
  className: 'text-primary' | 'text-foreground';
  color: string;
} {
  const page = parseColor(colors.background);
  const brand = parseColor(colors.primary);
  const readable = !page || !brand || contrastRatio(blendOver(brand, page), page) >= 4.5;
  return readable
    ? { className: 'text-primary', color: colors.primary }
    : { className: 'text-foreground', color: colors.foreground };
}
