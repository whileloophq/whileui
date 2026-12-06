import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { fireEvent, render, screen, userEvent } from '../../test/render';
import { ToggleGroup, ToggleGroupItem, ToggleGroupItemText } from './toggle-group';

function Currencies(props: React.ComponentProps<typeof ToggleGroup>) {
  return (
    <ToggleGroup {...props}>
      {['USD', 'EUR', 'JPY'].map((code) => (
        <ToggleGroupItem key={code} value={code}>
          <ToggleGroupItemText>{code}</ToggleGroupItemText>
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

describe('ToggleGroup', () => {
  it('single choice is a radio group that says which item is on', async () => {
    const onValueChange = jest.fn();
    const user = userEvent.setup();
    await render(<Currencies type="single" defaultValue="USD" onValueChange={onValueChange} />);

    // The group stays non-accessible so iOS keeps each radio reachable; RNTL only
    // queries accessible elements, so read the role off the parent.
    expect(screen.getByRole('radio', { name: 'USD' }).parent?.props.role).toBe('radiogroup');
    expect(screen.getByRole('radio', { name: 'USD' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'EUR' })).not.toBeChecked();

    await user.press(screen.getByRole('radio', { name: 'EUR' }));

    expect(onValueChange).toHaveBeenCalledWith('EUR');
    expect(screen.getByRole('radio', { name: 'EUR' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'USD' })).not.toBeChecked();
  });

  // The browser's part, Radix moving focus, is in e2e/keyboard-patterns.spec.ts; this holds
  // the rule that decides: focus selects only while a move key is down.
  it('single choice selects the item an arrow key moves to, and not one focused otherwise', async () => {
    const onValueChange = jest.fn();
    await render(<Currencies type="single" defaultValue="USD" onValueChange={onValueChange} />);
    const usd = screen.getByRole('radio', { name: 'USD' });
    const eur = screen.getByRole('radio', { name: 'EUR' });
    const jpy = screen.getByRole('radio', { name: 'JPY' });

    await fireEvent(jpy, 'focus');
    expect(onValueChange).not.toHaveBeenCalled();

    await fireEvent(usd, 'keyDown', { nativeEvent: { key: 'ArrowRight' } });
    await fireEvent(eur, 'focus');
    expect(onValueChange).toHaveBeenLastCalledWith('EUR');
    expect(eur).toBeChecked();

    await fireEvent(eur, 'keyUp', { nativeEvent: { key: 'ArrowRight' } });
    await fireEvent(jpy, 'focus');
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  // On native several choices are checkboxes, each checked or not; on web the primitive
  // makes them pressed toggle buttons, which e2e/keyboard-patterns.spec.ts covers.
  it('multiple choice is a set of independent checked items', async () => {
    const onValueChange = jest.fn();
    const user = userEvent.setup();
    await render(<Currencies type="multiple" onValueChange={onValueChange} />);

    expect(screen.getByRole('checkbox', { name: 'USD' }).parent?.props.role).toBe('group');
    await user.press(screen.getByRole('checkbox', { name: 'USD' }));
    await user.press(screen.getByRole('checkbox', { name: 'JPY' }));

    expect(onValueChange).toHaveBeenLastCalledWith(['USD', 'JPY']);
    expect(screen.getByRole('checkbox', { name: 'USD' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'EUR' })).not.toBeChecked();
  });
});

// A caller's class beats the value the component sets inline from its tokens. Uniwind
// applies inline style after className, so the inline value is left out where a class sets
// the same property; kept, it would beat `rounded-full` with no error.
describe('ToggleGroup classes', () => {
  it("lets an item's classes replace its token radius, height and fill", async () => {
    await render(
      <ToggleGroup type="single" value="a" onValueChange={() => {}}>
        <ToggleGroupItem value="a" className="h-[78px] rounded-full bg-lime">
          <ToggleGroupItemText className="text-[17px]">A</ToggleGroupItemText>
        </ToggleGroupItem>
        <ToggleGroupItem value="b">
          <ToggleGroupItemText>B</ToggleGroupItemText>
        </ToggleGroupItem>
      </ToggleGroup>
    );
    const styled = StyleSheet.flatten(screen.getByRole('radio', { name: 'A' }).props.style);
    expect(styled.borderRadius).toBeUndefined();
    expect(styled.minHeight).toBeUndefined();
    expect(styled.backgroundColor).toBeUndefined();
    expect(StyleSheet.flatten(screen.getByText('A').props.style).fontSize).toBeUndefined();
    const plain = StyleSheet.flatten(screen.getByRole('radio', { name: 'B' }).props.style);
    expect(plain.borderRadius).toBeGreaterThan(0);
    expect(StyleSheet.flatten(screen.getByText('B').props.style).fontSize).toBeGreaterThan(0);
  });
});

describe('ToggleGroup appearance', () => {
  it('rests on a fill when off and swaps it for the accent when on', async () => {
    await render(<Currencies type="single" defaultValue="USD" />);
    const classes = (name: string) =>
      String(screen.getByRole('radio', { name }).props.className).split(/\s+/);
    // Off: a surface of its own, so the item reads as a control.
    expect(classes('EUR')).toContain('bg-muted');
    expect(classes('EUR')).not.toContain('bg-accent');
    // On: the accent replaces the resting fill rather than stacking on it.
    expect(classes('USD')).toContain('bg-accent');
    expect(classes('USD')).not.toContain('bg-muted');
  });
});

describe('ToggleGroup item content', () => {
  it('hands a function its pressed state and the colour its text would use', async () => {
    const seen: Record<string, { pressed: boolean; color: string }> = {};
    await render(
      <ToggleGroup type="single" defaultValue="left">
        {['left', 'right'].map((value) => (
          <ToggleGroupItem key={value} value={value} accessibilityLabel={value}>
            {(state) => {
              seen[value] = state;
              return null;
            }}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    );
    expect(seen.left?.pressed).toBe(true);
    expect(seen.right?.pressed).toBe(false);
    // On and off differ, so an icon follows its item the way the item's text does.
    expect(seen.left?.color).not.toBe(seen.right?.color);
    const onColor = seen.left?.color;

    await userEvent.setup().press(screen.getByRole('radio', { name: 'right' }));
    expect(seen.right).toEqual({ pressed: true, color: onColor });
    expect(seen.left?.pressed).toBe(false);
  });

  it('clears when its owner sets the value back to nothing after a press', async () => {
    const user = userEvent.setup();
    function Entry() {
      const [value, setValue] = useState('');
      return (
        <>
          <ToggleGroup
            type="single"
            value={value}
            onValueChange={(next) => setValue(next as string)}
            accessibilityLabel="Entry"
          >
            <ToggleGroupItem value="10:00" accessibilityLabel="10:00" />
            <ToggleGroupItem value="11:00" accessibilityLabel="11:00" />
          </ToggleGroup>
          <Text onPress={() => setValue('')}>Sold out</Text>
        </>
      );
    }
    await render(<Entry />);
    await user.press(screen.getByRole('radio', { name: '10:00' }));
    expect(screen.getByRole('radio', { name: '10:00' })).toBeChecked();
    await user.press(screen.getByText('Sold out'));
    expect(screen.getByRole('radio', { name: '10:00' })).not.toBeChecked();
  });
});
