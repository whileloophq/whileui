import { Text } from 'react-native';
import { render, screen } from '../test/render';
import { Surface } from '../components/surface/surface';
import { registerFrostedBlurView } from './frosted-surface';

/**
 * Blur comes only from a BlurView the app registers. The library never requires expo-blur
 * itself, even by a computed name: Jest resolves one, Metro cannot, and on a device every
 * frosted surface would throw a red error box instead of tinting.
 */
describe('frosted surfaces', () => {
  afterEach(() => registerFrostedBlurView(null));

  it('tint, and never load a blur library, when no BlurView is registered', async () => {
    const loaded = jest.fn();
    jest.doMock(
      'expo-blur',
      () => {
        loaded();
        return { BlurView: () => null };
      },
      { virtual: true }
    );

    await render(
      <Surface frosted>
        <Text>Glass</Text>
      </Surface>
    );

    expect(screen.getByText('Glass')).toBeOnTheScreen();
    expect(loaded).not.toHaveBeenCalled();
    jest.dontMock('expo-blur');
  });

  it('blur through the BlurView the app registers', async () => {
    const BlurView = jest.fn(() => null);
    registerFrostedBlurView(BlurView);

    await render(
      <Surface frosted>
        <Text>Glass</Text>
      </Surface>
    );

    expect(BlurView).toHaveBeenCalled();
  });
});
