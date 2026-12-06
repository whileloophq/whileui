import { fireEvent, render, screen } from '../../test/render';
import { ErrorState } from './error-state';
import { nextTask, pendingCallback } from '../../test/async';

// An error that retrying cannot fix, such as a deleted group, needs a way out besides
// "Try again".
describe('ErrorState', () => {
  it('offers a way out beside the retry', async () => {
    const back = jest.fn();
    const retry = jest.fn();
    await render(
      <ErrorState
        description="Could not load this group."
        onRetry={retry}
        secondaryAction={{ label: 'Back to groups', onPress: back }}
      />
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Back to groups' }));
    expect(back).toHaveBeenCalledTimes(1);
    expect(retry).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeOnTheScreen();
  });

  it('is busy while a retry runs, and can retry again after one fails', async () => {
    const retry = pendingCallback();
    await render(<ErrorState onRetry={retry.callback} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(screen.getByRole('button', { name: 'Try again' })).toBeBusy();
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(retry.callback).toHaveBeenCalledTimes(1);

    await retry.fail();
    await nextTask();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeEnabled();
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(retry.callback).toHaveBeenCalledTimes(2);
  });
});
