import React, { useCallback, useEffect, useRef } from 'react';
import { useComposedRefs } from '@rn-primitives/hooks';
import { Platform, ScrollView, type ScrollViewInstance, type ScrollViewProps } from 'react-native';
import Animated from 'react-native-reanimated';
import { cn } from '../../lib/cn';
import {
  KeyboardRevealContext,
  revealAboveKeyboard,
  type KeyboardReveal,
} from '../../lib/keyboard-reveal';
import { focusedField, useKeyboardAvoider, useKeyboardClearance } from '../../lib/keyboard-lift';
import type { ForwardRefComponent } from '../../lib/ref-types';

export interface KeyboardAwareScrollViewProps extends ScrollViewProps {
  /** Classes for the scroll view itself. `flex-1 bg-background` is always applied first. */
  className?: string;
  /** Classes for the content container: padding and gaps between fields go here. */
  contentContainerClassName?: string;
  /**
   * iOS only. Inset the content by whatever the keyboard covers and scroll the focused
   * field above it. Inside a `Sheet` or `Dialog`, which lift themselves above the keyboard,
   * the default is false and the surface reveals the focused field once it has moved:
   * insets taken before the surface moves would count the keyboard twice.
   * @default true, false inside a Sheet or Dialog
   */
  automaticallyAdjustKeyboardInsets?: boolean;
  /**
   * `handled` lets a tap on a button or picker in the form act while the keyboard is up,
   * instead of only dismissing the keyboard.
   * @default 'handled'
   */
  keyboardShouldPersistTaps?: ScrollViewProps['keyboardShouldPersistTaps'];
}

/**
 * Scroll root for a form. On iOS the native scroll view insets its content by the part
 * the keyboard covers and scrolls the focused field above it, measuring both in window
 * coordinates. Android has no such inset, and since apps draw edge to edge the window no
 * longer shrinks for the keyboard either, so there a frame around the scroll view ends at
 * the keyboard's top edge and the focused field is scrolled above it once the keyboard is
 * up. Do not put this inside `KeyboardAwareScreen`: both would avoid the keyboard and the
 * form would scroll past its end.
 */
export const KeyboardAwareScrollView: ForwardRefComponent<
  ScrollViewInstance,
  KeyboardAwareScrollViewProps
> = React.forwardRef(
  (
    {
      className,
      automaticallyAdjustKeyboardInsets,
      keyboardShouldPersistTaps = 'handled',
      ...props
    },
    ref
  ) => {
    const scroll = useRef<ScrollViewInstance>(null);
    const composedRef = useComposedRefs(scroll, ref);
    const reveal = useCallback<KeyboardReveal>(
      (node) => revealAboveKeyboard(scroll.current, node),
      []
    );
    const avoider = useKeyboardAvoider();
    const register = avoider?.register;
    useEffect(() => register?.(reveal), [register, reveal]);
    return (
      <KeyboardAwareFrame enabled={!avoider} reveal={reveal}>
        <KeyboardRevealContext.Provider value={reveal}>
          <ScrollView
            ref={composedRef}
            className={cn('flex-1 bg-background', className)}
            automaticallyAdjustKeyboardInsets={automaticallyAdjustKeyboardInsets ?? !avoider}
            keyboardShouldPersistTaps={keyboardShouldPersistTaps}
            {...props}
          />
        </KeyboardRevealContext.Provider>
      </KeyboardAwareFrame>
    );
  }
);

/**
 * The Android half of `KeyboardAwareScrollView`. On iOS and the web, and inside a surface
 * that already lifts itself above the keyboard, it adds nothing.
 */
function KeyboardAwareFrame({
  children,
  enabled,
  reveal,
}: {
  children: React.ReactNode;
  enabled: boolean;
  reveal: KeyboardReveal;
}) {
  const android = Platform.OS === 'android' && enabled;
  const {
    ref: frame,
    onLayout: measureFrame,
    style: clearance,
  } = useKeyboardClearance({
    enabled: android,
    onSettled: () => {
      const field = focusedField();
      if (field) reveal(field);
    },
  });
  if (!android) return <>{children}</>;
  return (
    <Animated.View ref={frame} onLayout={measureFrame} style={[{ flex: 1 }, clearance]}>
      {children}
    </Animated.View>
  );
}

KeyboardAwareScrollView.displayName = 'KeyboardAwareScrollView';
