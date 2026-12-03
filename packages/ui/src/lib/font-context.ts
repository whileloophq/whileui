import { createContext, useContext } from 'react';

/**
 * Map of Tailwind font-weight class names to the actual font family name
 * registered via expo-font / useFonts, plus two optional faces of their own: one for
 * display and heading text, and a monospaced one for code.
 *
 * Consumers provide this via <FontProvider> at the app root.
 */
export interface FontFamilyMap {
  'font-thin'?: string;
  'font-extralight'?: string;
  'font-light'?: string;
  'font-normal': string; // required – fallback / default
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
  /** Omit fontWeight — with explicit font files (Nunito_700Bold etc.) the family
   *  name encodes weight. Passing fontWeight on Android triggers synthetic bold
   *  (setTypeface(_, BOLD)) which distorts B, D, P, R. */
}

const FontContext = createContext<FontFamilyMap | null>(null);

export const FontProvider = FontContext.Provider;

const FONT_WEIGHT_RE =
  /\bfont-(thin|extralight|light|normal|medium|semibold|bold|extrabold|black)\b/g;

export interface ResolvedFontResult {
  /** Style object with fontFamily to apply via style prop (no fontWeight). */
  style: ResolvedFont;
  /** className with font-weight classes stripped so Uniwind can't generate
   *  a conflicting fontFamily from --font-sans / CSS custom rules. */
  className: string;
}

/**
 * Resolve className to the correct fontFamily and return a cleaned className
 * with font-weight classes removed.
 *
 * On Android, Uniwind's className-generated fontFamily (from --font-sans)
 * overrides the style prop, causing the wrong font file to be used for
 * non-default weights. Stripping the font-weight classes from className
 * ensures the style prop is the sole source of font info.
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
 * app's regular weight. Without it a field on iOS and Android typed in the system font
 * beside text in the app's own, because a `TextInput` reads no family from
 * `FontProvider`, and a `font-semibold` on the field drew nothing. Apply `style` and use
 * `className` in place of the field's class: it drops the weight classes, as `Text` does.
 * With no `FontProvider`, the class is returned whole and the platform draws the weight.
 */
export function useFieldFont(className?: string): { style?: ResolvedFont; className?: string } {
  return useResolveFontFamily(className) ?? { className };
}
