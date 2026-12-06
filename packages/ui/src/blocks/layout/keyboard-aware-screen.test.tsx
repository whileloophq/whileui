import { Text } from 'react-native';
import { render, screen } from '../../test/render';
import { KeyboardAwareScreen } from './keyboard-aware-screen';

/**
 * The screen picks one `KeyboardAvoidingView` prop per platform, which a test cannot see:
 * `KeyboardAvoidingView` consumes it, and RNTL queries host elements only. The keyboard
 * contract is `e2e/maestro/keyboard-dock.yaml` on a built app and `e2e/keyboard-dock.spec.ts`
 * on the web; here the screen renders and passes its props through.
 */
describe('KeyboardAwareScreen', () => {
  it('renders the screen it wraps', async () => {
    await render(
      <KeyboardAwareScreen>
        <Text>Screen body</Text>
      </KeyboardAwareScreen>
    );
    expect(screen.getByText('Screen body')).toBeOnTheScreen();
  });

  it('passes props through to the underlying view', async () => {
    await render(<KeyboardAwareScreen testID="screen" accessibilityLabel="Compose" />);
    expect(screen.getByTestId('screen')).toBeOnTheScreen();
    expect(screen.getByLabelText('Compose')).toBeOnTheScreen();
  });
});
