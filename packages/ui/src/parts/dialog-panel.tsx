import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { View, type ViewProps } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { cn } from '../lib/cn';
import { withoutClassOverrides } from '../lib/class-overrides';
import { composeEventHandlers, type AsChildElement } from '../lib/compose-event-handlers';
import { KeyboardAvoiderContext, useKeyboardAvoidingSurface } from '../lib/keyboard-lift';
import { textOfNode } from '../lib/node-text';
import { shadowStyle } from '../lib/recipes';
import { useThemeColors } from '../lib/theme-colors';
import { useVisualTokens } from '../lib/visual-tokens';
import { Pressable, type PressableProps } from '../components/pressable';
import { OverlayBackdrop } from './overlay-backdrop';
import { getFrostedSurface, type FrostedSurfaceProps } from './frosted-surface';

/**
 * The pieces `Dialog` and `AlertDialog` share: the root's open state, the parts that open
 * and close it, and the centred panel. Each keeps its own public parts and role.
 */

export interface DialogOpenStateOptions {
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

/**
 * Open state, controlled or not. `setOpen` keeps one identity for the dialog's life: an
 * owner that passes a new `onOpenChange` on every render would otherwise re-run whatever
 * depends on it, and the native alert showed a second time.
 */
export function useDialogOpenState({
  defaultOpen = false,
  open: controlledOpen,
  onOpenChange,
}: DialogOpenStateOptions): { open: boolean; setOpen: (open: boolean) => void } {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const open = controlledOpen ?? internalOpen;
  const latest = useRef({ controlledOpen, onOpenChange });
  useLayoutEffect(() => {
    latest.current = { controlledOpen, onOpenChange };
  }, [controlledOpen, onOpenChange]);

  const setOpen = useCallback((value: boolean) => {
    const current = latest.current;
    if (current.controlledOpen === undefined) setInternalOpen(value);
    current.onOpenChange?.(value);
  }, []);

  return { open, setOpen };
}

export interface DialogOpenPressProps extends PressableProps {
  className?: string;
  asChild?: boolean;
}

/**
 * A trigger or close part: presses `onActivate` after the caller's own `onPress`, on its
 * own `Pressable` or, with `asChild`, on the child it is handed.
 */
export function DialogOpenPress({
  onActivate,
  className,
  children,
  asChild,
  onPress,
  ...props
}: DialogOpenPressProps & { onActivate: () => void }) {
  if (asChild && React.isValidElement(children)) {
    const child = children as AsChildElement;
    return React.cloneElement(child, {
      ...props,
      className: cn(child.props.className, className),
      onPress: composeEventHandlers(composeEventHandlers(child.props.onPress, onPress), onActivate),
    });
  }

  return (
    <Pressable
      {...props}
      className={cn(className)}
      onPress={composeEventHandlers(onPress, onActivate)}
    >
      {children}
    </Pressable>
  );
}

/**
 * The text of the first `title` part in a subtree, so a panel can carry an accessible
 * name from the same render that draws it.
 */
export function titleTextOf(node: React.ReactNode, title: React.ElementType): string {
  if (Array.isArray(node)) {
    for (const child of node) {
      const found = titleTextOf(child, title);
      if (found) return found;
    }
    return '';
  }
  if (!React.isValidElement(node)) return '';

  const children = (node.props as { children?: React.ReactNode }).children;
  if (node.type === title) return textOfNode(children);
  return titleTextOf(children, title);
}

export interface DialogPanelProps extends ViewProps, FrostedSurfaceProps {
  /** While true, the panel centres in the space above the keyboard. */
  open: boolean;
  /** A tap on the dim layer around the panel. */
  onDismiss: () => void;
  className?: string;
}

/**
 * The dim layer and the themed card centred on it. The card is a `View` beside the
 * backdrop, not inside it, so it needs no press handler of its own.
 */
export function DialogPanel({
  open,
  onDismiss,
  className,
  style,
  frosted = false,
  blurIntensity,
  blurTintToken,
  children,
  ...props
}: DialogPanelProps) {
  const colors = useThemeColors();
  const visual = useVisualTokens();
  const frostedSurface = getFrostedSurface(visual, colors, {
    frosted,
    blurIntensity,
    blurTintToken,
    defaultTintToken: 'surfaceTranslucent',
    defaultBlurPreset: 'medium',
  });
  // The panel centres in the space above the keyboard, so a field in it and the buttons
  // under the field stay in sight.
  const { lift, avoider } = useKeyboardAvoidingSurface(open);
  const keyboardStyle = useAnimatedStyle(() => ({ paddingBottom: lift.value }));

  return (
    <Animated.View
      className="flex-1 justify-center items-center px-4"
      style={[{ backgroundColor: colors.overlayStrong }, keyboardStyle]}
    >
      <OverlayBackdrop onDismiss={onDismiss} />
      <View
        // Keeps VoiceOver inside the panel; Android gets the same containment from the
        // host Modal. Set before the spread so a caller can override it.
        accessibilityViewIsModal
        className={cn(
          'w-full border-border relative overflow-hidden',
          frosted ? 'bg-transparent' : 'bg-background',
          className
        )}
        style={[
          withoutClassOverrides(
            {
              maxWidth: visual.sheetMaxWidth,
              borderWidth: visual.borderWidthHairline,
              borderRadius: visual.radiusXl,
              padding: visual.surfacePaddingDefault,
              ...frostedSurface.surfaceStyle,
            },
            className
          ),
          shadowStyle(visual, colors, 'lg'),
          style,
        ]}
        {...props}
      >
        {frostedSurface.overlay}
        <KeyboardAvoiderContext.Provider value={avoider}>
          {children}
        </KeyboardAvoiderContext.Provider>
      </View>
    </Animated.View>
  );
}
