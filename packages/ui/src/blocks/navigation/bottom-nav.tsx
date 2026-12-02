import { View, type ViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Pressable, type PressableProps } from '../../components/pressable';
import { Text } from '../../components/text';
import { withoutClassOverrides } from '../../lib/class-overrides';
import { cn } from '../../lib/cn';
import { useReportBottomChrome } from '../../lib/bottom-chrome';
import { useNavSelection } from './nav-selection';
import { useThemeColors } from '../../lib/theme-colors';
import { useVisualTokens } from '../../lib/visual-tokens';
import { typographyStyle } from '../../lib/recipes';
import { badgeText, navItemName } from './nav-badge';
import { renderNavIcon, type NavIcon } from './nav-icon';

/** Above and below each item's icon and label; it is also the tab's touch target. */
const ITEM_PADDING_Y = 8;
/** The bar's own, around the items. */
const BAR_PADDING_Y = 4;
/** The middle action's circle: larger than a tab's icon, still inside the bar. */
const ACTION_SIZE = 52;

export interface BottomNavItem {
  key: string;
  label: string;
  /** A function receives the tab's colour; see `NavIcon`. */
  icon: NavIcon;
  /** A count drawn on the icon; nothing at 0, `99+` above 99. */
  badge?: number;
  /** Finds the tab in UI tests, such as a Maestro flow's `id`. */
  testID?: string;
}

/** A bar's one main action, such as logging an expense. */
export interface BottomNavAction {
  /** Names the button for screen readers and agents. */
  label: string;
  /**
   * The words a `SideNav` shows when `label` is longer than its button holds, such as
   * "Log an expense" for "Log an expense or money in". Keep them the start of `label`, so
   * what a screen reader names still contains what is seen. @default label
   */
  shortLabel?: string;
  /** A function receives the colour on the action's fill; see `NavIcon`. */
  icon: NavIcon;
  onPress: () => void;
  testID?: string;
}

export interface BottomNavProps extends ViewProps {
  items: BottomNavItem[];
  /** Key of the selected item. */
  value: string;
  /** Called with the key of the item the user chose. */
  onValueChange: (key: string) => void;
  /**
   * Pads the bar for the home indicator, for a bar at the foot of the screen with nothing
   * under it, such as expo-router's `tabBar`. Leave it off inside `AppShell`, whose safe
   * area pads it already. @default false
   */
  safeArea?: boolean;
  /**
   * The app's main action, drawn as a circle in the middle of the bar, so it never covers
   * the screen as a floating button does. A button beside the tabs, not one of them; give
   * the bar an even number of items so it sits between two halves.
   */
  action?: BottomNavAction;
}

export interface BottomNavItemProps extends Omit<PressableProps, 'children'> {
  item: BottomNavItem;
  isActive: boolean;
}

function BottomNavItemComponent({
  item,
  isActive,
  className,
  style: styleProp,
  ...props
}: BottomNavItemProps) {
  const { label, icon, badge } = item;
  const visual = useVisualTokens();
  const colors = useThemeColors();
  const color = isActive ? colors.primary : colors.mutedForeground;

  return (
    <Pressable
      feedback="default"
      focusIndicator="inset"
      // Capped and centred on a wide screen, as a tablet's own bar is; a phone's tabs are
      // narrower than the cap, so nothing changes there.
      className={cn('max-w-32 flex-1 flex-col-reverse items-center justify-center', className)}
      style={(state) => [
        { paddingVertical: ITEM_PADDING_Y },
        typeof styleProp === 'function' ? styleProp(state) : styleProp,
      ]}
      testID={item.testID}
      {...props}
      // Named here rather than from the children, and after the selection's own name, so
      // the badge is heard: iOS built "3, Home" from the children, badge first, and on
      // device the active tab also exposed its icon glyph on its own.
      aria-label={navItemName(label, badge)}
    >
      {/* Label first in the document, drawn below the icon by `flex-col-reverse`: the
          visible text then reads "Inbox 12", matching the name, where "12 Inbox" failed
          WCAG 2.5.3 (label in name). */}
      <Text
        className={cn('mt-1 font-medium', isActive ? 'text-primary' : 'text-muted-foreground')}
        style={typographyStyle(visual, 'caption')}
      >
        {label}
      </Text>
      {/* State is colour alone, as the label shows it. The icon was once dimmed to 54%,
          which took the badge inside it below contrast and the icon below 3:1. */}
      <View aria-hidden className="relative">
        <View>{renderNavIcon(icon, { active: isActive, color })}</View>
        {badge !== undefined && badge > 0 && <NavBadge count={badge} />}
      </View>
    </Pressable>
  );
}

