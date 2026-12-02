import React, { useEffect, useMemo } from 'react';
import { Platform } from 'react-native';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Slot, ThemeProvider, type Theme } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { BlurView } from 'expo-blur';
import { registerFrostedBlurView, useThemeColors, WhileUIProvider } from '@thewhileloop/whileui';
import { installAgentBridge } from '@thewhileloop/whileui/agent';
import { useUniwind } from 'uniwind';
import '../global.css';
import { fontMap, fonts } from '../fonts';
import { StudioProvider } from '../studio-state';

// Keep the native splash up until the fonts are in, so the app never opens on a blank
// screen or a flash of the system font.
void SplashScreen.preventAutoHideAsync();

// Lets an agent read and operate this app in development, through
// `@thewhileloop/whileui/agent`; `bun run agent` reaches it on a phone.
if (__DEV__) installAgentBridge();
// Real blur behind the glass nav on iOS and Android; the web blurs with CSS.
if (Platform.OS !== 'web') registerFrostedBlurView(BlurView);

/** The navigator's own surfaces (scene backgrounds, any header) take the WhileUI theme. */
function useNavigationTheme(): Theme {
  const { theme } = useUniwind();
  const colors = useThemeColors();
  return useMemo(() => {
    const base = theme === 'dark' ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        primary: colors.primary,
        background: colors.background,
        card: colors.card,
        text: colors.foreground,
        border: colors.border,
        notification: colors.destructive,
      },
    };
  }, [theme, colors]);
}

// expo-router's root already provides the one SafeAreaProvider; another here would
// measure the insets a second time.
export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(fonts);
  const navigationTheme = useNavigationTheme();

  useEffect(() => {
    if (fontsLoaded || fontError) void SplashScreen.hideAsync();
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <ThemeProvider value={navigationTheme}>
      <WhileUIProvider fonts={fontMap}>
        <StudioProvider>
          <Slot />
        </StudioProvider>
      </WhileUIProvider>
    </ThemeProvider>
  );
}
