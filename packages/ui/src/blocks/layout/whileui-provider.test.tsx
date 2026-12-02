import { Portal } from '@rn-primitives/portal';
import { Pressable } from 'react-native';
import { render as renderBare } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { fireEvent, render, screen, TEST_METRICS } from '../../test/render';
import { Text } from '../../components/text';
import { useToast } from '../../components/toast';
import { useResolveFontFamily } from '../../lib/font-context';
import { useMotionPolicy } from '../../lib/motion-policy';
import { WhileUIProvider } from './whileui-provider';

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
    expect(screen.getByText('Drawn in the portal host')).toBeOnTheScreen();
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
