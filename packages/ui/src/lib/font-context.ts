import { createContext, useContext } from 'react';

/**
 * Maps Tailwind font-weight classes to the family names registered with `useFonts`, plus
 * two optional faces by role: display and heading text, and monospaced code. Provide it
 * with `FontProvider` at the app root.
 */
export interface FontFamilyMap {
  'font-thin'?: string;
  'font-extralight'?: string;
  'font-light'?: string;
  'font-normal': string; // The fallback for every weight left unset.
  'font-medium'?: string;
  'font-semibold'?: string;
  'font-bold'?: string;
  'font-extrabold'?: string;
  'font-black'?: string;
  /**
   * The face for `Text` variants `display` and `heading`, and any `Text` with the
   * `font-display` class. Without it they take the family of their weight.
   */
  'font-display'?: string;
  /**
   * The monospaced face for `Text variant="code"` and any `Text` with the `font-mono`
   * class. Without it they take the family of their weight.
   */
  'font-mono'?: string;
}

/** The two faces chosen by role rather than weight; either wins over a weight class. */
const isFaceClass = (cls: string): cls is 'font-display' | 'font-mono' =>
  cls === 'font-display' || cls === 'font-mono';

export interface ResolvedFont {
  fontFamily: string;
  // No fontWeight: the family name encodes the weight, and fontWeight on Android adds a
  // synthetic bold over it that distorts B, D, P and R.
}

const FontContext = createContext<FontFamilyMap | null>(null);

export const FontProvider = FontContext.Provider;

const FONT_WEIGHT_RE =
  /\bfont-(thin|extralight|light|normal|medium|semibold|bold|extrabold|black)\b/g;

export interface ResolvedFontResult {
  /** Apply through `style`; it carries no fontWeight. */
  style: ResolvedFont;
  /** The class without weight classes, so Uniwind cannot draw a family over `style`. */
  className: string;
}

/**
 * Resolves a class to its font family and returns the class with the weight classes
 * removed. On Android, the family Uniwind derives from a class (`--font-sans`) overrides
 * `style`, so the weight classes are stripped to leave `style` the only source.
 */
export function useResolveFontFamily(className?: string): ResolvedFontResult | undefined {
  const map = useContext(FontContext);
  if (!map) return undefined;

  if (!className)
    return {
      style: { fontFamily: map['font-normal'] },
      className: '',
    };

  const classes = className.split(/\s+/);
  // The last class with a family wins, and a face named by role wins over any weight:
  // `heading` is `font-display font-bold`, and the display face draws it.
  const lastMapped = (candidates: string[]) => {
    for (let i = candidates.length - 1; i >= 0; i--) {
      const family = map[candidates[i] as keyof FontFamilyMap];
      if (family) return family;
    }
    return undefined;
  };
  const fontFamily =
    lastMapped(classes.filter(isFaceClass)) ?? lastMapped(classes) ?? map['font-normal'];

  return {
    style: { fontFamily },
    // A mapped face class goes too: left in, Uniwind would draw its own family over it.
    className: classes
      .filter((cls) => !(isFaceClass(cls) && map[cls]))
      .join(' ')
      .replace(FONT_WEIGHT_RE, '')
      .replace(/\s{2,}/g, ' ')
      .trim(),
  };
}

/**
 * The family a text field types in, from the weight class on the field's own text, or the
 * app's regular weight: a `TextInput` reads no family from `FontProvider`. Apply `style`
 * and use `className` in place of the field's class: it drops the weight classes, as
 * `Text` does. With no `FontProvider`, the class is returned whole.
 */
export function useFieldFont(className?: string): { style?: ResolvedFont; className?: string } {
  return useResolveFontFamily(className) ?? { className };
}
