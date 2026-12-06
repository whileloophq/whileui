import { createRef, useState } from 'react';
import { Text, type TextInputInstance } from 'react-native';
import { act, fireEvent, render, screen } from '../../test/render';
import { FormField, FormLabel, FormMessage } from '../../components/form-field';
import { Input } from '../../components/input';
import { FormModalScreen } from './form-modal-screen';

describe('FormModalScreen', () => {
  it('draws Cancel and Save as text buttons that call their handlers', async () => {
    const onClose = jest.fn();
    const onSave = jest.fn();
    await render(
      <FormModalScreen title="New expense" onClose={onClose} onSave={onSave}>
        <Text>Amount</Text>
      </FormModalScreen>
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('header', { name: 'New expense' })).toBeOnTheScreen();
  });

  it('disables Save while it cannot save, and both while saving', async () => {
    const { rerender } = await render(
      <FormModalScreen title="New expense" onClose={jest.fn()} onSave={jest.fn()} saveDisabled>
        <Text>Amount</Text>
      </FormModalScreen>
    );
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancel' })).not.toBeDisabled();

    await rerender(
      <FormModalScreen title="New expense" onClose={jest.fn()} onSave={jest.fn()} saving>
        <Text>Amount</Text>
      </FormModalScreen>
    );
    expect(screen.getByRole('button', { name: /Save/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
  });

  it('holds Save busy and Cancel disabled while a returned save runs, and saves once', async () => {
    let finish!: () => void;
    const onSave = jest.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    await render(
      <FormModalScreen title="New expense" onClose={jest.fn()} onSave={onSave}>
        <Text>Amount</Text>
      </FormModalScreen>
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByRole('button', { name: 'Save' })).toBeBusy();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
    // Save's own spinner says it, so the form does not move down.
    expect(screen.queryByText('Saving...')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    expect(onSave).toHaveBeenCalledTimes(1);

    await act(async () => finish());
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();
  });

  it('can be saved again after a save that failed', async () => {
    const onSave = jest.fn(() => Promise.reject(new Error('Offline')));
    await render(
      <FormModalScreen title="New expense" onClose={jest.fn()} onSave={onSave}>
        <Text>Amount</Text>
      </FormModalScreen>
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeEnabled();
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    expect(onSave).toHaveBeenCalledTimes(2);
  });

  it('focuses the first field with an error once a save settles, so its error is read', async () => {
    const name = createRef<TextInputInstance>();
    const email = createRef<TextInputInstance>();
    function Profile({ check }: { check: () => Promise<void> | void }) {
      const [errors, setErrors] = useState<{ name?: string; email?: string }>({});
      return (
        <FormModalScreen
          title="Profile"
          onSave={() => {
            setErrors({ email: 'Enter an address with an @' });
            return check();
          }}
        >
          <FormField invalid={Boolean(errors.name)}>
            <FormLabel>Name</FormLabel>
            <Input ref={name} />
            <FormMessage>{errors.name}</FormMessage>
          </FormField>
          <FormField invalid={Boolean(errors.email)}>
            <FormLabel>Email</FormLabel>
            <Input ref={email} />
            <FormMessage>{errors.email}</FormMessage>
          </FormField>
        </FormModalScreen>
      );
    }

    for (const check of [() => undefined, () => Promise.reject(new Error('Not saved'))]) {
      const view = await render(<Profile check={check} />);
      // Every TextInput shares one mocked `focus`; the call's `this` says which it reached.
      const focus = jest.spyOn(name.current!, 'focus').mockClear();
      await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
      expect(focus.mock.contexts.map((field) => field === email.current)).toEqual([true]);
      await view.unmount();
    }
  });

  it('asks before Cancel discards unsaved input, and keeps it on "Keep editing"', async () => {
    const onClose = jest.fn();
    await render(
      <FormModalScreen title="New group" onClose={onClose} onSave={jest.fn()} dirty>
        <Text>Name</Text>
      </FormModalScreen>
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Keep editing' }));
    expect(onClose).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Discard' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes at once when nothing would be lost', async () => {
    const onClose = jest.fn();
    await render(
      <FormModalScreen title="New group" onClose={onClose} dirty={false}>
        <Text>Name</Text>
      </FormModalScreen>
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
