import React from 'react';
import { View } from 'react-native';
import { usePathname } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { StatusBar } from 'expo-status-bar';
import { useThemeBridge } from '@thewhileloop/whileui';
import { focusedScreenLayout, useTabBarPosition } from '@thewhileloop/whileui/expo-router';
import { StudioTabBar, ThemeToggle } from '../../tab-bar';

/**
 * The four tabs as routes. Every tab stays mounted once visited, so a search, a filter or a
 * scroll position survives a trip to another tab; back walks the tabs in the order visited.
 */
export default function TabsLayout() {
  const { resolvedTheme, toggleTheme } = useThemeBridge({ initialMode: 'system' });
  const dark = resolvedTheme === 'dark';
  // Studio opens on a dark kiln photograph, so its status bar is light in either theme.
  const overPhoto = usePathname() === '/';
  const tabBarPosition = useTabBarPosition();

  return (
    <View className="flex-1 bg-background">
      <StatusBar style={dark || overPhoto ? 'light' : 'dark'} />
      <Tabs
        screenLayout={focusedScreenLayout}
        backBehavior="history"
        screenOptions={{ headerShown: false, tabBarPosition }}
        tabBar={(props) => <StudioTabBar {...props} />}
      >
        <Tabs.Screen name="index" options={{ title: 'Studio' }} />
        <Tabs.Screen name="firings" options={{ title: 'Firings' }} />
        <Tabs.Screen name="glazes" options={{ title: 'Glazes' }} />
        <Tabs.Screen name="me" options={{ title: 'Me' }} />
      </Tabs>
      <ThemeToggle dark={dark} onToggle={toggleTheme} />
    </View>
  );
}
