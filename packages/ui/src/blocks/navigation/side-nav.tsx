import React from 'react';
import { View, type ViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Pressable } from '../../components/pressable';
import { Text } from '../../components/text';
import { withoutClassOverrides } from '../../lib/class-overrides';
import { cn } from '../../lib/cn';
import { touchHitSlop, typographyStyle } from '../../lib/recipes';
import { useThemeColors } from '../../lib/theme-colors';
import { useVisualTokens } from '../../lib/visual-tokens';
import type { BottomNavAction, BottomNavItem } from './bottom-nav';
import { CountPill, navItemName } from './nav-badge';
import { renderNavIcon } from './nav-icon';
import { navLandmark, useNavSelection } from './nav-selection';

/**
 * The rail's arrow keys run up and down. React Native Web emits `aria-orientation`; React
 * Native's types do not list it, and the native platforms ignore it.
 */
const VERTICAL = { 'aria-orientation': 'vertical' } as const;

/** The rail's width: a label and an icon at the preset's sizes, with room for a badge. */
const RAIL_WIDTH = 256;

export interface SideNavProps extends ViewProps {
  /** Names the navigation group for assistive technology and agent actions. */
  'aria-label'?: string;
  /** The same items a `BottomNav` takes, so one list draws both. */
  items: BottomNavItem[];
  /** Key of the selected item. */
  value: string;
  /** Called with the key of the item the user chose. */
  onValueChange: (key: string) => void;
  /** The app's main action, drawn as a full button above the places; its `label` is its text. */
  action?: BottomNavAction;
  /** Above everything else, such as the app's mark and name. */
  header?: React.ReactNode;
  /**
   * Pads the rail for the status bar and a landscape notch, for a rail at the screen's
   * edge such as expo-router's `tabBar`. @default false
   */
  safeArea?: boolean;
  className?: string;
}

/**
 * An app's places down the left edge, for a window wide enough to spare it: the desktop
 * and tablet form of `BottomNav`, with the same items, value, main action and agent
 * control, so an agent's steps work at any width. Pick one with `useNavLayout()`.
 */
export function SideNav({
  items,
  value,
  onValueChange,
  action,
  header,
  safeArea = false,
  className,
  style,
  // The tablist's name; the view around it takes it only as a landmark (`navLandmark`).
  'aria-label': ariaLabel,
  accessibilityLabel,
  ...props
}: SideNavProps) {
  const visual = useVisualTokens();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const selection = useNavSelection({
    items,
    value,
    onValueChange,
    label: ariaLabel ?? accessibilityLabel,
    orientation: 'vertical',
  });
  const rowStyle = {
    minHeight: visual.touchTargetMinSize,
    borderRadius: visual.radiusLg,
    paddingHorizontal: visual.controlPaddingXDefault,
  };

  return (
    <View
      {...navLandmark(ariaLabel ?? accessibilityLabel)}
      className={cn('border-r border-border bg-background py-4', className)}
      style={[
        withoutClassOverrides(
          {
            width: RAIL_WIDTH,
            ...(safeArea ? { paddingTop: insets.top + 16, paddingLeft: insets.left } : null),
          },
          className
        ),
        style,
      ]}
    >
      {header ? <View className="px-5 pb-4">{header}</View> : null}
      {action ? (
        // Beside the places, not one of them: a button outside their `tablist`.
        <Pressable
          aria-label={action.label}
          onPress={action.onPress}
          testID={action.testID}
          className="mx-3 mb-4 flex-row items-center gap-3 rounded-full bg-primary active:opacity-90"
          style={{
            minHeight: visual.controlHeightDefault,
            paddingHorizontal: visual.controlPaddingXDefault,
          }}
        >
          {renderNavIcon(action.icon, { active: true, color: colors.primaryForeground })}
          <Text
            className="flex-1 font-semibold text-primary-foreground"
            style={typographyStyle(visual, 'label')}
            // A long action wraps rather than losing its end.
            numberOfLines={2}
          >
            {action.shortLabel ?? action.label}
          </Text>
        </Pressable>
      ) : null}
      <View {...selection.getGroupProps()} {...VERTICAL} className="gap-1 px-3" {...props}>
        {items.map((item) => {
          const active = item.key === value;
          const color = active ? colors.primary : colors.mutedForeground;
          return (
            <Pressable
              key={item.key}
              {...selection.getItemProps(item.key)}
              feedback="default"
              focusIndicator="inset"
              testID={item.testID}
              className={cn('flex-row items-center gap-3', active && 'bg-primary-soft-subtle')}
              style={rowStyle}
              hitSlop={touchHitSlop(visual.touchTargetMinSize)}
              aria-label={navItemName(item.label, item.badge)}
            >
              <View aria-hidden>{renderNavIcon(item.icon, { active, color })}</View>
              <Text
                className={cn('flex-1 font-medium', active ? 'text-primary' : 'text-foreground')}
                style={typographyStyle(visual, 'body')}
                numberOfLines={1}
              >
                {item.label}
              </Text>
              {item.badge ? <CountPill count={item.badge} /> : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
