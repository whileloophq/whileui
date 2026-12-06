import { createRef, useState } from 'react';
import { StyleSheet, Text, type TextInputInstance } from 'react-native';
import { act, fireEvent, render, screen, userEvent } from '../../test/render';
import { NumericInput } from './numeric-input';

describe('NumericInput', () => {
  it('reports a typed number and ignores other characters', async () => {
    const onValueChange = jest.fn();
    const user = userEvent.setup();
    await render(<NumericInput accessibilityLabel="Amount" onValueChange={onValueChange} />);

    await user.type(screen.getByLabelText('Amount'), '12a');

    expect(onValueChange).toHaveBeenLastCalledWith(12);
    expect(onValueChange).not.toHaveBeenCalledWith(null);
  });

  it('holds the value its owner gives it when controlled', async () => {
    const user = userEvent.setup();
    function Controlled() {
      const [value, setValue] = useState<number | null>(null);
      return <NumericInput accessibilityLabel="Amount" value={value} onValueChange={setValue} />;
    }
    await render(<Controlled />);

    await user.type(screen.getByLabelText('Amount'), '4');

    expect(screen.getByDisplayValue('4')).toBeOnTheScreen();
  });

  it('steps within min and max', async () => {
    const onValueChange = jest.fn();
    const user = userEvent.setup();
    await render(
      <NumericInput
        accessibilityLabel="Amount"
        value={1}
        min={0}
        max={2}
        showSteppers
        onValueChange={onValueChange}
      />
    );

    await user.press(screen.getByRole('button', { name: 'Increase value' }));
    expect(onValueChange).toHaveBeenLastCalledWith(2);

    await user.press(screen.getByRole('button', { name: 'Decrease value' }));
    expect(onValueChange).toHaveBeenLastCalledWith(0);
  });

  it('keeps stepping while a stepper is held, and stops at the bound', async () => {
    jest.useFakeTimers();
    try {
      const seen: number[] = [];
      function Guests() {
        const [value, setValue] = useState<number | null>(1);
        return (
          <NumericInput
            accessibilityLabel="Guests"
            value={value}
            max={6}
            showSteppers
            onValueChange={(next) => {
              if (next !== null) seen.push(next);
              setValue(next);
            }}
          />
        );
      }
      await render(<Guests />);
      const plus = screen.getByRole('button', { name: 'Increase value' });
      await fireEvent(plus, 'pressIn');
      // The hold starts after 400 ms, then steps every 90 ms; a phone renders in between.
      const hold = async (ms: number) =>
        act(async () => {
          jest.advanceTimersByTime(ms);
        });
      for (const ms of [400, 90, 90]) await hold(ms);
      await fireEvent(plus, 'pressOut');
      await fireEvent.press(plus);
      expect(seen).toEqual([2, 3, 4]);

      // Held past the bound: it stops at 6, and the disabled stepper ends the hold.
      await fireEvent(plus, 'pressIn');
      for (let tick = 0; tick < 10; tick += 1) await hold(tick === 0 ? 400 : 90);
      expect(seen.at(-1)).toBe(6);
      expect(plus).toBeDisabled();
    } finally {
      jest.useRealTimers();
    }
  });

  it('disables a stepper that would leave the range', async () => {
    await render(
      <NumericInput accessibilityLabel="Amount" value={2} min={0} max={2} showSteppers />
    );

    expect(screen.getByRole('button', { name: 'Increase value' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Decrease value' })).not.toBeDisabled();
  });

  it('ignores input while not editable', async () => {
    const onValueChange = jest.fn();
    const user = userEvent.setup();
    await render(
      <NumericInput accessibilityLabel="Amount" editable={false} onValueChange={onValueChange} />
    );

    await user.type(screen.getByLabelText('Amount'), '5');

    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Amount')).toBeDisabled();
  });

  it('renders prefix and suffix content', async () => {
    await render(
      <NumericInput accessibilityLabel="Amount" prefix={<Text>$</Text>} suffix={<Text>USD</Text>} />
    );
    expect(screen.getByText('$')).toBeOnTheScreen();
    expect(screen.getByText('USD')).toBeOnTheScreen();
  });

  it('forwards its ref to the text input', async () => {
    const ref = createRef<TextInputInstance>();
    await render(<NumericInput ref={ref} accessibilityLabel="Amount" />);
    expect(ref.current).not.toBeNull();
  });

  it('lets a size class set the figure, so an amount field can be large', async () => {
    await render(<NumericInput accessibilityLabel="Amount" inputClassName="text-5xl" />);
    const style = [screen.getByLabelText('Amount').props.style].flat(3);
    expect(style.some((part) => part && 'fontSize' in part)).toBe(false);
  });

  it('keeps a decimal point while a controlled amount is typed', async () => {
    const user = userEvent.setup();
    const onValueChange = jest.fn();
    function Controlled() {
      const [value, setValue] = useState<number | null>(null);
      return (
        <NumericInput
          accessibilityLabel="Amount"
          value={value}
          step={0.01}
          onValueChange={(next) => {
            onValueChange(next);
            setValue(next);
          }}
        />
      );
    }
    await render(<Controlled />);

    await user.type(screen.getByLabelText('Amount'), '24.50');

    expect(onValueChange).toHaveBeenLastCalledWith(24.5);
    // Leaving the field tidies it to the number.
    expect(screen.getByDisplayValue('24.5')).toBeOnTheScreen();
  });

  it('shows a new value its owner sets', async () => {
    function Owner() {
      const [value, setValue] = useState<number | null>(3);
      return (
        <>
          <NumericInput accessibilityLabel="Amount" value={value} onValueChange={setValue} />
          <Text onPress={() => setValue(10)}>Set ten</Text>
        </>
      );
    }
    const user = userEvent.setup();
    await render(<Owner />);
    await user.press(screen.getByText('Set ten'));
    expect(screen.getByDisplayValue('10')).toBeOnTheScreen();
  });

  it('never carries a line height, so a large amount field leaves none behind', async () => {
    await render(<NumericInput accessibilityLabel="Amount" style={{ lineHeight: 60 }} />);
    const style = StyleSheet.flatten(screen.getByLabelText('Amount').props.style);
    expect(style.lineHeight).toBeUndefined();
  });

  it('keeps a typed figure finer than the step', async () => {
    const onValueChange = jest.fn();
    const user = userEvent.setup();
    await render(<NumericInput accessibilityLabel="Price" onValueChange={onValueChange} />);

    await user.type(screen.getByLabelText('Price'), '12.99');

    expect(onValueChange).toHaveBeenLastCalledWith(12.99);
    expect(screen.getByDisplayValue('12.99')).toBeOnTheScreen();
  });

  it("steps by a fractional step past one at the step's precision", async () => {
    const onValueChange = jest.fn();
    const user = userEvent.setup();
    await render(
      <NumericInput
        accessibilityLabel="Hours"
        defaultValue={2.5}
        step={2.5}
        showSteppers
        onValueChange={onValueChange}
      />
    );

    await user.press(screen.getByRole('button', { name: 'Increase value' }));
    expect(onValueChange).toHaveBeenLastCalledWith(5);
    await user.clear(screen.getByLabelText('Hours'));
    await user.type(screen.getByLabelText('Hours'), '3.5');
    expect(onValueChange).toHaveBeenLastCalledWith(3.5);
    await user.press(screen.getByRole('button', { name: 'Increase value' }));
    expect(onValueChange).toHaveBeenLastCalledWith(6);
  });

  it('steps a decimal value without float noise', async () => {
    const onValueChange = jest.fn();
    const user = userEvent.setup();
    await render(
      <NumericInput
        accessibilityLabel="Weight"
        defaultValue={72.8}
        step={0.1}
        showSteppers
        onValueChange={onValueChange}
      />
    );
    await user.press(screen.getByRole('button', { name: 'Increase value' }));
    expect(onValueChange).toHaveBeenLastCalledWith(72.9);
  });

  it('clamps a typed value into range before the submit handler runs', async () => {
    const seen: (number | null)[] = [];
    let latest: number | null = null;
    const user = userEvent.setup();
    await render(
      <NumericInput
        accessibilityLabel="Guests"
        min={1}
        max={12}
        onValueChange={(next) => {
          latest = next;
        }}
        onSubmitEditing={() => seen.push(latest)}
      />
    );

    await user.type(screen.getByLabelText('Guests'), '40', { submitEditing: true });

    expect(seen).toEqual([12]);
    expect(latest).toBe(12);
    expect(screen.getByDisplayValue('12')).toBeOnTheScreen();
  });

  it('reports a figure in range once, not again when the field is submitted and left', async () => {
    const onValueChange = jest.fn();
    const user = userEvent.setup();
    await render(
      <NumericInput accessibilityLabel="Guests" min={1} max={12} onValueChange={onValueChange} />
    );

    await user.type(screen.getByLabelText('Guests'), '4', { submitEditing: true });

    expect(onValueChange.mock.calls).toEqual([[4]]);
  });
});
