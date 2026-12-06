import { KeyboardAvoidingView, type KeyboardAvoidingViewProps } from 'react-native';
import { cn } from '../../lib/cn';
import { useKeyboardAvoider } from '../../lib/keyboard-lift';

export interface KeyboardAwareScreenProps extends KeyboardAvoidingViewProps {
  /**
   * How the screen makes room for the keyboard.
   * @default 'height'
   */
  behavior?: KeyboardAvoidingViewProps['behavior'];
}

/**
 * Screen root for layouts with controls docked to the bottom edge. It gives the whole
 * layout one keyboard policy, so inputs do not add their own avoidance and count the
 * keyboard twice.
 *
 * It shortens itself by the keyboard (`height`), so `DockedInput`, pinned to the bottom
 * edge, rises with it; under `padding` the dock stays under the keyboard, because an
 * absolutely positioned child ignores its parent's padding. An edge-to-edge Android window
 * does not shrink for the keyboard; where a window still does, the measured overlap is
 * zero, so the two never add up. Inside a `Sheet` or `Dialog`, which lift themselves
 * above the keyboard, it does nothing.
 */
export function KeyboardAwareScreen({
  behavior = 'height',
  className,
  enabled,
  ...props
}: KeyboardAwareScreenProps) {
  // Inside a Sheet or Dialog the surface already lifts itself; avoiding here too would
  // count the keyboard twice.
  const avoider = useKeyboardAvoider();
  return (
    <KeyboardAvoidingView
      behavior={behavior}
      enabled={enabled ?? !avoider}
      className={cn('flex-1 bg-background', className)}
      {...props}
    />
  );
}

KeyboardAwareScreen.displayName = 'KeyboardAwareScreen';
