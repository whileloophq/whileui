import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { Text } from '../../components/text';
import { render, screen, userEvent } from '../../test/render';
import { runAgent } from '../../test/agent';
import { DateRangePickerModal, type DateRange } from './date-range-picker-modal';

const flat = (style: unknown) => StyleSheet.flatten(style as never) ?? {};

describe('DateRangePickerModal', () => {
  it("lets a class set the trigger's radius over the theme's", async () => {
    await render(
      <DateRangePickerModal
        open={false}
        onOpenChange={jest.fn()}
        trigger={<Text>Pick dates</Text>}
        className="rounded-full"
      />
    );
    const style = flat(screen.getByRole('button', { name: 'Pick dates' }).props.style);
    expect(style.borderRadius).toBeUndefined();
    expect(style.borderWidth).toBeDefined();
  });

  it('heads its sheet with its title, as the other pickers do', async () => {
    await render(
      <DateRangePickerModal
        open
        title="Trip dates"
        value={{ start: '2026-01-10', end: '2026-01-14' }}
        onOpenChange={jest.fn()}
        onValueChange={jest.fn()}
      />
    );
    expect(screen.getByRole('header', { name: 'Trip dates' })).toBeOnTheScreen();
  });

  it('confirms the range it opened on, and closes', async () => {
    const onValueChange = jest.fn();
    const onOpenChange = jest.fn();
    const user = userEvent.setup();
    await render(
      <DateRangePickerModal
        open
        value={{ start: '2026-01-10', end: '2026-01-14' }}
        onOpenChange={onOpenChange}
        onValueChange={onValueChange}
      />
    );
    await user.press(screen.getByRole('button', { name: 'Done' }));
    expect(onValueChange).toHaveBeenCalledWith({ start: '2026-01-10', end: '2026-01-14' });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('refuses an agent a range that ends before it starts', async () => {
    function Trip() {
      const [range, setRange] = useState<DateRange | null>(null);
      return (
        <DateRangePickerModal
          title="Trip dates"
          open={false}
          value={range}
          onOpenChange={jest.fn()}
          onValueChange={setRange}
        />
      );
    }
    await render(<Trip />);
    const set = (start: string, end: string) =>
      runAgent([{ label: 'Trip dates', action: 'set', args: [start, end] }]);
    expect((await set('2026-01-14', '2026-01-10')).results[0]).toMatchObject({
      ok: false,
      error: '"Trip dates" ends before it starts.',
    });
    expect((await set('2026-01-10', '2026-01-14')).results[0]).toMatchObject({
      ok: true,
      state: { value: { start: '2026-01-10', end: '2026-01-14' } },
    });
  });

  it('keeps the same trigger on the page while the sheet opens and closes', async () => {
    const picker = (open: boolean) => (
      <DateRangePickerModal open={open} onOpenChange={jest.fn()} trigger={<Text>Dates</Text>} />
    );
    const result = await render(picker(false));
    const trigger = screen.getByRole('button', { name: 'Dates' });
    await result.rerender(picker(true));
    expect(screen.getByRole('button', { name: 'Dates' })).toBe(trigger);
  });
});
