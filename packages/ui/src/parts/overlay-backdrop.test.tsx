import { View } from 'react-native';
import { fireEvent, render, screen } from '../test/render';
import { OverlayBackdrop } from './overlay-backdrop';

const touch = (x: number, y: number) => ({ nativeEvent: { pageX: x, pageY: y } });

async function renderBackdrop(onDismiss?: () => void) {
  await render(
    <View testID="overlay">
      <OverlayBackdrop onDismiss={onDismiss} />
    </View>
  );
  return screen.getByTestId('overlay').children[0] as ReturnType<typeof screen.getByTestId>;
}

describe('OverlayBackdrop', () => {
  it('dismisses on a tap and not on a drag across it', async () => {
    const onDismiss = jest.fn();
    const backdrop = await renderBackdrop(onDismiss);

    await fireEvent(backdrop, 'pressIn', touch(100, 800));
    await fireEvent(backdrop, 'press', touch(100, 300));
    expect(onDismiss).not.toHaveBeenCalled();

    await fireEvent(backdrop, 'pressIn', touch(100, 100));
    await fireEvent(backdrop, 'press', touch(102, 101));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('is not a control: no element, no Tab stop, nothing for a screen reader', async () => {
    const backdrop = await renderBackdrop(jest.fn());
    expect(backdrop.props).toMatchObject({
      accessible: false,
      importantForAccessibility: 'no',
      tabIndex: -1,
    });
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('only dims when it has nothing to dismiss', async () => {
    const backdrop = await renderBackdrop();
    expect(backdrop.props.onPress).toBeUndefined();
  });
});
