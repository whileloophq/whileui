import React, {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  View,
  Alert,
  Platform,
  StyleSheet,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
  type TextProps,
  type PressableStateCallbackType,
} from 'react-native';
import { Text } from '../text';
import { cn } from '../../lib/cn';
import { textOfNode } from '../../lib/node-text';
import { withoutClassOverrides } from '../../lib/class-overrides';
import { composeEventHandlers, type AsChildElement } from '../../lib/compose-event-handlers';
import { Pressable, type PressableProps } from '../pressable';
import { useThemeColors } from '../../lib/theme-colors';
import { getFrostedSurface, type FrostedSurfaceProps } from '../../parts/frosted-surface';
import { OverlayBackdrop } from '../../parts/overlay-backdrop';
import {
  OverlayHost,
  useOverlayDescription,
  useOverlayTitleId,
  type OverlayFocusProps,
} from '../../parts/overlay-host';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { KeyboardAvoiderContext, useKeyboardAvoidingSurface } from '../../lib/keyboard-lift';
import { useVisualTokens } from '../../lib/visual-tokens';
import { controlHitSlop, shadowStyle, typographyStyle } from '../../lib/recipes';

/** `overlay` = themed UI as an absolute layer inside the parent (no second RN Modal). Mount inside your sheet `Modal` for app-styled confirms. */
export type AlertDialogPresentation = 'modal' | 'native' | 'overlay';
export type AlertDialogActionVariant = 'default' | 'destructive';

type NativeAlertCopy = {
  title: string;
  message: string;
  confirmLabel: string;
  confirmVariant: AlertDialogActionVariant;
  cancelLabel: string;
  onConfirm: (() => void) | null;
  onCancel: (() => void) | null;
};

function emptyNativeCopy(): NativeAlertCopy {
  return {
    title: '',
    message: '',
    confirmLabel: 'OK',
    confirmVariant: 'default',
    cancelLabel: 'Cancel',
    onConfirm: null,
    onCancel: null,
  };
}

/**
 * Finds the `AlertDialogTitle` in a subtree and returns its text, so the panel can carry
 * an accessible name from the same render that draws it. The native-alert path's copy ref
 * cannot serve this: it is populated by child layout effects, which run after this render
 * and never schedule another.
 */
function titleTextFromChildren(node: React.ReactNode): string {
  if (Array.isArray(node)) {
    for (const child of node) {
      const found = titleTextFromChildren(child);
      if (found) return found;
    }
    return '';
  }
  if (!React.isValidElement(node)) return '';

  const children = (node.props as { children?: React.ReactNode }).children;
  if (node.type === AlertDialogTitle) return textOfNode(children);
  return titleTextFromChildren(children);
}

/** Pressable children may be a render function; native alert only supports static labels. */
function textFromPressableChildren(
  children: React.ReactNode | ((state: PressableStateCallbackType) => React.ReactNode)
): string {
  if (typeof children === 'function') return '';
  return textOfNode(children);
}

interface AlertDialogContextValue {
  open: boolean;
  setOpen: (open: boolean) => void;
  nativeCopyRef: React.RefObject<NativeAlertCopy>;
}

const fallbackNativeRef: React.RefObject<NativeAlertCopy> = { current: emptyNativeCopy() };

const AlertDialogContext = createContext<AlertDialogContextValue>({
  open: false,
  setOpen: () => {},
  nativeCopyRef: fallbackNativeRef,
});

export interface AlertDialogProps {
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: React.ReactNode;
}

export interface AlertDialogTriggerProps extends PressableProps {
  className?: string;
  asChild?: boolean;
}

export interface AlertDialogContentProps extends ViewProps, FrostedSurfaceProps, OverlayFocusProps {
  className?: string;
  /**
   * `modal` — RN `Modal` + themed card (default).
   * `native` — `Alert.alert` on iOS/Android (system chrome); ignored on web.
   * `overlay` — same themed card as `modal`, but absolute fill inside the parent view (nest inside your `Modal`).
   */
  presentation?: AlertDialogPresentation;
  /**
   * iOS and Android, `presentation="modal"` only: once the dialog has closed, focus the text
   * field that was focused when it opened, keyboard and all. The system alert and an
   * overlay inside your own `Modal` leave focus to the platform. @default false
   */
  returnFocus?: boolean;
}

export interface AlertDialogHeaderProps extends ViewProps {
  className?: string;
}

export interface AlertDialogFooterProps extends ViewProps {
  className?: string;
}

export interface AlertDialogTitleProps extends TextProps {
  className?: string;
}

