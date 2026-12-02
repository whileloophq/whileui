import { StyleSheet } from 'react-native';
import { act, fireEvent, render, screen } from '../../test/render';
import { Text } from '../../components/text';
import { ConfirmActionSheet } from './confirm-action-sheet';

const flat = (style: unknown) => StyleSheet.flatten(style as never) ?? {};

describe('ConfirmActionSheet', () => {
  it("lets a class set the panel's padding and border over the theme's, and keeps the inset", async () => {
    await render(
      <ConfirmActionSheet
        open
        onOpenChange={jest.fn()}
        title="Delete project?"
        testID="panel"
        className="border-0 p-[13px]"
      />
    );
    const style = flat(screen.getByTestId('panel').props.style);
    expect(style.paddingHorizontal).toBeUndefined();
    expect(style.paddingTop).toBeUndefined();
    expect(style.borderWidth).toBeUndefined();
    expect(style.borderTopLeftRadius).toBeDefined();
    // The home indicator's inset: no padding class can stand in for it.
    expect(style.paddingBottom).toBe(34);
  });

  it('confirms through a button that reaches the touch minimum, then closes', async () => {
    const onConfirm = jest.fn();
    const onOpenChange = jest.fn();
    await render(
      <ConfirmActionSheet
        open
        onOpenChange={onOpenChange}
        title="Delete project?"
        confirmLabel="Delete"
        destructive
        onConfirm={onConfirm}
      />
    );
    const remove = screen.getByRole('button', { name: 'Delete' });
    // A Button, so it carries the slop that takes a 44pt control to 48dp.
    expect(remove.props.hitSlop).toEqual({ top: 2, bottom: 2 });
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeOnTheScreen();
    await fireEvent.press(remove);
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  // A void, a removal: the request takes a moment and can fail. Closing at once hid both,
  // so a failure left the person believing it had worked.
  it('stays open while an async confirm runs, then closes when it succeeds', async () => {
    let finish!: () => void;
    const onConfirm = jest.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    const onOpenChange = jest.fn();
    await render(
      <ConfirmActionSheet
        open
        onOpenChange={onOpenChange}
        title="Void this payment?"
        confirmLabel="Void payment"
        onConfirm={onConfirm}
      />
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Void payment' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onOpenChange).not.toHaveBeenCalled();
    // Busy, and nothing else can be pressed meanwhile.
    expect(screen.getByRole('button', { name: 'Void payment' })).toBeBusy();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
    await act(async () => finish());
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('keeps the sheet open and says why when the confirm fails', async () => {
    const onOpenChange = jest.fn();
    await render(
      <ConfirmActionSheet
        open
        onOpenChange={onOpenChange}
        title="Void this payment?"
        confirmLabel="Void payment"
        onConfirm={() => Promise.reject(new Error('Only Ash or Sam can void this payment.'))}
      />
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Void payment' }));
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('Only Ash or Sam can void this payment.');
    expect(screen.getByRole('button', { name: 'Void payment' })).toBeEnabled();
  });

  // A handler that threw before returning a promise escaped as an unhandled rejection.
  it('treats a confirm that throws as one that failed', async () => {
    const onOpenChange = jest.fn();
    await render(
      <ConfirmActionSheet
        open
        onOpenChange={onOpenChange}
        title="Void this payment?"
        confirmLabel="Void payment"
        onConfirm={() => {
          throw new Error('This payment has already settled.');
        }}
      />
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Void payment' }));
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('This payment has already settled.');
    expect(screen.getByRole('button', { name: 'Void payment' })).toBeEnabled();
  });

  // Closed and opened again while a confirm still ran: its late answer closed the new opening.
  it('ignores a confirm from an earlier opening when it settles', async () => {
    let finish!: () => void;
    const onConfirm = jest.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    const onOpenChange = jest.fn();
    const sheet = (open: boolean) => (
      <ConfirmActionSheet
        open={open}
        onOpenChange={onOpenChange}
        title="Void this payment?"
        confirmLabel="Void payment"
        onConfirm={onConfirm}
      />
    );
    const { rerender } = await render(sheet(true));
    await fireEvent.press(screen.getByRole('button', { name: 'Void payment' }));
    await rerender(sheet(false));
    await rerender(sheet(true));
    expect(screen.getByRole('button', { name: 'Void payment' })).toBeEnabled();
    await act(async () => finish());
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('takes a description with more than words in it', async () => {
    await render(
      <ConfirmActionSheet
        open
        onOpenChange={jest.fn()}
        title="Void this payment?"
        description={<Text testID="detail">Ash will owe Sam £20.00 again.</Text>}
      />
    );
    expect(screen.getByTestId('detail')).toHaveTextContent('Ash will owe Sam £20.00 again.');
  });
});
