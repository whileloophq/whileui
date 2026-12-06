import { createRef, useState } from 'react';
import { StyleSheet, Text, type TextInputInstance } from 'react-native';
import { render, screen, userEvent } from '../../test/render';
import { Input } from './input';

describe('Input', () => {
  it('renders its placeholder', async () => {
    await render(<Input placeholder="Email" />);
    expect(screen.getByPlaceholderText('Email')).toBeOnTheScreen();
  });

  it('reports each keystroke to onChangeText', async () => {
    const onChangeText = jest.fn();
    const user = userEvent.setup();
    await render(<Input placeholder="Email" onChangeText={onChangeText} />);

    await user.type(screen.getByPlaceholderText('Email'), 'hi');

    expect(onChangeText).toHaveBeenLastCalledWith('hi');
  });

  it('holds the value its owner gives it when controlled', async () => {
    const user = userEvent.setup();
    function Controlled() {
      const [value, setValue] = useState('');
      return <Input placeholder="Email" value={value} onChangeText={setValue} />;
    }
    await render(<Controlled />);

    await user.type(screen.getByPlaceholderText('Email'), 'ab');

    expect(screen.getByDisplayValue('ab')).toBeOnTheScreen();
  });

  it('ignores input while not editable', async () => {
    const onChangeText = jest.fn();
    const user = userEvent.setup();
    await render(<Input placeholder="Email" editable={false} onChangeText={onChangeText} />);

    await user.type(screen.getByPlaceholderText('Email'), 'hi');

    expect(onChangeText).not.toHaveBeenCalled();
  });

  it('reports its disabled state to assistive technology while not editable', async () => {
    await render(<Input placeholder="Email" editable={false} />);
    expect(screen.getByPlaceholderText('Email')).toBeDisabled();
  });

  it('says it is invalid when it shows the error variant', async () => {
    await render(<Input accessibilityLabel="Email" variant="error" />);
    expect(screen.getByLabelText('Email').props['aria-invalid']).toBe(true);
  });

  it('renders prefix and suffix content', async () => {
    await render(<Input placeholder="Amount" prefix={<Text>$</Text>} suffix={<Text>USD</Text>} />);
    expect(screen.getByText('$')).toBeOnTheScreen();
    expect(screen.getByText('USD')).toBeOnTheScreen();
  });

  it('forwards its ref to the text input', async () => {
    const ref = createRef<TextInputInstance>();
    await render(<Input ref={ref} placeholder="Email" />);
    expect(ref.current).not.toBeNull();
  });

  it('never carries a line height on a single-line field, which iOS would leave behind', async () => {
    await render(<Input accessibilityLabel="Search" style={{ lineHeight: 60, color: 'red' }} />);
    const style = StyleSheet.flatten(screen.getByLabelText('Search').props.style);
    // A reused native field keeps the line height for its placeholder, half a line low.
    expect(style.lineHeight).toBeUndefined();
    // The caller's style is merged with the token style, not swapped in for it.
    expect(style.color).toBe('red');
    expect(style.fontSize).toEqual(expect.any(Number));
  });
});