export interface AlertDialogDescriptionProps extends TextProps {
  className?: string;
}

export interface AlertDialogActionProps extends PressableProps {
  className?: string;
  asChild?: boolean;
  /** Visual and native-system intent for the confirming action. */
  variant?: AlertDialogActionVariant;
}

export interface AlertDialogCancelProps extends PressableProps {
  className?: string;
}

function AlertDialog({
  defaultOpen = false,
  open: controlledOpen,
  onOpenChange,
  children,
}: AlertDialogProps) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const open = controlledOpen ?? internalOpen;
  const [nativeCopyRef] = useState<React.RefObject<NativeAlertCopy>>(() => ({
    current: emptyNativeCopy(),
  }));

  const setOpen = useCallback(
    (value: boolean) => {
      if (controlledOpen === undefined) {
        setInternalOpen(value);
      }
      onOpenChange?.(value);
    },
    [controlledOpen, onOpenChange]
  );
  const contextValue = useMemo(
    () => ({ open, setOpen, nativeCopyRef }),
    [nativeCopyRef, open, setOpen]
  );

  return <AlertDialogContext.Provider value={contextValue}>{children}</AlertDialogContext.Provider>;
}

function AlertDialogTrigger({
  className,
  children,
  asChild,
  onPress,
  ...props
}: AlertDialogTriggerProps) {
  const { setOpen } = useContext(AlertDialogContext);

  if (asChild && React.isValidElement(children)) {
    const child = children as AsChildElement;
    return React.cloneElement(child, {
      ...props,
      className: cn(child.props.className, className),
      onPress: composeEventHandlers(composeEventHandlers(child.props.onPress, onPress), () =>
        setOpen(true)
      ),
    });
  }

  return (
    <Pressable
      {...props}
      className={cn(className)}
      onPress={composeEventHandlers(onPress, () => setOpen(true))}
    >
      {children}
    </Pressable>
  );
}

const nativeHiddenStyle = StyleSheet.create({
  root: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
    overflow: 'hidden',
    left: -4096,
    top: 0,
  },
}).root;

