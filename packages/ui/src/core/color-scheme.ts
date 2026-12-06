export type ColorScheme = 'light' | 'dark';

/**
 * The scheme behind a Uniwind theme name: dark when the name is `dark` or ends in `-dark`,
 * as `paper-dark` does. Colours follow the CSS variables without it; only the parts that
 * pick a blur tint or a fallback palette by scheme read it.
 */
export function colorSchemeOf(theme: string | null | undefined): ColorScheme {
  return theme === 'dark' || theme?.endsWith('-dark') ? 'dark' : 'light';
}
