import { useWindowDimensions } from 'react-native';

/**
 * The width at which an app's navigation moves from a bottom bar to a side rail, as tablets
 * in landscape and desktops lay one out.
 */
export const NAV_RAIL_BREAKPOINT = 1024;

export type NavLayout = 'bar' | 'rail';

/**
 * Which navigation the window has room for: `bar` below the breakpoint, `rail` at or above
 * it. Draw your bar or `SideNav` from it; the navigator's `tabBarPosition` comes from the
 * same answer (`useTabBarPosition` in the expo-router entry).
 */
export function useNavLayout(breakpoint: number = NAV_RAIL_BREAKPOINT): NavLayout {
  const { width } = useWindowDimensions();
  return width >= breakpoint ? 'rail' : 'bar';
}
