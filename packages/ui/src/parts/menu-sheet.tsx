import React, { createContext, useContext, useId, useMemo, useState } from 'react';
import {
  View,
  type GestureResponderEvent,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from 'react-native';
import { Text } from '../components/text';
import { Pressable, type PressableProps } from '../components/pressable';
import { plainTextChildren } from '../lib/node-text';
import { cn } from '../lib/cn';
import { withoutClassOverrides } from '../lib/class-overrides';
import { composeEventHandlers } from '../lib/compose-event-handlers';
import { getFrostedSurface, type FrostedSurfaceProps } from './frosted-surface';
import { useRovingFocus } from '../behavior/roving-focus';
import { OverlayBackdrop } from './overlay-backdrop';
import { OverlayHost } from './overlay-host';
import { shadowStyle, surfaceRadius, touchHitSlop, typographyStyle } from '../lib/recipes';
import { useThemeColors } from '../lib/theme-colors';
import { useVisualTokens } from '../lib/visual-tokens';

/**
 * The one menu behind DropdownMenu, ContextMenu and Menubar, which differ only in what
 * opens them. It rises as a sheet from the bottom edge on every platform.
 */

interface MenuSheetContextValue {
  open: boolean;
  setOpen: (open: boolean) => void;
  /** The trigger renders with this `nativeID`, and the sheet is named by it. */
  triggerId?: string;
}

const MenuSheetContext = createContext<MenuSheetContextValue>({
  open: false,
  setOpen: () => {},
});

export function MenuSheetRoot({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const triggerId = useId();
  const value = useMemo(() => ({ open, setOpen, triggerId }), [open, triggerId]);
  return <MenuSheetContext.Provider value={value}>{children}</MenuSheetContext.Provider>;
}

export function useMenuSheet() {
  return useContext(MenuSheetContext);
}

export interface MenuSheetContentProps extends ViewProps, FrostedSurfaceProps {
  className?: string;
  /**
   * The menu's accessible name. Without it the menu is named by its trigger, unless the
   * trigger was given its own `nativeID`.
   */
  label?: string;
}

const ITEM_SELECTOR = '[role="menuitem"]:not([aria-disabled="true"])';

export function MenuSheetContent({
  className,
  children,
  frosted = false,
  blurIntensity,
  blurTintToken,
  label,
  style,
  ...props
}: MenuSheetContentProps) {
  const { open, setOpen, triggerId } = useMenuSheet();
  const visual = useVisualTokens();
  const colors = useThemeColors();
  const frostedSurface = getFrostedSurface(visual, colors, {
    frosted,
    blurIntensity,
    blurTintToken,
    defaultTintToken: 'popover',
    defaultBlurPreset: 'medium',
  });
  const radius = surfaceRadius(visual, 'lg');
  const edge = visual.borderWidthHairline;
  const contentStyle: StyleProp<ViewStyle> = [
    withoutClassOverrides(
      {
        borderTopLeftRadius: radius,
        borderTopRightRadius: radius,
        borderTopWidth: edge,
        borderLeftWidth: edge,
        borderRightWidth: edge,
      },
      className
    ),
    shadowStyle(visual, colors, 'md'),
    frostedSurface.surfaceStyle,
    style,
  ];

  // The WAI-ARIA menu pattern on web: focus starts on the first item, and the arrow keys,
  // Home and End move between items. The Modal restores focus to the trigger on close.
  const { ref: panel, focusFirst, keyboardProps } = useRovingFocus(ITEM_SELECTOR, 'vertical');

  return (
    <OverlayHost
      open={open}
      label={label}
      labelledBy={triggerId}
      animationType="slide"
      onRequestClose={() => setOpen(false)}
      onShow={focusFirst}
    >
      <View className="flex-1 justify-end">
        <OverlayBackdrop onDismiss={() => setOpen(false)} />
        <View
          ref={panel}
          role="menu"
          className={cn(
            'w-full border-border p-2 pb-8 relative overflow-hidden',
            frosted ? 'bg-transparent' : 'bg-popover',
            className
          )}
          style={contentStyle}
          {...keyboardProps}
          {...props}
        >
          {frostedSurface.overlay}
          {children}
        </View>
      </View>
    </OverlayHost>
  );
}

export interface MenuSheetItemProps extends PressableProps {
  className?: string;
}

export function MenuSheetItem({
  className,
  style,
  onPress,
  children,
  ...props
}: MenuSheetItemProps) {
  const { setOpen } = useMenuSheet();

  const visual = useVisualTokens();
  const tokenStyle = withoutClassOverrides<ViewStyle>(
    {
      borderRadius: visual.radiusSm,
      minHeight: visual.touchTargetMinSize,
      paddingHorizontal: visual.controlPaddingXSm,
      paddingVertical: visual.controlPaddingYSm,
    },
    className
  );
  return (
    <Pressable
      role="menuitem"
      focusIndicator="inset"
      className={cn('flex flex-row items-center active:bg-state-pressed', className)}
      style={(state) => [tokenStyle, typeof style === 'function' ? style(state) : style]}
      hitSlop={touchHitSlop(visual.touchTargetMinSize)}
      {...props}
      // After the spread, so the menu always closes; a caller keeps it open with
      // `event.preventDefault()`.
      onPress={composeEventHandlers<GestureResponderEvent>(onPress ?? undefined, () =>
        setOpen(false)
      )}
    >
      {typeof children !== 'function' && plainTextChildren(children) !== undefined ? (
        <Text className="text-foreground" style={typographyStyle(visual, 'label')}>
          {children}
        </Text>
      ) : (
        children
      )}
    </Pressable>
  );
}

export interface MenuSheetLabelProps extends ViewProps {
  className?: string;
  children?: React.ReactNode;
}

export function MenuSheetLabel({ className, children, ...props }: MenuSheetLabelProps) {
  const visual = useVisualTokens();
  return (
    <View className={cn('px-2 py-1.5', className)} {...props}>
      {plainTextChildren(children) !== undefined ? (
        <Text
          // A section label is a heading, so rotor navigation can find it.
          accessibilityRole="header"
          className="font-semibold text-foreground"
          style={typographyStyle(visual, 'label')}
        >
          {children}
        </Text>
      ) : (
        children
      )}
    </View>
  );
}

export interface MenuSheetSeparatorProps extends ViewProps {
  className?: string;
}

export function MenuSheetSeparator({ className, style, ...props }: MenuSheetSeparatorProps) {
  const visual = useVisualTokens();
  return (
    <View
      className={cn('-mx-1 my-1 bg-border', className)}
      style={[withoutClassOverrides({ height: visual.borderWidthHairline }, className), style]}
      {...props}
    />
  );
}
