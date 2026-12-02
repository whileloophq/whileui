import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { render, screen, userEvent } from '../../test/render';
import {
  SegmentedControl,
  SegmentedControlItem,
  SegmentedControlItemText,
} from './segmented-control';

function Segments({
  value,
  defaultValue,
  onValueChange,
  disabled,
}: {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  disabled?: boolean;
}) {
  return (
    <SegmentedControl
      value={value}
      defaultValue={defaultValue}
      onValueChange={onValueChange}
      disabled={disabled}
    >
      <SegmentedControlItem value="day">Day</SegmentedControlItem>
      <SegmentedControlItem value="week">Week</SegmentedControlItem>
    </SegmentedControl>
  );
}

/** The host scroll view a segment sits in, if any. */
function scrollViewAround(name: string) {
  let node = screen.getByRole('radio', { name }).parent;
  while (node && node.type !== 'RCTScrollView') node = node.parent;
  return node ?? undefined;
}

describe('SegmentedControl', () => {
  it('exposes a radio group whose selected item is checked', async () => {
    await render(<Segments defaultValue="day" />);

    const day = screen.getByRole('radio', { name: 'Day' });
    // The group role sits on the parent. `accessible` stays unset there: marking that
    // view accessible would hide these radios from VoiceOver.
    expect(day.parent?.props.role).toBe('radiogroup');
    expect(day).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Week' })).not.toBeChecked();
  });

  it('reports the newly selected value', async () => {
    const onValueChange = jest.fn();
    const user = userEvent.setup();
    await render(<Segments defaultValue="day" onValueChange={onValueChange} />);

    await user.press(screen.getByRole('radio', { name: 'Week' }));

    expect(onValueChange).toHaveBeenCalledWith('week');
    expect(screen.getByRole('radio', { name: 'Week' })).toBeChecked();
  });

  it('does not report a press on the value that is already selected', async () => {
    const onValueChange = jest.fn();
    const user = userEvent.setup();
    await render(<Segments defaultValue="day" onValueChange={onValueChange} />);

    await user.press(screen.getByRole('radio', { name: 'Day' }));

    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('stays on the value its owner gives it', async () => {
    const user = userEvent.setup();
    function Controlled() {
      const [value, setValue] = useState('day');
      return <Segments value={value} onValueChange={setValue} />;
    }
    await render(<Controlled />);

    await user.press(screen.getByRole('radio', { name: 'Week' }));

    expect(screen.getByRole('radio', { name: 'Week' })).toBeChecked();
  });

  it('does not change while the group is disabled', async () => {
    const onValueChange = jest.fn();
    const user = userEvent.setup();
    await render(<Segments defaultValue="day" disabled onValueChange={onValueChange} />);

    await user.press(screen.getByRole('radio', { name: 'Week' }));

    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.getByRole('radio', { name: 'Week' })).toBeDisabled();
    expect(screen.getByRole('radio', { name: 'Day' })).toBeChecked();
  });

  it('scrolls sideways under wrap="scroll" instead of squeezing its segments', async () => {
    const tabs = (wrap: 'scroll' | false) => (
      <SegmentedControl defaultValue="expenses" wrap={wrap}>
        <SegmentedControlItem value="expenses">Expenses</SegmentedControlItem>
        <SegmentedControlItem value="balances">Balances</SegmentedControlItem>
        <SegmentedControlItem value="people">People (3)</SegmentedControlItem>
        <SegmentedControlItem value="payments">Payments</SegmentedControlItem>
      </SegmentedControl>
    );
    const result = await render(tabs('scroll'));
    expect(scrollViewAround('Payments')?.props.horizontal).toBe(true);

    await result.rerender(tabs(false));
    expect(scrollViewAround('Payments')).toBeUndefined();
  });

  it("lets a caller style override a segment's token geometry and fill", async () => {
    await render(
      <SegmentedControl defaultValue="day" variant="pill">
        <SegmentedControlItem value="day" style={{ borderRadius: 8, minHeight: 60 }}>
          Day
        </SegmentedControlItem>
        <SegmentedControlItem value="week">Week</SegmentedControlItem>
      </SegmentedControl>
    );
    const style = StyleSheet.flatten(screen.getByRole('radio', { name: 'Day' }).props.style);
    expect(style).toMatchObject({ borderRadius: 8, minHeight: 60 });
    const untouched = StyleSheet.flatten(screen.getByRole('radio', { name: 'Week' }).props.style);
    expect(untouched.borderRadius).toBe(999);
  });
});

/** An unnamed group is not an accessibility element, so walk up to it from a member. */
function groupAround(member: ReturnType<typeof screen.getByRole>, role: string) {
  let node = member.parent;
  while (node && node.props.role !== role) node = node.parent;
  return node!;
}

// A caller's class beats the value the component sets inline from its tokens. Uniwind
// applies inline style after className, so the inline value is left out where a class sets
// the same property; kept, it would beat `rounded-full` with no error.
describe('SegmentedControl classes', () => {
  it("lets classes replace the track fill, a segment's fill and radius, and its type size", async () => {
    await render(
      <SegmentedControl defaultValue="one" className="bg-cream">
        <SegmentedControlItem value="one" className="rounded-full bg-forest">
          <SegmentedControlItemText className="text-[17px]">One way</SegmentedControlItemText>
        </SegmentedControlItem>
        <SegmentedControlItem value="round">Round trip</SegmentedControlItem>
      </SegmentedControl>
    );
    const segment = StyleSheet.flatten(screen.getByRole('radio', { name: 'One way' }).props.style);
    expect(segment.backgroundColor).toBeUndefined();
    expect(segment.borderRadius).toBeUndefined();
    expect(StyleSheet.flatten(screen.getByText('One way').props.style).fontSize).toBeUndefined();
    const track = StyleSheet.flatten(
      groupAround(screen.getByRole('radio', { name: 'One way' }), 'radiogroup').props.style
    );
    expect(track.backgroundColor).toBeUndefined();
  });
});
