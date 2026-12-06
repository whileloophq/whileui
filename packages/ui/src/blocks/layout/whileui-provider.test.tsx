import React from 'react';
import { ScopedTheme, Uniwind, useCSSVariable } from 'uniwind';
import { WHILEUI_DARK_THEME_COLORS, WHILEUI_LIGHT_THEME_COLORS } from '../../core/theme-contract';
import { useThemeColors } from '../../lib/theme-colors';
import { useVisualTokens } from '../../lib/visual-tokens';
import { Portal } from '@rn-primitives/portal';
import { Pressable } from 'react-native';
import { render as renderBare } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { act, fireEvent, render, screen, TEST_METRICS } from '../../test/render';
import { Text } from '../../components/text';
import { useToast } from '../../components/toast';
import { useResolveFontFamily } from '../../lib/font-context';
import { useMotionPolicy } from '../../lib/motion-policy';
import { WhileUIProvider } from './whileui-provider';

// What the native module reports at launch on a device; Jest has no native module.
jest.mock('react-native-safe-area-context', () => ({
  ...jest.requireActual('react-native-safe-area-context'),
  initialWindowMetrics: {
    frame: { x: 0, y: 0, width: 390, height: 844 },
    insets: { top: 47, left: 0, right: 0, bottom: 34 },
  },
}));

/** Reads what the root provides, and raises a toast on press. */
function Probe() {
  const { toast } = useToast();
  const motion = useMotionPolicy();
  const font = useResolveFontFamily('font-normal');
  return (
    <>
      <Text>{`motion ${motion.mode}, font ${font?.style.fontFamily ?? 'system'}`}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Save"
        onPress={() => toast({ title: 'Saved to the shelf' })}
      />
      <Portal name="probe">
        <Text>Drawn in the portal host</Text>
      </Portal>
    </>
  );
}

describe('WhileUIProvider', () => {
  it('gives an app its toasts, motion and portal host from one root', async () => {
    // Bare, not through the test wrapper, which brings a portal host of its own.
    await renderBare(
      <SafeAreaProvider initialMetrics={TEST_METRICS}>
        <WhileUIProvider motion="reduced">
          <Probe />
        </WhileUIProvider>
      </SafeAreaProvider>
    );

    expect(screen.getByText('motion reduced, font system')).toBeOnTheScreen();
    // The app's own safe-area provider is used, not doubled.
    expect(JSON.stringify(screen.toJSON()).match(/RNCSafeAreaProvider/g)).toHaveLength(1);
    expect(screen.getByText('Drawn in the portal host')).toBeOnTheScreen();
    await fireEvent.press(screen.getByLabelText('Save'));
    expect(screen.getByText('Saved to the shelf')).toBeOnTheScreen();
  });

  it("works as an app's only root, with no safe-area provider above it", async () => {
    // The README's App.tsx: nothing above WhileUIProvider. Expo Router brings its own
    // safe-area provider; a plain app does not.
    await renderBare(
      <WhileUIProvider>
        <Probe />
      </WhileUIProvider>
    );

    await fireEvent.press(screen.getByLabelText('Save'));
    expect(screen.getByText('Saved to the shelf')).toBeOnTheScreen();
  });

  it("takes the app's fonts, and passes its options to the toast container", async () => {
    await render(
      <WhileUIProvider fonts={{ 'font-normal': 'Inter_400Regular' }} toast={{ testID: 'toasts' }}>
        <Probe />
      </WhileUIProvider>
    );

    expect(screen.getByText('motion system, font Inter_400Regular')).toBeOnTheScreen();
    await fireEvent.press(screen.getByLabelText('Save'));
    expect(screen.getByTestId('toasts')).toBeOnTheScreen();
  });
});

function Consumer({ name }: { name: string }) {
  const { background } = useThemeColors();
  const { radiusLg } = useVisualTokens();
  const [count, setCount] = React.useState(0);
  return (
    <Pressable accessibilityRole="button" onPress={() => setCount((value) => value + 1)}>
      <Text>{`${name} ${background} ${radiusLg} ${count}`}</Text>
    </Pressable>
  );
}

describe('WhileUIProvider token sharing', () => {
  const read = jest.mocked(useCSSVariable);
  const light = WHILEUI_LIGHT_THEME_COLORS.background;
  const dark = WHILEUI_DARK_THEME_COLORS.background;

  beforeEach(() => Uniwind.setTheme('light'));

  it('does not look up CSS variables again when a consumer re-renders', async () => {
    await render(
      <WhileUIProvider>
        <Consumer name="Root" />
      </WhileUIProvider>
    );
    read.mockClear();
    await fireEvent.press(screen.getByRole('button', { name: `Root ${light} 18 0` }));

    expect(screen.getByText(`Root ${light} 18 1`)).toBeOnTheScreen();
    expect(read).toHaveBeenCalled();
    expect(read.mock.calls.every(([names]) => Array.isArray(names) && !names.length)).toBe(true);
  });

  it('preserves a different named scope and updates shared colors after a theme change', async () => {
    await render(
      <WhileUIProvider>
        <Consumer name="Root" />
        <ScopedTheme theme="dark">
          <Consumer name="Scoped" />
        </ScopedTheme>
      </WhileUIProvider>
    );
    expect(screen.getByText(`Root ${light} 18 0`)).toBeOnTheScreen();
    expect(screen.getByText(`Scoped ${dark} 18 0`)).toBeOnTheScreen();

    await act(() => Uniwind.setTheme('dark'));

    expect(screen.getByText(`Root ${dark} 18 0`)).toBeOnTheScreen();
    expect(screen.getByText(`Scoped ${dark} 18 0`)).toBeOnTheScreen();
  });

  it('falls back to per-component lookups when shareThemeTokens is false', async () => {
    await render(
      <WhileUIProvider shareThemeTokens={false}>
        <Consumer name="Root" />
      </WhileUIProvider>
    );
    read.mockClear();
    await fireEvent.press(screen.getByRole('button', { name: `Root ${light} 18 0` }));

    expect(screen.getByText(`Root ${light} 18 1`)).toBeOnTheScreen();
    expect(read.mock.calls.some(([names]) => Array.isArray(names) && names.length > 0)).toBe(true);
  });
});
