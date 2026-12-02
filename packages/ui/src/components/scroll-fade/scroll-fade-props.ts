import type { ScrollViewProps } from 'react-native';

export interface ScrollFadeProps extends Omit<ScrollViewProps, 'horizontal'> {
  /**
   * Places and sizes the row, as `style` does; pad what scrolls with
   * `contentContainerStyle`. With a mask registered on iOS and Android, both go on the box
   * the mask draws in, so a negative margin moves the fade out with the chips.
   */
  className?: string;
}
