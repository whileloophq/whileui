import { Text, type TextProps } from '@thewhileloop/whileui';
import { useCatalogTheme } from './theme';

/**
 * The catalog's own voice: the display face of the current look, which the wordmark,
 * covers and section numbers speak in, while components speak the look's text face
 * through `FontProvider`. What a consumer gets and what the catalog says stay apart.
 */
export function DisplayText({
  weight = 'bold',
  style,
  ...props
}: TextProps & { weight?: 'bold' | 'medium' }) {
  const { fonts } = useCatalogTheme();
  // `Text` applies the caller's style last, after the family `FontProvider` resolved.
  return <Text {...props} style={[{ fontFamily: fonts.display[weight] }, style]} />;
}
