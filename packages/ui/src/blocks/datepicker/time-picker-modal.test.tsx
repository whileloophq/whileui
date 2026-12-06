import { useState } from 'react';
import { Platform, StyleSheet } from 'react-native';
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
  afterEach(() => jest.restoreAllMocks());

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

  it('on the web, raises a wheel with Up and Right and lowers it with Down and Left', async () => {
    jest.replaceProperty(Platform, 'OS', 'web');
    const onValueChange = jest.fn();
    await render(
      <TimePickerModal
        open
        value="10:30"
        hourCycle="h23"
        onValueChange={onValueChange}
        onOpenChange={jest.fn()}
      />
    );
    const press = (key: string) =>
      act(async () => {
        screen
          .getByRole('adjustable', { name: 'Hour' })
          .props.onKeyDown({ nativeEvent: { key }, preventDefault: () => undefined });
      });
    const hour = () => screen.getByRole('adjustable', { name: 'Hour' }).props['aria-valuetext'];

    await press('ArrowUp');
    expect(hour()).toBe('11');
    await press('ArrowRight');
    expect(hour()).toBe('12');
    await press('ArrowDown');
    await press('ArrowLeft');
    await press('ArrowLeft');
    expect(hour()).toBe('09');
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
    expect(formatDisplayTime('22:30', 'h12')).toMatch(/10:30\s?PM/i);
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

  // The wheel has no row for minute 7, so the draft takes the row the wheel shows.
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

  // On iOS a drag that lets go with no momentum sends no momentum end, so the drag's end
  // settles the wheel.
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

    // Android names no snap as the finger lifts, so a lift mid-fling chooses nothing; the
    // momentum's end does.
    const minute = () => screen.getByRole('adjustable', { name: 'Minute' });
    const before = minute().props['aria-valuetext'];
    await fireEvent(rows('Minute'), 'scrollEndDrag', {
      nativeEvent: { contentOffset: { x: 0, y: 3 * 44 } },
    });
    expect(minute()).toHaveAccessibilityValue({ text: before });
    await fireEvent(rows('Minute'), 'momentumScrollEnd', {
      nativeEvent: { contentOffset: { x: 0, y: 3 * 44 } },
    });
    expect(minute()).toHaveAccessibilityValue({ text: '15' });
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

  // An agent's minute is held to the wheel's step, rounded as the wheel rounds it.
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

  // A trigger inside the session that remounts per opening would leave the page as the
  // sheet opens, and the web's focus trap would give focus back to the body.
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
