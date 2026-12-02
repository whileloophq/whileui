import { Platform, type TextStyle } from 'react-native';

/**
 * Last in a single-line native text field's style: it clears any line height, whether from
 * a class (`text-5xl` carries one) or a style.
 *
 * React Native reuses a text field's native view for the next text field to mount, and on
 * iOS the reused view kept the line height for its placeholder: after a sheet with a large
 * amount field had closed, a search field elsewhere drew its placeholder half a line low,
 * clipped by its border. A single-line field has nothing to gain from a line height, so
 * none of ours ever sets one, and none leaves one behind. The web keeps its line height:
 * an `<input>` is not reused.
 */
export const SINGLE_LINE_FIELD: TextStyle | undefined =
  Platform.OS === 'web' ? undefined : { lineHeight: undefined };
