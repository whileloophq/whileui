import React, { useEffect, useState } from 'react';
import { LogBox, Platform, StatusBar, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import MaskedView from '@react-native-masked-view/masked-view';
import { BlurView } from 'expo-blur';
import { useFonts } from 'expo-font';
import * as ExpoSplashScreen from 'expo-splash-screen';
import { KeyboardDockScreen } from './keyboard-dock-screen';
import { FabScreen } from './fab-screen';
import {
  cn,
  DrawerMenu,
  type DrawerMenuProps,
  KeyboardAwareScrollView,
  MotionProvider,
  PortalHost,
  registerEdgeFadeMask,
  registerFrostedBlurView,
  Text,
  ToastContainer,
  ToastProvider,
  useIconColors,
} from '@thewhileloop/whileui';
import { installAgentBridge } from '@thewhileloop/whileui/agent';
import './global.css';
import { BrandMark, Wordmark } from './shell/brand';
import { type CategoryKey, categories, createShowcaseDrawerSections } from './shell/categories';
import { CategoryNav } from './shell/category-nav';
import { useLayout } from './shell/layout';
import { type ChromeAction, useLookShell } from './shell/shells';
import { CatalogThemeProvider, useCatalogTheme } from './shell/theme';
import { ThemePicker } from './shell/theme-picker';
import { THEME_FONTS } from './themes/fonts';
import { triggerHaptic } from './ui';
// One file per category, in the order the catalog lists them.
import { PrimitivesTab } from './tabs/primitives';
import { ControlsTab } from './tabs/controls';
import { OverlaysTab } from './tabs/overlays';
import { FormsBlocksTab } from './tabs/forms';
import { AuthBlocksTab } from './tabs/auth';
import { NavigationBlocksTab } from './tabs/navigation';
import { LayoutBlocksTab } from './tabs/layout';
import { ChatBlocksTab } from './tabs/chat';
import { ProfileBlocksTab } from './tabs/profile';
import { ListsBlocksTab } from './tabs/lists';
import { CommerceBlocksTab } from './tabs/commerce';

// The native splash is the only one: it stays up until the first look's fonts are in, and
// the catalog's first frame replaces it.
void ExpoSplashScreen.preventAutoHideAsync();

// Real blur behind glass on iOS and Android. The web keeps the library's CSS backdrop blur,
// which takes the theme's saturation; expo-blur's web view does not.
if (Platform.OS !== 'web') registerFrostedBlurView(BlurView);
// Scrolling rows fade themselves over every look's backdrop: paint, glass, flowers. The web
// fades them with CSS and needs no mask.
if (Platform.OS !== 'web') registerEdgeFadeMask(MaskedView);

// Lets an agent read and operate the controls built on WhileUI's behaviors. Development
// only; the browser suite's export opts in with EXPO_PUBLIC_AGENT_BRIDGE.
if (__DEV__ || process.env.EXPO_PUBLIC_AGENT_BRIDGE === '1') installAgentBridge();

// The Layout screen's error-boundary demo throws on purpose; a debug build would cover the
// boundary's fallback with React Native's red error screen. Only that one message is hidden.
LogBox.ignoreLogs(['The October report could not be read.']);

export default function App() {
  // The default look's fonts load before the first paint; another look loads its own
  // the first time it is chosen.
  const [fontsLoaded, fontError] = useFonts(THEME_FONTS.paper.sources);

  useEffect(() => {
    if (fontsLoaded || fontError) {
      void ExpoSplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <CatalogThemeProvider>
        <MotionProvider>
          <ToastProvider>
            <AppContent />
            <PortalHost />
          </ToastProvider>
        </MotionProvider>
      </CatalogThemeProvider>
    </SafeAreaProvider>
  );
}

type ShowcaseDemoScreen = 'keyboard' | 'fab' | null;

function ShowcaseCategoryContent({
  activeKey,
  onOpenKeyboardScreen,
  onOpenFabScreen,
}: {
  activeKey: CategoryKey;
  onOpenKeyboardScreen: () => void;
  onOpenFabScreen: () => void;
}) {
  const { mode, setMode } = useCatalogTheme();
  const content: Partial<Record<CategoryKey, React.ReactNode>> = {
    primitives: <PrimitivesTab themeMode={mode} onThemeModeChange={setMode} />,
    controls: <ControlsTab onOpenFabScreen={onOpenFabScreen} />,
    overlays: <OverlaysTab />,
    forms: <FormsBlocksTab />,
    auth: <AuthBlocksTab />,
    navigation: <NavigationBlocksTab />,
    layout: <LayoutBlocksTab onOpenKeyboardScreen={onOpenKeyboardScreen} />,
    profile: <ProfileBlocksTab />,
    lists: <ListsBlocksTab />,
    commerce: <CommerceBlocksTab />,
  };
  return content[activeKey] ?? content.primitives;
}

/** The drawer every screen of the catalog shares: the mark, the version and the categories. */
function CatalogDrawer(
  props: Pick<DrawerMenuProps, 'open' | 'onOpenChange' | 'sections' | 'value' | 'onValueChange'>
) {
  return (
    <DrawerMenu
      {...props}
      header={
        <View className="flex-row items-center gap-3">
          <BrandMark />
          <View>
            <Wordmark />
            <Text className="mt-0.5 text-xs text-muted-foreground">
              React Native, Expo and the web
            </Text>
          </View>
        </View>
      }
      footer={
        <Text className="text-center text-xs text-muted-foreground">
          Every screen here is built only from the library.
        </Text>
      }
    />
  );
}

function AppContent() {
  const insets = useSafeAreaInsets();
  const { wide } = useLayout();
  const { mode, scheme, cycleMode } = useCatalogTheme();
  const shell = useLookShell();
  const [activeTab, setActiveTab] = useState<CategoryKey>('primitives');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [demoScreen, setDemoScreen] = useState<ShowcaseDemoScreen>(null);
  const colors = useIconColors();
  const statusBar = <StatusBar barStyle={scheme === 'light' ? 'dark-content' : 'light-content'} />;
  const category = categories.find((item) => item.key === activeTab) ?? categories[0];

  const actions: ChromeAction[] = [
    {
      label: 'Open menu',
      icon: 'menu',
      testID: 'open-menu-test',
      onPress: () => {
        triggerHaptic('light');
        setDrawerOpen(true);
      },
    },
    {
      label: 'Change theme',
      icon: mode === 'system' ? 'monitor' : scheme === 'light' ? 'moon' : 'sun',
      onPress: () => {
        triggerHaptic('medium');
        cycleMode();
      },
    },
    {
      label: 'Choose a look',
      icon: 'aperture',
      testID: 'choose-look-test',
      onPress: () => {
        triggerHaptic('light');
        setPickerOpen(true);
      },
    },
  ];

  const selectCategory = (key: CategoryKey) => {
    triggerHaptic('selection');
    setActiveTab(key);
    setDrawerOpen(false);
  };

  return (
    <View style={{ flex: 1 }} className="bg-background">
      {shell.Backdrop ? <shell.Backdrop /> : null}
      {statusBar}
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'left', 'right']}>
        {/* The chrome: the wordmark, then its buttons, first in document order so Tab
              reaches them in the order they are drawn, before the categories. */}
        <shell.Chrome wide={wide} actions={actions} />

        <View className="flex-1 flex-row">
          {wide ? (
            <View className={cn('w-60', shell.railClassName)}>
              <shell.NavFrame rail>
                <CategoryNav
                  activeKey={activeTab}
                  onSelect={selectCategory}
                  orientation="vertical"
                  skin={shell.nav}
                />
              </shell.NavFrame>
            </View>
          ) : null}

          <View className="flex-1">
            {wide ? null : (
              <shell.NavFrame rail={false}>
                <CategoryNav
                  activeKey={activeTab}
                  onSelect={selectCategory}
                  orientation="horizontal"
                  skin={shell.nav}
                />
              </shell.NavFrame>
            )}

            {activeTab === 'chat' ? (
              // A conversation fills the page and scrolls itself, its composer at the foot.
              <ChatBlocksTab wide={wide} />
            ) : (
              /* Every tab has text fields, so the tab scrolls a focused one above the
                  keyboard. A plain ScrollView left them under it. */
              <KeyboardAwareScrollView
                key={activeTab}
                className="bg-transparent"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ flexGrow: 1 }}
              >
                <View
                  // Two sections to a row on a wide screen (`Sections`), so the column can be wide.
                  className={wide ? 'w-full max-w-[1240px]' : undefined}
                  style={{
                    paddingBottom: Math.max(40, insets.bottom + 24),
                    paddingHorizontal: wide ? 48 : 20,
                    flexGrow: 1,
                  }}
                >
                  <shell.Cover category={category} wide={wide} />
                  <ShowcaseCategoryContent
                    activeKey={activeTab}
                    onOpenKeyboardScreen={() => setDemoScreen('keyboard')}
                    onOpenFabScreen={() => setDemoScreen('fab')}
                  />
                  {shell.footer ? (
                    <Text className="mt-6 text-sm text-foreground/60">{shell.footer}</Text>
                  ) : null}
                </View>
              </KeyboardAwareScrollView>
            )}
          </View>
        </View>
      </SafeAreaView>
      {shell.Overlay ? <shell.Overlay /> : null}
      <ToastContainer />

      <CatalogDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        sections={createShowcaseDrawerSections(activeTab, colors)}
        value={activeTab}
        onValueChange={(key) => selectCategory(key as CategoryKey)}
      />
      <ThemePicker open={pickerOpen} onOpenChange={setPickerOpen} />
      {demoScreen === 'keyboard' ? (
        <View style={[StyleSheet.absoluteFill, { zIndex: 20 }]} className="bg-background">
          <KeyboardDockScreen onClose={() => setDemoScreen(null)} />
        </View>
      ) : null}
      {demoScreen === 'fab' ? (
        <View style={[StyleSheet.absoluteFill, { zIndex: 20 }]} className="bg-background">
          <FabScreen onClose={() => setDemoScreen(null)} />
        </View>
      ) : null}
    </View>
  );
}
