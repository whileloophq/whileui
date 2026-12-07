import React from 'react';
import type { GestureResponderEvent } from 'react-native';
import { cn } from '../../lib/cn';
import { composeEventHandlers, type AsChildElement } from '../../lib/compose-event-handlers';
import {
  MenuSheetContent,
  MenuSheetItem,
  MenuSheetLabel,
  MenuSheetRoot,
  MenuSheetSeparator,
  useMenuSheet,
  type MenuSheetContentProps,
  type MenuSheetItemProps,
  type MenuSheetLabelProps,
  type MenuSheetSeparatorProps,
} from '../../parts/menu-sheet';
import { Pressable, type PressableProps } from '../pressable';
import { agentNameOf, useAgentButton } from '../../lib/agent-control';

export interface DropdownMenuProps {
  children: React.ReactNode;
}

export interface DropdownMenuTriggerProps extends PressableProps {
  className?: string;
  /** Give the press to the single child instead of wrapping it in another pressable. */
  asChild?: boolean;
}

export type DropdownMenuContentProps = MenuSheetContentProps;
export type DropdownMenuItemProps = MenuSheetItemProps;
export type DropdownMenuLabelProps = MenuSheetLabelProps;
export type DropdownMenuSeparatorProps = MenuSheetSeparatorProps;

function DropdownMenu({ children }: DropdownMenuProps) {
  return <MenuSheetRoot>{children}</MenuSheetRoot>;
}

function DropdownMenuTrigger({
  className,
  children,
  asChild,
  onPress,
  ...props
}: DropdownMenuTriggerProps) {
  const { open, setOpen, triggerId } = useMenuSheet();
  const openMenu = composeEventHandlers<GestureResponderEvent>(onPress ?? undefined, () =>
    setOpen(true)
  );
  // The trigger carries `aria-expanded`, so its pressable, or the Button it is cast on,
  // leaves the press to this.
  const child =
    asChild && React.isValidElement(children)
      ? (children as AsChildElement & {
          props: Pick<PressableProps, 'disabled' | 'loading' | 'agentConfirm'>;
        })
      : null;
  const asChildPress = child?.props.onPress;
  useAgentButton({
    label: () => agentNameOf({ ...props, children }),
    onPress: asChildPress ? composeEventHandlers(asChildPress, openMenu) : openMenu,
    disabled: Boolean(props.disabled || child?.props.disabled),
    busy: Boolean(props.loading || child?.props.loading),
    confirm: props.agentConfirm ?? child?.props.agentConfirm,
    read: () => ({ expanded: open }),
  });

  if (asChild && React.isValidElement(children)) {
    const child = children as AsChildElement;
    return React.cloneElement(child, {
      nativeID: child.props.nativeID ?? triggerId,
      ...props,
      className: cn(child.props.className, className),
      onPress: composeEventHandlers(child.props.onPress, openMenu),
      'aria-expanded': open,
    } as Partial<PressableProps>);
  }

  return (
    <Pressable
      nativeID={triggerId}
      className={className}
      aria-expanded={open}
      {...props}
      onPress={openMenu}
    >
      {children}
    </Pressable>
  );
}

function DropdownMenuContent(props: DropdownMenuContentProps) {
  return <MenuSheetContent {...props} />;
}

function DropdownMenuItem(props: DropdownMenuItemProps) {
  return <MenuSheetItem {...props} />;
}

function DropdownMenuLabel(props: DropdownMenuLabelProps) {
  return <MenuSheetLabel {...props} />;
}

function DropdownMenuSeparator(props: DropdownMenuSeparatorProps) {
  return <MenuSheetSeparator {...props} />;
}

DropdownMenu.displayName = 'DropdownMenu';
DropdownMenuTrigger.displayName = 'DropdownMenuTrigger';
DropdownMenuContent.displayName = 'DropdownMenuContent';
DropdownMenuItem.displayName = 'DropdownMenuItem';
DropdownMenuLabel.displayName = 'DropdownMenuLabel';
DropdownMenuSeparator.displayName = 'DropdownMenuSeparator';

export {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
};
