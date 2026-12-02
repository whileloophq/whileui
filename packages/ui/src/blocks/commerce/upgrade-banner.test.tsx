import { StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '../../test/render';
import { UpgradeBanner } from './upgrade-banner';

const flat = (style: unknown) => StyleSheet.flatten(style as never) ?? {};

describe('a class on UpgradeBanner', () => {
  it("lets a class set the banner's padding over the theme's", async () => {
    await render(<UpgradeBanner testID="banner" message="Out of seats" className="p-[13px]" />);
    const style = flat(screen.getByTestId('banner').props.style);
    expect(style.padding).toBeUndefined();
    expect(style.borderRadius).toBeDefined();
  });
});

describe('UpgradeBanner', () => {
  it('acts and dismisses through its own buttons', async () => {
    const onAction = jest.fn();
    const onDismiss = jest.fn();
    await render(
      <UpgradeBanner
        message="You are near your limit"
        actionLabel="Upgrade"
        onAction={onAction}
        onDismiss={onDismiss}
      />
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Upgrade' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Dismiss' }));
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('offers no dismiss button it cannot honour', async () => {
    await render(<UpgradeBanner message="You are near your limit" onAction={jest.fn()} />);
    expect(screen.queryByRole('button', { name: 'Dismiss' })).toBeNull();
  });
});
