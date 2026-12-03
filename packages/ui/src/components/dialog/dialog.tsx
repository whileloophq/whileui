import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { View, type StyleProp, type ViewProps, type ViewStyle, type TextProps } from 'react-native';
import { Text } from '../text';
import { cn } from '../../lib/cn';
import { withoutClassOverrides } from '../../lib/class-overrides';
import { Pressable, type PressableProps } from '../pressable';
import { composeEventHandlers, type AsChildElement } from '../../lib/compose-event-handlers';
import { useThemeColors } from '../../lib/theme-colors';
import { getFrostedSurface, type FrostedSurfaceProps } from '../../parts/frosted-surface';
import { OverlayBackdrop } from '../../parts/overlay-backdrop';
import {
  OverlayHost,
  useOverlayDescription,
  useOverlayTitleId,
  type OverlayFocusProps,
} from '../../parts/overlay-host';
import { textOfNode } from '../../lib/node-text';
import { useVisualTokens } from '../../lib/visual-tokens';
import { shadowStyle, typographyStyle } from '../../lib/recipes';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { KeyboardAvoiderContext, useKeyboardAvoidingSurface } from '../../lib/keyboard-lift';

interface DialogContextValue {
  open: boolean;
  setOpen: (open: boolean) => void;
}

const DialogContext = createContext<DialogContextValue>({
  open: false,
  setOpen: () => {},
});

export interface DialogProps {
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: React.ReactNode;
}

export interface DialogTriggerProps extends PressableProps {
  className?: string;
  asChild?: boolean;
}

export interface DialogContentProps extends ViewProps, FrostedSurfaceProps, OverlayFocusProps {
  className?: string;
}

export interface DialogHeaderProps extends ViewProps {
  className?: string;
}

export interface DialogFooterProps extends ViewProps {
  className?: string;
}

export interface DialogTitleProps extends TextProps {
  className?: string;
}

export interface DialogDescriptionProps extends TextProps {
  className?: string;
}

export interface DialogCloseProps extends PressableProps {
  className?: string;
  asChild?: boolean;
}

function Dialog({
  defaultOpen = false,
  open: controlledOpen,
  onOpenChange,
  children,
}: DialogProps) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const open = controlledOpen ?? internalOpen;

  const setOpen = useCallback(
    (value: boolean) => {
      if (controlledOpen === undefined) {
        setInternalOpen(value);
      }
      onOpenChange?.(value);
    },
    [controlledOpen, onOpenChange]
  );
  const contextValue = useMemo(() => ({ open, setOpen }), [open, setOpen]);

  return <DialogContext.Provider value={contextValue}>{children}</DialogContext.Provider>;
}

function DialogTrigger({ className, children, asChild, onPress, ...props }: DialogTriggerProps) {
  const { setOpen } = useContext(DialogContext);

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

function DialogContent({
  className,
  children,
  frosted = false,
  blurIntensity,
  blurTintToken,
  returnFocus,
  style,
  ...props
}: DialogContentProps) {
  const { open, setOpen } = useContext(DialogContext);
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
  // The dialog centres in the space above the keyboard, so a field in it and the buttons
  // under the field stay in sight.
  const { lift, avoider } = useKeyboardAvoidingSurface(open);
  const keyboardStyle = useAnimatedStyle(() => ({ paddingBottom: lift.value }));

  return (
    <OverlayHost
      open={open}
      animationType="fade"
      onRequestClose={() => setOpen(false)}
      returnFocus={returnFocus}
    >
      <Animated.View
        className="flex-1 justify-center items-center px-4"
        style={[{ backgroundColor: colors.overlayStrong }, keyboardStyle]}
      >
        <OverlayBackdrop onDismiss={() => setOpen(false)} />
        <View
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
    </OverlayHost>
  );
}

function DialogHeader({ className, ...props }: DialogHeaderProps) {
  return <View className={cn('flex flex-col gap-1.5 pb-4', className)} {...props} />;
}

function DialogFooter({ className, ...props }: DialogFooterProps) {
  return <View className={cn('flex flex-row justify-end gap-2 pt-4', className)} {...props} />;
}

function DialogTitle({ className, style, ...props }: DialogTitleProps) {
  const visual = useVisualTokens();
  const titleId = useOverlayTitleId(textOfNode(props.children) || undefined);
  return (
    <Text
      nativeID={titleId}
      accessibilityRole="header"
      className={cn('font-semibold text-foreground', className)}
      style={[withoutClassOverrides(typographyStyle(visual, 'title'), className), style]}
      {...props}
    />
  );
}

function DialogDescription({ className, style, ...props }: DialogDescriptionProps) {
  const visual = useVisualTokens();
  useOverlayDescription(textOfNode(props.children) || undefined);
  return (
    <Text
      className={cn('text-muted-foreground', className)}
      style={[withoutClassOverrides(typographyStyle(visual, 'label'), className), style]}
      {...props}
    />
  );
}

// ... (interfaces update needed too)

function DialogClose({ className, children, asChild, onPress, ...props }: DialogCloseProps) {
  const { setOpen } = useContext(DialogContext);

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
      {...props}
      className={cn(className)}
      onPress={composeEventHandlers(onPress, () => setOpen(false))}
    >
      {children}
    </Pressable>
  );
}

Dialog.displayName = 'Dialog';
DialogTrigger.displayName = 'DialogTrigger';
DialogContent.displayName = 'DialogContent';
DialogHeader.displayName = 'DialogHeader';
DialogFooter.displayName = 'DialogFooter';
DialogTitle.displayName = 'DialogTitle';
DialogDescription.displayName = 'DialogDescription';
DialogClose.displayName = 'DialogClose';

export {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
  DialogClose,
};
