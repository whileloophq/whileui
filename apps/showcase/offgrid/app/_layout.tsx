import '../global.css';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { useFonts } from 'expo-font';
import { Slot, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { Uniwind } from 'uniwind';
import { WhileUIProvider } from '@thewhileloop/whileui';
import { installAgentBridge } from '@thewhileloop/whileui/agent';
import { focusedScreenLayout } from '@thewhileloop/whileui/expo-router';
import { FONT_FILES, FONT_MAP } from '../src/fonts';
import { C } from '../src/palette';
import { PanelsProvider } from '../src/panels';
import { StoreProvider } from '../src/store';

// OFFGRID has one look, dark: lock it so a visitor's system setting cannot flip the overlays.
Uniwind.setTheme('dark');

// The native splash stays up until the fonts are in, so the first frame is the shop, set in
// its own type, rather than a blank screen. A rejection only means there is no splash to hold.
SplashScreen.preventAutoHideAsync().catch(() => {});

// Lets an agent read and operate this app in development, through
// `@thewhileloop/whileui/agent`; `bun run agent` reaches it on a phone.
if (__DEV__) installAgentBridge();

const web = Platform.OS === 'web';

/**
 * On the web the document scrolls, so the page is as long as its content. That is also why
 * the web renders the focused route alone (`Slot`): the stack's screens sit in absolutely
 * placed boxes one window tall, which leaves the document nothing to scroll. The browser's
 * history is the stack there; iOS and Android get the native one.
 */
function useDocumentScroll() {
  useEffect(() => {
    if (!web || typeof document === 'undefined') return;
    const style = document.createElement('style');
    style.textContent = `html,body{height:auto;min-height:100%;overflow-x:hidden;overflow-y:auto;background:${C.asphalt}}#root{height:auto;min-height:100vh;display:flex;flex-direction:column}`;
    document.head.appendChild(style);
    return () => style.remove();
  }, []);
}

export default function RootLayout() {
  const [loaded, error] = useFonts(FONT_FILES);
  useDocumentScroll();
  // Go on when a font fails too: a missing face must not leave the app on its splash.
  const ready = loaded || Boolean(error);
  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);
  if (!ready) return null;

  // expo-router's root already provides the one SafeAreaProvider the screens read.
  return (
    <WhileUIProvider fonts={FONT_MAP ?? undefined}>
      <StatusBar style="light" />
      <StoreProvider>
        <PanelsProvider>
          {web ? (
            <Slot />
          ) : (
            <Stack
              screenLayout={focusedScreenLayout}
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: C.asphalt },
              }}
            />
          )}
        </PanelsProvider>
      </StoreProvider>
    </WhileUIProvider>
  );
}
