import { StyleSheet } from 'react-native';
import { Text } from '../../components/text';
import { fireEvent, render, screen } from '../../test/render';
import { FeatureGate } from './feature-gate';
import { nextTask, pendingCallback } from '../../test/async';

const flat = (style: unknown) => StyleSheet.flatten(style as never) ?? {};

describe('a class on FeatureGate', () => {
  it("lets a class set the locked preview's radius over the theme's", async () => {
    await render(
      <FeatureGate testID="gate" title="Exports" description="On Pro" className="rounded-full">
        <Text>Preview</Text>
      </FeatureGate>
    );
    const style = flat(screen.getByTestId('gate').props.style);
    expect(style.borderRadius).toBeUndefined();
    expect(style.borderWidth).toBeDefined();
  });
});

describe('FeatureGate', () => {
  it('offers the upgrade, and cannot be pressed without a handler', async () => {
    const onUpgrade = jest.fn();
    const { rerender } = await render(
      <FeatureGate
        title="Kiln logs"
        description="On Pro"
        buttonLabel="Upgrade"
        onUpgrade={onUpgrade}
      />
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Upgrade' }));
    expect(onUpgrade).toHaveBeenCalledTimes(1);

    await rerender(<FeatureGate title="Kiln logs" description="On Pro" buttonLabel="Upgrade" />);
    expect(screen.getByRole('button', { name: 'Upgrade' })).toBeDisabled();
  });

  it.each([
    ['on its own', undefined],
    ['over a preview', <Text key="preview">Preview</Text>],
  ])(
    'is busy while an upgrade runs %s, and can upgrade again after one fails',
    async (_, children) => {
      const upgrade = pendingCallback();
      await render(
        <FeatureGate title="Kiln logs" description="On Pro" onUpgrade={upgrade.callback}>
          {children}
        </FeatureGate>
      );
      await fireEvent.press(screen.getByRole('button', { name: 'Upgrade' }));
      expect(screen.getByRole('button', { name: 'Upgrade' })).toBeBusy();
      await fireEvent.press(screen.getByRole('button', { name: 'Upgrade' }));
      expect(upgrade.callback).toHaveBeenCalledTimes(1);

      await upgrade.fail();
      await nextTask();
      await fireEvent.press(screen.getByRole('button', { name: 'Upgrade' }));
      expect(upgrade.callback).toHaveBeenCalledTimes(2);
    }
  );
});
