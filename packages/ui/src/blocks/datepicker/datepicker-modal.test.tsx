import { StyleSheet } from 'react-native';
import { act, render, screen, userEvent } from '../../test/render';
import { Text } from '../../components/text';
import { DatePickerModal } from './datepicker-modal';

describe('DatePickerModal', () => {
  it('shows its title and confirm action while open', async () => {
    await render(
      <DatePickerModal
        open
        value="2026-01-15"
        onOpenChange={jest.fn()}
        onValueChange={jest.fn()}
        title="Pick a day"
        confirmLabel="Done"
      />
    );

    expect(screen.getByRole('header', { name: 'Pick a day' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Done' })).toBeOnTheScreen();
  });

  it('confirms the current value and closes', async () => {
    const onValueChange = jest.fn();
    const onOpenChange = jest.fn();
    const user = userEvent.setup();
    await render(
      <DatePickerModal
        open
        value="2026-01-15"
        onValueChange={onValueChange}
        onOpenChange={onOpenChange}
      />
    );

    await user.press(screen.getByRole('button', { name: 'Done' }));

    expect(onValueChange).toHaveBeenCalledWith('2026-01-15');
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('dismisses from the platform request without committing a value', async () => {
    const onValueChange = jest.fn();
    const onOpenChange = jest.fn();
    const result = await render(
      <DatePickerModal
        open
        value="2026-01-15"
        onValueChange={onValueChange}
        onOpenChange={onOpenChange}
      />
    );

    const [modal] = result.root!.queryAll((instance) => instance.type === 'Modal');
    await act(async () => {
      modal!.props.onRequestClose();
    });

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('asks to open from its trigger', async () => {
    const onOpenChange = jest.fn();
    const user = userEvent.setup();
    await render(
      <DatePickerModal open={false} onOpenChange={onOpenChange} trigger={<Text>Choose</Text>} />
    );

    await user.press(screen.getByRole('button', { name: 'Choose' }));

    expect(onOpenChange).toHaveBeenCalledWith(true);
  });

  it('moves between months with named buttons, so a keyboard can use them', async () => {
    // The calendar library drew its arrows as role-less views: on web Tab reached them
    // and Enter did nothing.
    const user = userEvent.setup();
    await render(
      <DatePickerModal open value="2026-01-15" onOpenChange={jest.fn()} onValueChange={jest.fn()} />
    );

    expect(screen.getByText('January 2026')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Next month' }));
    expect(screen.getByText('February 2026')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Previous month' }));
    expect(screen.getByText('January 2026')).toBeOnTheScreen();
  });

  it("lets a class set the trigger's radius over the theme's", async () => {
    await render(
      <DatePickerModal
        open={false}
        onOpenChange={jest.fn()}
        trigger={<Text>Open picker</Text>}
        className="rounded-full"
      />
    );
    const style = StyleSheet.flatten(
      screen.getByRole('button', { name: 'Open picker' }).props.style
    );
    expect(style.borderRadius).toBeUndefined();
    expect(style.borderWidth).toBeDefined();
  });

  // The trigger remounted with the sheet, so on the web focus went back to the body.
  it('keeps the same trigger on the page while the sheet opens and closes', async () => {
    const picker = (open: boolean) => (
      <DatePickerModal open={open} onOpenChange={jest.fn()} trigger={<Text>Choose</Text>} />
    );
    const result = await render(picker(false));
    const trigger = screen.getByRole('button', { name: 'Choose' });
    await result.rerender(picker(true));
    expect(screen.getByRole('button', { name: 'Choose' })).toBe(trigger);
  });
});
