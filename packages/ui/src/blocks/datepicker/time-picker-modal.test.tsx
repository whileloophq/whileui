import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { act, fireEvent, render, screen, userEvent } from '../../test/render';
import { runAgent } from '../../test/agent';
import { Text } from '../../components/text';
import { TimePickerModal, formatDisplayTime, parseTime } from './time-picker-modal';

type Host = ReturnType<typeof screen.getByRole>;

/** The first host element under `root` that matches, depth first. */
function findHost(root: Host, match: (node: Host) => boolean): Host | undefined {
  for (const child of root.children) {
    if (typeof child === 'string') continue;
    if (match(child as Host)) return child as Host;
    const found = findHost(child as Host, match);
    if (found) return found;
  }
  return undefined;
}

describe('TimePickerModal', () => {
  it('shows its title, confirm action and both wheels while open', async () => {
    await render(
      <TimePickerModal
        open
        value="09:05"
        hourCycle="h23"
        onOpenChange={jest.fn()}
        onValueChange={jest.fn()}
        title="Pick a time"
        confirmLabel="Done"
      />
    );

    expect(screen.getByRole('header', { name: 'Pick a time' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Done' })).toBeOnTheScreen();
    expect(screen.getByRole('adjustable', { name: 'Hour' })).toHaveAccessibilityValue({
      text: '09',
    });
    expect(screen.getByRole('adjustable', { name: 'Minute' })).toHaveAccessibilityValue({
      text: '05',
    });
    expect(screen.queryByRole('adjustable', { name: 'AM or PM' })).toBeNull();
  });

  it('hides the wheel rows from assistive tech on every platform', async () => {
    await render(
      <TimePickerModal
        open
        value="09:05"
        hourCycle="h23"
        onOpenChange={jest.fn()}
        onValueChange={jest.fn()}
      />
    );

    // The column is the one adjustable element; its rows are for the finger. A ScrollView
    // does not translate aria-hidden, so both native props must stay beside it.
    for (const name of ['Hour', 'Minute']) {
      const rows = findHost(
        screen.getByRole('adjustable', { name }),
        (node) => node.props.importantForAccessibility !== undefined
      );
      expect(rows).toHaveProp('importantForAccessibility', 'no-hide-descendants');
      expect(rows).toHaveProp('accessibilityElementsHidden', true);
      expect(rows).toHaveProp('aria-hidden', true);
    }
  });

  it('confirms the current value in 24-hour form and closes', async () => {
    const onValueChange = jest.fn();
    const onOpenChange = jest.fn();
    const user = userEvent.setup();
    await render(
      <TimePickerModal
        open
        value="22:30"
        hourCycle="h12"
        onValueChange={onValueChange}
        onOpenChange={onOpenChange}
      />
    );

    expect(screen.getByRole('adjustable', { name: 'Hour' })).toHaveAccessibilityValue({
      text: '10',
    });
    expect(screen.getByRole('adjustable', { name: 'AM or PM' })).toHaveAccessibilityValue({
      text: 'PM',
    });

    await user.press(screen.getByRole('button', { name: 'Done' }));

    expect(onValueChange).toHaveBeenCalledWith('22:30');
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('steps a wheel from its accessibility actions and wraps at the end', async () => {
    const onValueChange = jest.fn();
    const user = userEvent.setup();
    await render(
      <TimePickerModal
        open
        value="23:59"
        hourCycle="h23"
        onValueChange={onValueChange}
        onOpenChange={jest.fn()}
      />
    );

    const hour = screen.getByRole('adjustable', { name: 'Hour' });
    const minute = screen.getByRole('adjustable', { name: 'Minute' });
    await act(async () => {
      hour.props.onAccessibilityAction({ nativeEvent: { actionName: 'increment' } });
      minute.props.onAccessibilityAction({ nativeEvent: { actionName: 'increment' } });
    });

    expect(screen.getByRole('adjustable', { name: 'Hour' })).toHaveAccessibilityValue({
      text: '00',
    });
    await user.press(screen.getByRole('button', { name: 'Done' }));
    expect(onValueChange).toHaveBeenCalledWith('00:00');
  });

  it('dismisses from the platform request without committing a value', async () => {
    const onValueChange = jest.fn();
    const onOpenChange = jest.fn();
    const result = await render(
      <TimePickerModal
        open
        value="12:00"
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
      <TimePickerModal open={false} onOpenChange={onOpenChange} trigger={<Text>Choose</Text>} />
    );

    await user.press(screen.getByRole('button', { name: 'Choose' }));

    expect(onOpenChange).toHaveBeenCalledWith(true);
  });

  it('parses and formats HH:MM', () => {
    expect(parseTime('7:05')).toEqual({ hour: 7, minute: 5 });
    expect(parseTime('24:00')).toBeNull();
    expect(parseTime('')).toBeNull();
    expect(formatDisplayTime('22:30', 'h23')).toBe('22:30');
    expect(formatDisplayTime('22:30', 'h12')).toMatch(/10:30\s?PM/);
    expect(formatDisplayTime(null)).toBe('Select time');
  });

  it("lets a class set the trigger's radius over the theme's", async () => {
    await render(
      <TimePickerModal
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

  // The draft kept minute 7, which the wheel has no row for: it showed 00 and saved 07.
  it('opens a value between two rows on the earlier row, and saves what it shows', async () => {
    const onValueChange = jest.fn();
    const user = userEvent.setup();
    await render(
      <TimePickerModal
        open
        value="10:07"
        minuteStep={15}
        hourCycle="h23"
        onValueChange={onValueChange}
        onOpenChange={jest.fn()}
      />
    );
    expect(screen.getByRole('adjustable', { name: 'Minute' })).toHaveAccessibilityValue({
      text: '00',
    });
    await user.press(screen.getByRole('button', { name: 'Done' }));
    expect(onValueChange).toHaveBeenCalledWith('10:00');
  });

  // The wheel settled only on momentum's end, so a slow drag that let go with no momentum
  // left the band on one row and the draft on another.
  it('settles a wheel when a drag ends, on the row it will snap to', async () => {
    const onValueChange = jest.fn();
    const user = userEvent.setup();
    await render(
      <TimePickerModal
        open
        value="09:00"
        minuteStep={5}
        hourCycle="h23"
        onValueChange={onValueChange}
        onOpenChange={jest.fn()}
      />
    );
    const rows = (name: string) =>
      findHost(
        screen.getByRole('adjustable', { name }),
        (node) => node.props.importantForAccessibility !== undefined
      )!;

    await fireEvent(rows('Minute'), 'scrollEndDrag', {
      nativeEvent: { contentOffset: { x: 0, y: 3 * 44 } },
    });
    expect(screen.getByRole('adjustable', { name: 'Minute' })).toHaveAccessibilityValue({
      text: '15',
    });
    // iOS says where the snap will land as the finger lifts: that row, not the one under it.
    await fireEvent(rows('Hour'), 'scrollEndDrag', {
      nativeEvent: {
        contentOffset: { x: 0, y: 10 * 44 },
        targetContentOffset: { x: 0, y: 11 * 44 },
      },
    });
    await user.press(screen.getByRole('button', { name: 'Done' }));
    expect(onValueChange).toHaveBeenCalledWith('11:15');
  });

  // The agent path read the raw step, the wheel a rounded one: 7.4 refused a minute the
  // wheel offered.
  it('lets an agent set a minute the wheel offers, on the same step', async () => {
    function Arrival() {
      const [time, setTime] = useState<string | null>(null);
      return (
        <TimePickerModal
          title="Arrival"
          open={false}
          minuteStep={7.4}
          value={time}
          onValueChange={setTime}
          onOpenChange={jest.fn()}
        />
      );
    }
    await render(<Arrival />);
    const outcome = await runAgent([{ label: 'Arrival', action: 'set', args: ['10:14'] }]);
    expect(outcome.results[0]).toMatchObject({ ok: true, state: { value: '10:14' } });
  });

  // The trigger was inside the session that remounts per opening: the focused field left
  // the page as the sheet opened, so the web's focus trap gave focus back to the body.
  it('keeps the same trigger on the page while the sheet opens and closes', async () => {
    const picker = (open: boolean) => (
      <TimePickerModal open={open} onOpenChange={jest.fn()} trigger={<Text>Choose</Text>} />
    );
    const result = await render(picker(false));
    const trigger = screen.getByRole('button', { name: 'Choose' });
    await result.rerender(picker(true));
    expect(screen.getByRole('button', { name: 'Choose' })).toBe(trigger);
    await result.rerender(picker(false));
    expect(screen.getByRole('button', { name: 'Choose' })).toBe(trigger);
  });
});
