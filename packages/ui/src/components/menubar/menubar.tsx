import React from 'react';
import { View, type GestureResponderEvent, type ViewProps } from 'react-native';
import { plainTextChildren } from '../../lib/node-text';
import { cn } from '../../lib/cn';
import { withoutClassOverrides } from '../../lib/class-overrides';
import { composeEventHandlers } from '../../lib/compose-event-handlers';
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
import { controlHitSlop, controlRecipe } from '../../lib/recipes';
import { useVisualTokens } from '../../lib/visual-tokens';
import { Pressable, type PressableProps } from '../pressable';
import { Text } from '../text';
import { agentNameOf, useAgentButton } from '../../lib/agent-control';

export interface MenubarProps extends ViewProps {
  className?: string;
}

export interface MenubarMenuProps {
  children: React.ReactNode;
}

export interface MenubarTriggerProps extends PressableProps {
  className?: string;
}

export type MenubarContentProps = MenuSheetContentProps;
export type MenubarItemProps = MenuSheetItemProps;
export type MenubarLabelProps = MenuSheetLabelProps;
export type MenubarSeparatorProps = MenuSheetSeparatorProps;

function Menubar({ className, style, ...props }: MenubarProps) {
  const visual = useVisualTokens();
  return (
    <View
      className={cn('flex flex-row items-center gap-1 border-border bg-background p-1', className)}
      style={[
        withoutClassOverrides(
          { borderRadius: visual.radiusLg, borderWidth: visual.borderWidthHairline },
          className
        ),
        style,
      ]}
      {...props}
    />
  );
}

function MenubarMenu({ children }: MenubarMenuProps) {
  return <MenuSheetRoot>{children}</MenuSheetRoot>;
}

function MenubarTrigger({ className, style, onPress, children, ...props }: MenubarTriggerProps) {
  const { open, setOpen, triggerId } = useMenuSheet();
  const visual = useVisualTokens();
  const tokenStyle = withoutClassOverrides(controlRecipe(visual, 'sm'), className);
  const openMenu = composeEventHandlers<GestureResponderEvent>(onPress ?? undefined, () =>
    setOpen(true)
  );
  useAgentButton({
    label: () => agentNameOf({ ...props, children }),
    onPress: openMenu,
    disabled: Boolean(props.disabled),
    busy: Boolean(props.loading),
    confirm: props.agentConfirm,
    read: () => ({ expanded: open }),
  });
  return (
    <Pressable
      nativeID={triggerId}
      className={cn('active:bg-state-pressed', className)}
      style={(state) => [tokenStyle, typeof style === 'function' ? style(state) : style]}
      aria-expanded={open}
      hitSlop={controlHitSlop(visual, 'sm')}
      {...props}
      onPress={openMenu}
    >
      {typeof children !== 'function' && plainTextChildren(children) !== undefined ? (
        <Text className="text-sm font-medium text-foreground">{children}</Text>
      ) : (
        children
      )}
    </Pressable>
  );
}

function MenubarContent(props: MenubarContentProps) {
  return <MenuSheetContent {...props} />;
}

function MenubarItem(props: MenubarItemProps) {
  return <MenuSheetItem {...props} />;
}

function MenubarLabel(props: MenubarLabelProps) {
  return <MenuSheetLabel {...props} />;
}

function MenubarSeparator(props: MenubarSeparatorProps) {
  return <MenuSheetSeparator {...props} />;
}

Menubar.displayName = 'Menubar';
MenubarMenu.displayName = 'MenubarMenu';
MenubarTrigger.displayName = 'MenubarTrigger';
MenubarContent.displayName = 'MenubarContent';
MenubarItem.displayName = 'MenubarItem';
MenubarLabel.displayName = 'MenubarLabel';
MenubarSeparator.displayName = 'MenubarSeparator';

export {
  Menubar,
  MenubarMenu,
  MenubarTrigger,
  MenubarContent,
  MenubarItem,
  MenubarLabel,
  MenubarSeparator,
};
