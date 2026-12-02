import { fireEvent, render, screen } from '../../test/render';
import { SubscriptionCard } from './subscription-card';
import { nextTask, pendingCallback } from '../../test/async';

describe('SubscriptionCard', () => {
  it('offers to manage and to upgrade, each through its own button', async () => {
    const onManage = jest.fn();
    const onUpgrade = jest.fn();
    await render(
      <SubscriptionCard
        planName="Pro"
        price="$12"
        onManage={onManage}
        onUpgrade={onUpgrade}
        manageLabel="Manage"
        upgradeLabel="Upgrade"
      />
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Manage' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Upgrade' }));
    expect(onManage).toHaveBeenCalledTimes(1);
    expect(onUpgrade).toHaveBeenCalledTimes(1);
  });

  it('accepts an async upgrade without leaving a floating promise', async () => {
    const onUpgrade = jest.fn().mockResolvedValue(undefined);
    await render(
      <SubscriptionCard planName="Pro" price="$12" onUpgrade={onUpgrade} upgradeLabel="Upgrade" />
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Upgrade' }));
    expect(onUpgrade).toHaveBeenCalledTimes(1);
  });

  it('is busy while an upgrade runs, and can upgrade again after one fails', async () => {
    const upgrade = pendingCallback();
    await render(
      <SubscriptionCard
        planName="Pro"
        price="$12"
        onUpgrade={upgrade.callback}
        upgradeLabel="Upgrade"
      />
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Upgrade' }));
    expect(screen.getByRole('button', { name: 'Upgrade' })).toBeBusy();
    await fireEvent.press(screen.getByRole('button', { name: 'Upgrade' }));
    expect(upgrade.callback).toHaveBeenCalledTimes(1);

    await upgrade.fail();
    await nextTask();
    await fireEvent.press(screen.getByRole('button', { name: 'Upgrade' }));
    expect(upgrade.callback).toHaveBeenCalledTimes(2);
  });
});
