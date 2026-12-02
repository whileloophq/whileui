import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Tabs, type BottomTabBarProps } from 'expo-router/tabs';
import {
  colorWithOpacity,
  FloatingBottomNav,
  type NavIconState,
  SideNav,
  useNavLayout,
  useThemeColors,
} from '@thewhileloop/whileui';
import {
  focusedScreenLayout,
  tabsFromRouter,
  useTabBarPosition,
} from '@thewhileloop/whileui/expo-router';
import type { IconName } from '../../src/data';

/** Route name, label and icon: the route names are the URL (`/`, `/activity`…). */
const TABS: { name: string; label: string; icon: IconName }[] = [
  { name: 'index', label: 'Home', icon: 'grid' },
  { name: 'activity', label: 'Activity', icon: 'list' },
  { name: 'budgets', label: 'Budgets', icon: 'pie-chart' },
  { name: 'insights', label: 'Insights', icon: 'bar-chart-2' },
];

/**
 * The app's glass nav floating over the page, in place of the navigator's own bar. It is
 * absolutely placed, so the screens run underneath it and fade out behind it. A wide
 * window gets the same places as a rail down the left instead.
 */
function LedgerTabBar(props: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const layout = useNavLayout();
  const { value, onValueChange } = tabsFromRouter(props);
  const items = TABS.map((item) => ({
    key: item.name,
    label: item.label,
    icon: ({ color }: NavIconState) => <Feather name={item.icon} size={18} color={color} />,
  }));

  if (layout === 'rail') {
    return <SideNav safeArea items={items} value={value} onValueChange={onValueChange} />;
  }
  return (
    <>
      {/* Rows fade out under the nav rather than showing round it. */}
      <LinearGradient
        pointerEvents="none"
        colors={[
          colorWithOpacity(colors.background, 0),
          colorWithOpacity(colors.background, 0.92),
          colors.background,
        ]}
        locations={[0, 0.55, 1]}
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: insets.bottom + 110 }}
      />
      <View
        pointerEvents="box-none"
        className="absolute inset-x-0 items-center px-5"
        style={{ bottom: Math.max(insets.bottom, 16) }}
      >
        <FloatingBottomNav
          frosted
          className="w-full web:max-w-md"
          items={items}
          value={value}
          onValueChange={onValueChange}
        />
      </View>
    </>
  );
}

export default function TabsLayout() {
  const tabBarPosition = useTabBarPosition();
  return (
    <Tabs
      screenLayout={focusedScreenLayout}
      tabBar={(props) => <LedgerTabBar {...props} />}
      // Back from a tab returns to the tab before it, as the browser's back does.
      backBehavior="history"
      screenOptions={{ headerShown: false, tabBarPosition }}
    >
      {TABS.map((item) => (
        <Tabs.Screen key={item.name} name={item.name} options={{ title: item.label }} />
      ))}
    </Tabs>
  );
}
