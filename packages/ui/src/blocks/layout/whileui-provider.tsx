// class-overrides: none -- a provider; it draws nothing of its own.
import React, { useContext, useMemo } from 'react';
import { useUniwind } from 'uniwind';
import {
  initialWindowMetrics,
  SafeAreaInsetsContext,
  SafeAreaProvider,
} from 'react-native-safe-area-context';
import { ToastContainer, ToastProvider, type ToastContainerProps } from '../../components/toast';
import { FontProvider, type FontFamilyMap } from '../../lib/font-context';
import { MotionProvider, type MotionMode } from '../../lib/motion-policy';
import { PortalHost } from '../../lib/portal';
import { useReadThemeColors } from '../../lib/theme-colors';
import { ThemeTokenContext } from '../../lib/theme-token-context';
import { useReadVisualTokens } from '../../lib/visual-tokens';

export interface WhileUIProviderProps {
  /**
   * The app: its own providers and its navigator. A provider that content in a portal
   * reads, such as a query client, goes outside `WhileUIProvider` instead, so that a
   * `Select` or `Popover` drawn in the portal host can read it too.
   */
  children: React.ReactNode;
  /**
   * The font family registered for each weight class, as `FontProvider` takes it. Leave
   * it out to use the platform's font.
   */
  fonts?: FontFamilyMap;
  /** How much the interface moves, as `MotionProvider` takes it. @default 'system' */
  motion?: MotionMode;
  /** Props for the `ToastContainer` it renders, such as `position`. */
  toast?: ToastContainerProps;
  /**
   * Share theme token reads across the app for faster web renders. Set `false` if the tree
   * overrides tokens inside a theme with Uniwind `ScopedVariables`. @default true
   */
  shareThemeTokens?: boolean;
}

function SharedThemeTokens({ children }: { children: React.ReactNode }) {
  const { theme } = useUniwind();
  const colors = useReadThemeColors(theme);
  const visual = useReadVisualTokens();
  const tokens = useMemo(() => ({ theme, colors, visual }), [theme, colors, visual]);
  return <ThemeTokenContext.Provider value={tokens}>{children}</ThemeTokenContext.Provider>;
}

/**
 * The root every WhileUI app sets up: fonts, the motion policy, toasts with their
 * container, and the host that portalled content draws in, in the order they need. Wrap
 * the app's navigator in it once. It brings a safe-area provider when none is above it,
 * as in an app without Expo Router.
 */
export function WhileUIProvider({
  children,
  fonts,
  motion,
  toast,
  shareThemeTokens = true,
}: WhileUIProviderProps) {
  const safeArea = useContext(SafeAreaInsetsContext);
  const themed = (
    <MotionProvider mode={motion}>
      <ToastProvider>
        {children}
        <ToastContainer {...toast} />
        <PortalHost />
      </ToastProvider>
    </MotionProvider>
  );
  const content = fonts ? <FontProvider value={fonts}>{themed}</FontProvider> : themed;
  const tree = shareThemeTokens ? <SharedThemeTokens>{content}</SharedThemeTokens> : content;
  return safeArea ? (
    tree
  ) : (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>{tree}</SafeAreaProvider>
  );
}
