import { Platform, type TextStyle } from 'react-native';

/**
 * Last in a single-line native text field's style: it clears any line height, whether from
 * a class (`text-5xl` carries one) or a style.
 *
 * React Native reuses a text field's native view for the next one to mount, and on iOS the
 * reused view keeps the line height for its placeholder, drawing it low and clipped. A
 * single-line field gains nothing from a line height, so none of ours sets one. The web
 * keeps its line height: an `<input>` is not reused.
 */
export const SINGLE_LINE_FIELD: TextStyle | undefined =
  Platform.OS === 'web' ? undefined : { lineHeight: undefined };