function AlertDialogContent({
  className,
  children,
  presentation = 'modal',
  frosted = false,
  blurIntensity,
  blurTintToken,
  returnFocus,
  style,
  ...props
}: AlertDialogContentProps) {
  const { open, setOpen, nativeCopyRef } = useContext(AlertDialogContext);
  const colors = useThemeColors();
  const visual = useVisualTokens();
  const frostedSurface = getFrostedSurface(visual, colors, {
    frosted,
    blurIntensity,
    blurTintToken,
    defaultTintToken: 'surfaceTranslucent',
    defaultBlurPreset: 'medium',
  });
  const contentStyle: StyleProp<ViewStyle> = [frostedSurface.surfaceStyle, style];

  const useNativeAlert =
    presentation === 'native' && (Platform.OS === 'ios' || Platform.OS === 'android');
  const useOverlay = presentation === 'overlay';
  // A confirmation that asks for typed input centres above the keyboard, as Dialog does.
  const { lift, avoider } = useKeyboardAvoidingSurface(open && !useNativeAlert);
  const keyboardStyle = useAnimatedStyle(() => ({ paddingBottom: lift.value }));

  const prevOpenRef = useRef(false);
  const nativeAlertShownForOpenRef = useRef(false);

  useLayoutEffect(() => {
    if (!useNativeAlert) return;

    if (!open) {
      nativeAlertShownForOpenRef.current = false;
      prevOpenRef.current = false;
      return;
    }

    const isNewOpenCycle = !prevOpenRef.current;
    prevOpenRef.current = true;

    if (!isNewOpenCycle || nativeAlertShownForOpenRef.current) {
      return;
    }
    nativeAlertShownForOpenRef.current = true;

    let cancelled = false;

    const showNativeAlert = () => {
      if (cancelled) return;
      const snap: NativeAlertCopy = { ...nativeCopyRef.current };

      const buttons = [
        {
          text: snap.cancelLabel || 'Cancel',
          style: 'cancel' as const,
          onPress: () => {
            snap.onCancel?.();
            setOpen(false);
          },
        },
        {
          text: snap.confirmLabel || 'OK',
          style: snap.confirmVariant,
          onPress: () => {
            snap.onConfirm?.();
            setOpen(false);
          },
        },
      ];

      const options =
        Platform.OS === 'android'
          ? {
              cancelable: true,
              onDismiss: () => setOpen(false),
            }
          : undefined;

      Alert.alert(snap.title || '', snap.message || undefined, buttons, options);
    };

    // After all layout effects in this commit (Title/Description/Action register copy).
    // Also avoids presenting UIAlertController in the same turn as an RN fullscreen Modal,
    // which often yields no visible alert on iOS.
    queueMicrotask(showNativeAlert);

    return () => {
      cancelled = true;
      // Strict Mode (dev) runs this cleanup before the microtask; reset guards so the
      // remounted effect can schedule Alert.alert again. Safe when open becomes false:
      // the next effect run also clears these refs.
      nativeAlertShownForOpenRef.current = false;
      prevOpenRef.current = false;
    };
  }, [open, useNativeAlert, setOpen, nativeCopyRef]);

  const themedBody = (
    <Animated.View
      className="flex-1 justify-center items-center px-4"
      style={[{ backgroundColor: colors.overlayStrong }, keyboardStyle]}
    >
      <OverlayBackdrop onDismiss={() => setOpen(false)} />
      <View
        // A destructive confirmation is the worst place for a screen reader to wander
        // out of. `accessibilityViewIsModal` keeps VoiceOver inside the panel; Android
        // gets the same containment from the host Modal.
        accessibilityViewIsModal
        accessibilityRole="alert"
        // Names the panel where the container is exposed (Android contentDescription,
        // web `aria-label`). Read from the element tree because the native-alert copy ref
        // is filled by child layout effects, which run after this render.
        accessibilityLabel={titleTextFromChildren(children) || undefined}
        className={cn(
          'w-full border-border relative overflow-hidden',
          frosted ? 'bg-transparent' : 'bg-background',
          className
        )}
        style={[
          {
            maxWidth: visual.sheetMaxWidth,
            borderWidth: visual.borderWidthHairline,
            borderRadius: visual.radiusXl,
            padding: visual.surfacePaddingDefault,
          },
          shadowStyle(visual, colors, 'lg'),
          contentStyle,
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

  if (useNativeAlert) {
    return (
      <View
        pointerEvents="none"
        style={nativeHiddenStyle}
        collapsable={false}
        importantForAccessibility="no-hide-descendants"
      >
        {children}
      </View>
    );
  }

  if (useOverlay) {
    if (!open) {
      return (
        <View
          pointerEvents="none"
          style={nativeHiddenStyle}
          collapsable={false}
          importantForAccessibility="no-hide-descendants"
        >
          {children}
        </View>
      );
    }
    return (
      <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { zIndex: 100 }]}>
        {themedBody}
      </View>
    );
  }

  return (
    <OverlayHost
      open={open}
      animationType="fade"
      onRequestClose={() => setOpen(false)}
      returnFocus={returnFocus}
    >
      {themedBody}
    </OverlayHost>
  );
}

function useAlertDialogNativeCopy() {
  return useContext(AlertDialogContext).nativeCopyRef;
}

function AlertDialogHeader({ className, ...props }: AlertDialogHeaderProps) {
  return <View className={cn('flex flex-col gap-1.5 pb-4', className)} {...props} />;
}

function AlertDialogFooter({ className, ...props }: AlertDialogFooterProps) {
  return (
    <View className={cn('flex flex-row flex-wrap justify-end gap-2 pt-3', className)} {...props} />
  );
}

function AlertDialogTitle({ className, children, style, ...props }: AlertDialogTitleProps) {
  const nativeCopyRef = useAlertDialogNativeCopy();
  const visual = useVisualTokens();
  const titleId = useOverlayTitleId(textOfNode(children) || undefined);

  useLayoutEffect(() => {
    const copy = nativeCopyRef.current;
    copy.title = textOfNode(children);
    return () => {
      copy.title = '';
    };
  }, [children, nativeCopyRef]);

  return (
    <Text
      nativeID={titleId}
      // Gives VoiceOver and TalkBack something to land on first inside the modal, and
      // lets rotor navigation find it. Set before the spread so callers can override.
      accessibilityRole="header"
      className={cn('font-semibold text-foreground', className)}
      style={[withoutClassOverrides(typographyStyle(visual, 'title'), className), style]}
      {...props}
    >
      {children}
    </Text>
  );
}

function AlertDialogDescription({
  className,
  children,
  style,
  ...props
}: AlertDialogDescriptionProps) {
  const nativeCopyRef = useAlertDialogNativeCopy();
  const visual = useVisualTokens();
  useOverlayDescription(textOfNode(children) || undefined);

  useLayoutEffect(() => {
    const copy = nativeCopyRef.current;
    copy.message = textOfNode(children);
    return () => {
      copy.message = '';
    };
  }, [children, nativeCopyRef]);

  return (
    <Text
      className={cn('text-muted-foreground', className)}
      style={[withoutClassOverrides(typographyStyle(visual, 'body'), className), style]}
      {...props}
    >
      {children}
    </Text>
  );
}

function AlertDialogAction({
  className,
  children,
  asChild,
  onPress,
  variant = 'default',
  ...props
}: AlertDialogActionProps) {
  const { setOpen, nativeCopyRef } = useContext(AlertDialogContext);
  const visual = useVisualTokens();
  const onPressRef = useRef(onPress);
  useLayoutEffect(() => {
    onPressRef.current = onPress;
  }, [onPress]);

  useLayoutEffect(() => {
    const copy = nativeCopyRef.current;
    copy.confirmLabel = textFromPressableChildren(children);
    copy.confirmVariant = variant;
    copy.onConfirm = () => {
      const h = onPressRef.current;
      if (h) (h as (e?: unknown) => void)();
    };
    return () => {
      copy.confirmLabel = 'OK';
      copy.confirmVariant = 'default';
      copy.onConfirm = null;
    };
  }, [children, nativeCopyRef, variant]);

  if (asChild && React.isValidElement(children)) {
    const child = children as AsChildElement;
    return React.cloneElement(child, {
      ...props,
      className: cn(child.props.className, className),
      onPress: composeEventHandlers(composeEventHandlers(child.props.onPress, onPress), () =>
        setOpen(false)
      ),
    });
  }

  return (
    <Pressable
      feedback="strong"
      hitSlop={controlHitSlop(visual, 'default')}
      agentConfirm={variant === 'destructive'}
      {...props}
      className={cn(
        'inline-flex items-center justify-center',
        variant === 'destructive' ? 'bg-destructive' : 'bg-primary',
        className
      )}
      style={{
        minHeight: visual.controlHeightDefault,
        borderRadius: visual.radiusLg,
        paddingHorizontal: visual.controlPaddingXDefault,
        paddingVertical: visual.controlPaddingYDefault,
      }}
      onPress={composeEventHandlers(onPress, () => setOpen(false))}
    >
      {typeof children === 'string' ? (
        <Text
          className={cn(
            'font-medium',
            variant === 'destructive' ? 'text-destructive-foreground' : 'text-primary-foreground'
          )}
          style={typographyStyle(visual, 'label')}
        >
          {children}
        </Text>
      ) : (
        children
      )}
    </Pressable>
  );
}

function AlertDialogCancel({ className, children, onPress, ...props }: AlertDialogCancelProps) {
  const { setOpen, nativeCopyRef } = useContext(AlertDialogContext);
  const visual = useVisualTokens();
  const onPressRef = useRef(onPress);
  useLayoutEffect(() => {
    onPressRef.current = onPress;
  }, [onPress]);

  useLayoutEffect(() => {
    const copy = nativeCopyRef.current;
    copy.cancelLabel = textFromPressableChildren(children);
    copy.onCancel = () => {
      const h = onPressRef.current;
      if (h) (h as (e?: unknown) => void)();
    };
    return () => {
      copy.cancelLabel = 'Cancel';
      copy.onCancel = null;
    };
  }, [children, nativeCopyRef]);

  return (
    <Pressable
      feedback="default"
      hitSlop={controlHitSlop(visual, 'default')}
      {...props}
      className={cn(
        'inline-flex items-center justify-center border-border bg-transparent',
        className
      )}
      style={{
        minHeight: visual.controlHeightDefault,
        borderWidth: visual.borderWidthControl,
        borderRadius: visual.radiusLg,
        paddingHorizontal: visual.controlPaddingXDefault,
        paddingVertical: visual.controlPaddingYDefault,
      }}
      onPress={composeEventHandlers(onPress, () => setOpen(false))}
    >
      {typeof children === 'string' ? (
        <Text className="font-medium text-foreground" style={typographyStyle(visual, 'label')}>
          {children}
        </Text>
      ) : (
        children
      )}
    </Pressable>
  );
}

AlertDialog.displayName = 'AlertDialog';
AlertDialogTrigger.displayName = 'AlertDialogTrigger';
AlertDialogContent.displayName = 'AlertDialogContent';
AlertDialogHeader.displayName = 'AlertDialogHeader';
AlertDialogFooter.displayName = 'AlertDialogFooter';
AlertDialogTitle.displayName = 'AlertDialogTitle';
AlertDialogDescription.displayName = 'AlertDialogDescription';
AlertDialogAction.displayName = 'AlertDialogAction';
AlertDialogCancel.displayName = 'AlertDialogCancel';

export {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
};
