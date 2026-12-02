export type ColorScheme = 'light' | 'dark';

/**
 * The scheme behind a Uniwind theme name. Uniwind takes any theme an app declares as a
 * CSS variant, so an app with several looks names them `paper-light`, `paper-dark` and
 * so on, and switches with `Uniwind.setTheme('paper-dark')`. Everything that reads a
 * colour follows the CSS variables and needs no help; the few parts that choose a blur
 * tint or a fallback palette by scheme read it from the name: a theme is dark when its
 * name is `dark` or ends in `-dark`.
 */
export function colorSchemeOf(theme: string | null | undefined): ColorScheme {
  return theme === 'dark' || theme?.endsWith('-dark') ? 'dark' : 'light';
}
