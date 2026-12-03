import React, { createContext, useContext, useMemo } from 'react';
import { View, type ViewProps, type TextProps } from 'react-native';
import { Text } from '../text';
import { cn } from '../../lib/cn';
import { withoutClassOverrides } from '../../lib/class-overrides';
import { type PressableProps } from '../pressable';
import { type FrostedSurfaceProps } from '../../parts/frosted-surface';
import {
  OverlayHost,
  useOverlayDescription,
  useOverlayTitleId,
  type OverlayFocusProps,
} from '../../parts/overlay-host';
import { DialogOpenPress, DialogPanel, useDialogOpenState } from '../../parts/dialog-panel';
import { textOfNode } from '../../lib/node-text';
import { useVisualTokens } from '../../lib/visual-tokens';
import { typographyStyle } from '../../lib/recipes';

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
  const { open, setOpen } = useDialogOpenState({ defaultOpen, open: controlledOpen, onOpenChange });
  const contextValue = useMemo(() => ({ open, setOpen }), [open, setOpen]);

  return <DialogContext.Provider value={contextValue}>{children}</DialogContext.Provider>;
}

function DialogTrigger(props: DialogTriggerProps) {
  const { setOpen } = useContext(DialogContext);
  return <DialogOpenPress {...props} onActivate={() => setOpen(true)} />;
}

function DialogContent({ returnFocus, ...props }: DialogContentProps) {
  const { open, setOpen } = useContext(DialogContext);

  return (
    <OverlayHost
      open={open}
      animationType="fade"
      onRequestClose={() => setOpen(false)}
      returnFocus={returnFocus}
    >
      <DialogPanel {...props} open={open} onDismiss={() => setOpen(false)} />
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

function DialogClose(props: DialogCloseProps) {
  const { setOpen } = useContext(DialogContext);
  return <DialogOpenPress {...props} onActivate={() => setOpen(false)} />;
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
