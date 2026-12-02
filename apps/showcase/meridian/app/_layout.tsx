import '../global.css';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import MaskedView from '@react-native-masked-view/masked-view';
import { BlurView } from 'expo-blur';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { Uniwind } from 'uniwind';
import {
  registerEdgeFadeMask,
  registerFrostedBlurView,
  useThemeColors,
  WhileUIProvider,
} from '@thewhileloop/whileui';
import { enableAgentControls, installAgentBridge } from '@thewhileloop/whileui/agent';
import { focusedScreenLayout } from '@thewhileloop/whileui/expo-router';
import { FONT_FILES, FONT_MAP } from '../src/fonts';
import { StoreProvider } from '../src/store';

// The native splash stays up until the fonts are in, so the first frame is the trip.
void SplashScreen.preventAutoHideAsync();

// Lets an agent read and operate this app in development, through
// `@thewhileloop/whileui/agent`; `bun run agent` reaches it on a phone.
// The assistant books on screen through the same controls an outside agent reaches, in every
// build, so they register before the first render. The dev bridge adds outside agents.
enableAgentControls();
if (__DEV__) installAgentBridge();
// Meridian has one look, paper: lock it so a system setting cannot flip the overlays.
Uniwind.setTheme('light');
// Real blur behind the glass controls on iOS and Android; the web blurs with CSS.
if (Platform.OS !== 'web') registerFrostedBlurView(BlurView);
// The assistant's suggestion row fades at the edge with more past it; the web uses CSS.
if (Platform.OS !== 'web') registerEdgeFadeMask(MaskedView);

/** The screens, each with its own header; the page colour behind every transition. */
function Screens() {
  const colors = useThemeColors();
  return (
    <Stack
      screenLayout={focusedScreenLayout}
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
    >
      <Stack.Screen name="index" options={{ title: 'Lisbon & Sintra' }} />
      <Stack.Screen name="place/[id]" options={{ title: 'Place' }} />
      <Stack.Screen name="assistant" options={{ title: 'Ask Meridian' }} />
    </Stack>
  );
}

// expo-router wraps the app in its SafeAreaProvider, so this layout adds none of its own.
export default function RootLayout() {
  const [loaded, error] = useFonts(FONT_FILES);
  useEffect(() => {
    if (loaded || error) void SplashScreen.hideAsync();
  }, [loaded, error]);
  // Render on error too: a font that fails to load must not leave the app blank.
  if (!loaded && !error) return null;
  return (
    <WhileUIProvider fonts={FONT_MAP}>
      <StatusBar style="dark" />
      <StoreProvider>
        <Screens />
      </StoreProvider>
    </WhileUIProvider>
  );
}
