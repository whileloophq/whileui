import React from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Feather } from '@expo/vector-icons';
import {
  Container,
  FloatingBottomNav,
  type NavIconState,
  SideNav,
  Toggle,
  useIconColors,
  useNavLayout,
} from '@thewhileloop/whileui';
import { tabsFromRouter } from '@thewhileloop/whileui/expo-router';
import type { IconName } from './ui';

/** Each tab route's icon, by route name. */
const TAB_ICONS: Record<string, IconName> = {
  index: 'sun',
  firings: 'thermometer',
  glazes: 'droplet',
  me: 'user',
};

/**
 * The router's tab bar drawn as WhileUI's frosted floating nav. A press goes through the
 * navigator, so each tab is a real route: the URL, browser history and Android back follow.
 * A wide window gets the same places as a rail down the left instead.
 */
export function StudioTabBar(props: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const layout = useNavLayout();
  const { tabs, value, onValueChange } = tabsFromRouter(props);

  const items = tabs.map((tab) => ({
    key: tab.name,
    label: tab.title,
    icon: ({ color }: NavIconState) => (
      <Feather name={TAB_ICONS[tab.name] ?? 'circle'} size={18} color={color} />
    ),
  }));

  if (layout === 'rail') {
    return <SideNav safeArea items={items} value={value} onValueChange={onValueChange} />;
  }
  return (
    <View
      pointerEvents="box-none"
      className="absolute inset-x-0 px-5"
      style={{ bottom: Math.max(insets.bottom, 16) }}
    >
      <Container size="sm" pointerEvents="box-none" className="items-center">
        <FloatingBottomNav
          frosted
          className="w-full web:max-w-md"
          items={items}
          value={value}
          onValueChange={onValueChange}
        />
      </Container>
    </View>
  );
}

/** Day and night, over every tab, aligned to the page column's top-right corner. */
export function ThemeToggle({ dark, onToggle }: { dark: boolean; onToggle: () => void }) {
  const insets = useSafeAreaInsets();
  const colors = useIconColors();
  return (
    <View pointerEvents="box-none" className="absolute inset-x-0 top-0">
      <Container size="sm" pointerEvents="box-none" className="items-end px-5">
        {/* A toggle, pressed at night: one name, and its state is heard. */}
        <Toggle
          accessibilityLabel="Night"
          pressed={dark}
          onPressedChange={onToggle}
          size="icon"
          style={{ marginTop: insets.top + 10 }}
          className="h-11 w-11 rounded-full border border-border bg-background/80 active:opacity-70"
        >
          <Feather name={dark ? 'sun' : 'moon'} size={18} color={colors.foreground} />
        </Toggle>
      </Container>
    </View>
  );
}
