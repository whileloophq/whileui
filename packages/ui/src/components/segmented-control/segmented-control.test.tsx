import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { fireEvent, render, screen, userEvent } from '../../test/render';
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

// `wrap="auto"` reads the boxes of its segments before the first paint. The test renderer
// lays nothing out, so these tests give the mocked host `View` a box: the track is `width`
// wide with a 4px inset, segments sit 4px apart, and each is as wide as its label at
// 8px a character plus 16px of padding a side.
describe('SegmentedControl wrap="auto"', () => {
  const host = View as unknown as { prototype: { getBoundingClientRect?: unknown } };
  const textOf = (node: unknown): string => {
    if (typeof node === 'string' || typeof node === 'number') return String(node);
    if (Array.isArray(node)) return node.map(textOf).join('');
    const props = (node as { props?: { children?: unknown } } | null)?.props;
    return props ? textOf(props.children) : '';
  };
  function layOut(width: number) {
    let cursor = 0;
    host.prototype.getBoundingClientRect = function (this: { props: Record<string, unknown> }) {
      if (this.props.role === 'radiogroup') {
        cursor = 4;
        return { x: 0, width };
      }
      const box = { x: cursor, width: textOf(this.props.children).length * 8 + 32 };
      cursor += box.width + 4;
      return box;
    };
  }
  afterEach(() => {
    delete host.prototype.getBoundingClientRect;
  });

  const sizes = (labels: string[]) => (
    <SegmentedControl defaultValue={labels[0]}>
      {labels.map((label) => (
        <SegmentedControlItem key={label} value={label}>
          {label}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  );
  const wrapped = (name: string) =>
    StyleSheet.flatten(screen.getByRole('radio', { name }).props.style).flexBasis !== undefined;

  it('keeps four short labels on one row when they fit', async () => {
    layOut(360);
    await render(sizes(['S', 'M', 'L', 'XL']));
    expect(wrapped('XL')).toBe(false);
  });

  it('wraps when one label would not fit its equal share', async () => {
    layOut(360);
    await render(sizes(['Bank transfer', 'Card', 'Cash', 'Voucher code']));
    expect(wrapped('Card')).toBe(true);
  });

  it('wraps once the control narrows, and returns to one row when it widens', async () => {
    layOut(360);
    await render(sizes(['S', 'M', 'L', 'XL']));
    const track = groupAround(screen.getByRole('radio', { name: 'S' }), 'radiogroup');

    await fireEvent(track, 'layout', { nativeEvent: { layout: { width: 150, height: 44 } } });
    expect(wrapped('S')).toBe(true);

    await fireEvent(track, 'layout', { nativeEvent: { layout: { width: 360, height: 44 } } });
    expect(wrapped('S')).toBe(false);
  });

  it('measures again when its labels change', async () => {
    layOut(360);
    const result = await render(sizes(['S', 'M', 'L', 'XL']));
    expect(wrapped('S')).toBe(false);

    await result.rerender(sizes(['Small', 'Medium', 'Large', 'Extra large']));
    expect(wrapped('Small')).toBe(true);
  });

  it('wraps above three segments where layout cannot be read, as before', async () => {
    const result = await render(sizes(['S', 'M', 'L', 'XL']));
    expect(wrapped('S')).toBe(true);

    await result.rerender(sizes(['S', 'M', 'L']));
    expect(wrapped('S')).toBe(false);
  });

  it('keeps its segments mounted while it measures and after, and when it measures again', async () => {
    layOut(360);
    const mounts = jest.fn();
    function Label({ children }: { children: string }) {
      useEffect(() => mounts(), []);
      return <SegmentedControlItemText>{children}</SegmentedControlItemText>;
    }
    const control = (labels: string[]) => (
      <SegmentedControl defaultValue="a" aria-label="Size">
        {labels.map((label, index) => (
          <SegmentedControlItem key={index} value={String(index)} aria-label={label}>
            <Label>{label}</Label>
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
    );
    const result = await render(control(['S', 'M']));
    expect(mounts).toHaveBeenCalledTimes(2);

    mounts.mockClear();
    await result.rerender(control(['Small', 'Medium']));
    expect(mounts).not.toHaveBeenCalled();
  });

  it('leaves an explicit wrap alone', async () => {
    layOut(360);
    await render(
      <SegmentedControl defaultValue="S" wrap>
        <SegmentedControlItem value="S">S</SegmentedControlItem>
        <SegmentedControlItem value="M">M</SegmentedControlItem>
      </SegmentedControl>
    );
    expect(wrapped('S')).toBe(true);
  });
});
