import '../global.css';
import { useEffect, useMemo } from 'react';
import { Platform, View } from 'react-native';
import { useFonts } from 'expo-font';
import MaskedView from '@react-native-masked-view/masked-view';
import { BlurView } from 'expo-blur';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { Uniwind } from 'uniwind';
import {
  registerEdgeFadeMask,
  registerFrostedBlurView,
  useThemeColors,
  WhileUIProvider,
} from '@thewhileloop/whileui';
import { installAgentBridge } from '@thewhileloop/whileui/agent';
import { focusedScreenLayout } from '@thewhileloop/whileui/expo-router';
import { FONT_FILES, FONT_MAP } from '../src/fonts';
import { AddExpenseSheet, BudgetSheet, TransactionSheet } from '../src/sheets';
import { StoreProvider } from '../src/store';

// The native splash stays up until the fonts are in, so the first frame is the real one.
void SplashScreen.preventAutoHideAsync();

// Lets an agent read and operate this app in development, through
// `@thewhileloop/whileui/agent`; `bun run agent` reaches it on a phone.
if (__DEV__) installAgentBridge();
// Ledgerline has one look, dark: lock it so a system setting cannot flip the overlays.
Uniwind.setTheme('dark');
// Real blur behind the glass nav on iOS and Android; the web blurs with CSS.
if (Platform.OS !== 'web') registerFrostedBlurView(BlurView);
// The accounts row fades at the edge with more cards past it; the web uses CSS.
if (Platform.OS !== 'web') registerEdgeFadeMask(MaskedView);

/** The navigator's own surfaces (scene backgrounds, transitions) in the theme's colours. */
function useNavigationTheme() {
  const colors = useThemeColors();
  return useMemo(
    () => ({
      ...DarkTheme,
      colors: {
        ...DarkTheme.colors,
        primary: colors.primary,
        background: colors.background,
        card: colors.card,
        text: colors.foreground,
        border: colors.border,
        notification: colors.destructive,
      },
    }),
    [colors]
  );
}

// expo-router already wraps the tree in the one SafeAreaProvider; a second would only
// measure the same insets again.
export default function RootLayout() {
  const [loaded, error] = useFonts(FONT_FILES);
  // Go on when a font fails too: a missing font must not leave the app on its splash.
  const ready = loaded || error !== null;
  const theme = useNavigationTheme();

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;
  return (
    <ThemeProvider value={theme}>
      <WhileUIProvider fonts={FONT_MAP}>
        <StatusBar style="light" />
        <StoreProvider>
          <View className="flex-1 bg-background">
            <Stack screenLayout={focusedScreenLayout} screenOptions={{ headerShown: false }}>
              <Stack.Screen name="(tabs)" options={{ title: 'Ledgerline' }} />
              <Stack.Screen name="category/[key]" options={{ title: 'Category' }} />
            </Stack>
            <AddExpenseSheet />
            <TransactionSheet />
            <BudgetSheet />
          </View>
        </StoreProvider>
      </WhileUIProvider>
    </ThemeProvider>
  );
}
