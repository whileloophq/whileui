import { View } from 'react-native';
import { Text } from '../../components/text';
import { useVisualTokens } from '../../lib/visual-tokens';

// class-overrides: none -- the pill takes no caller class

/** A count as a navigation badge shows it: `99+` above 99. */
export function badgeText(count: number): string {
  return count > 99 ? '99+' : String(count);
}

/**
 * An item's name with its count, so the badge is heard: "Inbox, 12". Set on the item
 * rather than built from its children, which iOS reads badge first ("12, Inbox").
 */
export function navItemName(label: string, badge?: number): string {
  return badge ? `${label}, ${badgeText(badge)}` : label;
}

/** A count beside an item's label, in a drawer or a rail. The item's name carries it. */
export function CountPill({ count }: { count: number }) {
  const visual = useVisualTokens();
  return (
    <View
      aria-hidden
      className="items-center bg-primary px-2 py-0.5"
      style={{ minWidth: visual.drawerBadgeMinWidth, borderRadius: visual.badgeRadius }}
    >
      <Text
        className="font-semibold text-primary-foreground"
        style={{ fontSize: visual.navItemBadgeFontSize }}
      >
        {badgeText(count)}
      </Text>
    </View>
  );
}
