import { useCallback } from 'react';
import { View, type LayoutChangeEvent, type ViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { cn } from '../../lib/cn';
import { useReportBottomChrome } from '../../lib/bottom-chrome';
import { useKeyboardHeight } from '../../lib/keyboard-height';
import { withoutClassOverrides } from '../../lib/class-overrides';
import { surfacePadding } from '../../lib/recipes';
import { useVisualTokens } from '../../lib/visual-tokens';

export interface DockedInputProps extends ViewProps {
  safeArea?: boolean;
  /** Reports the complete dock height for the scroll area's bottom inset. */
  onHeightChange?: (height: number) => void;
}

/** Bottom-edge container intended for use inside `KeyboardAwareScreen`. */
export function DockedInput({
  safeArea = true,
  onHeightChange,
  onLayout,
  className,
  style,
  ...props
}: DockedInputProps) {
  const insets = useSafeAreaInsets();
  const visual = useVisualTokens();
  // Risen with the keyboard, the dock no longer sits over the home indicator, and its inset
  // left a gap the height of the indicator's zone between the field and the keys.
  const keyboardUp = useKeyboardHeight() > 0;

  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => {
      onLayout?.(event);
      onHeightChange?.(event.nativeEvent.layout.height);
    },
    [onHeightChange, onLayout]
  );
  // At the bottom edge, toasts sit above the dock; risen with the keyboard, above that.
  const { ref: chromeRef, onLayout: onChromeLayout } = useReportBottomChrome(handleLayout);

  return (
    <View
      pointerEvents="box-none"
      className={cn('absolute inset-x-0 bottom-0', className)}
      style={[
        withoutClassOverrides(
          {
            paddingHorizontal: surfacePadding(visual, 'sm'),
            paddingTop: visual.controlPaddingYSm,
            ...(safeArea ? null : { paddingBottom: visual.controlPaddingYSm }),
          },
          className
        ),
        // Outside the override: a padding class has no way to add the home indicator's inset.
        safeArea
          ? {
              paddingBottom: keyboardUp
                ? visual.controlPaddingYSm
                : Math.max(insets.bottom, visual.controlPaddingYSm),
            }
          : null,
        style,
      ]}
      {...props}
      ref={chromeRef}
      onLayout={onChromeLayout}
    />
  );
}

DockedInput.displayName = 'DockedInput';