/**
 * A count on a tab's icon. Its left half overlaps the icon's top-right corner and a longer
 * count grows to the right, away from the icon. The anchor is a zero-size view on that
 * corner, so the badge needs no percentage offset, which resolved differently on iOS.
 * The line box is the pill's height, so the digits sit in its centre whatever the font's
 * own metrics.
 */
function NavBadge({ count }: { count: number }) {
  const visual = useVisualTokens();
  const fontSize = visual.bottomNavBadgeFontSize;
  const size = fontSize + 6;
  return (
    <View className="absolute right-0 top-0">
      <View
        className="absolute items-center justify-center rounded-full bg-destructive"
        style={{
          left: -size / 2,
          top: -size / 2,
          height: size,
          minWidth: size,
          paddingHorizontal: size / 4,
        }}
      >
        <Text
          className="font-semibold text-destructive-foreground"
          style={{
            fontSize,
            lineHeight: size,
            textAlign: 'center',
            includeFontPadding: false,
            fontVariant: ['tabular-nums'],
          }}
        >
          {badgeText(count)}
        </Text>
      </View>
    </View>
  );
}

export function BottomNav({
  items,
  value,
  onValueChange,
  safeArea = false,
  action,
  className,
  style,
  onLayout,
  ...props
}: BottomNavProps) {
  const insets = useSafeAreaInsets();
  // Along the bottom edge, toasts sit above it.
  const { ref: chromeRef, onLayout: onChromeLayout } = useReportBottomChrome(onLayout);
  const colors = useThemeColors();
  const selection = useNavSelection({
    items,
    value,
    onValueChange,
    label: props['aria-label'] ?? props.accessibilityLabel,
  });
  // The home indicator's strip is empty already, so it is the space under the labels, as
  // on the system's own bar. Adding it under the item's own padding left a gap that read
  // as a bar cut short.
  const paddingBottom = safeArea
    ? Math.max(insets.bottom - ITEM_PADDING_Y, BAR_PADDING_Y)
    : BAR_PADDING_Y;
  const barClassName = cn(
    'flex-row justify-center border-t border-border bg-background px-2',
    className
  );
  const barStyle = [
    withoutClassOverrides({ paddingTop: BAR_PADDING_Y, paddingBottom }, className),
    style,
  ];
  const tabs = items.map((item) => (
    <BottomNavItemComponent
      key={item.key}
      {...selection.getItemProps(item.key)}
      item={item}
      isActive={value === item.key}
    />
  ));

  if (!action) {
    return (
      <View
        // The items below are `tab`s, and ARIA requires a `tablist` parent for that role.
        // One Tab stop, the active tab; the arrow keys move between them.
        {...selection.getGroupProps()}
        className={barClassName}
        style={barStyle}
        {...props}
        ref={chromeRef}
        onLayout={onChromeLayout}
      >
        {tabs}
      </View>
    );
  }

  const middle = Math.floor(items.length / 2);
  return (
    <View ref={chromeRef} onLayout={onChromeLayout} className={barClassName} style={barStyle}>
      {/* The tabs keep their own `tablist`, which may hold tabs only; the action is drawn
          over the space left between its two halves. */}
      <View {...selection.getGroupProps()} className="flex-1 flex-row justify-center" {...props}>
        {tabs.slice(0, middle)}
        <View aria-hidden style={{ width: ACTION_SIZE + 16 }} />
        {tabs.slice(middle)}
      </View>
      <View
        pointerEvents="box-none"
        className="absolute inset-x-0 items-center justify-center"
        style={{ top: BAR_PADDING_Y, bottom: paddingBottom }}
      >
        <Pressable
          aria-label={action.label}
          onPress={action.onPress}
          testID={action.testID}
          className="items-center justify-center rounded-full bg-primary active:scale-95"
          style={{ width: ACTION_SIZE, height: ACTION_SIZE }}
        >
          {renderNavIcon(action.icon, { active: true, color: colors.primaryForeground })}
        </Pressable>
      </View>
    </View>
  );
}
