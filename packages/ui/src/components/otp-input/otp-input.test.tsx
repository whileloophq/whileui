import { useState } from 'react';
import { fireEvent, render, screen, userEvent } from '../../test/render';
import { nextTask } from '../../test/async';
import { MotionProvider } from '../../lib/motion-policy';
import { OTPInput } from './otp-input';

// The module object the component calls through; a namespace import is a copy of it.
const Reanimated =
  jest.requireMock<typeof import('react-native-reanimated')>('react-native-reanimated');
const withRepeat = jest.spyOn(Reanimated, 'withRepeat');
const cancelAnimation = jest.spyOn(Reanimated, 'cancelAnimation');

const label = (length = 6) => `Enter ${length}-digit verification code`;

describe('OTPInput', () => {
  it('names itself for assistive technology, including its length', async () => {
    await render(<OTPInput length={4} />);
    expect(screen.getByLabelText(label(4))).toBeOnTheScreen();
  });

  // Below 0.01 alpha an iOS view takes no touches, and iOS and Android both leave it out
  // of the accessibility tree: the cells did nothing and screen readers missed the field.
  it('keeps the hidden field touchable and reachable', async () => {
    const { StyleSheet } = jest.requireActual('react-native');
    await render(<OTPInput />);
    const { opacity } = StyleSheet.flatten(screen.getByLabelText(label()).props.style);
    expect(opacity).toBeGreaterThanOrEqual(0.01);
  });

  it('renders the digits it has been given', async () => {
    await render(<OTPInput value="123" />);
    expect(screen.getByText('1')).toBeOnTheScreen();
    expect(screen.getByText('2')).toBeOnTheScreen();
    expect(screen.getByText('3')).toBeOnTheScreen();
  });

  it('masks digits when secure', async () => {
    await render(<OTPInput value="12" secure />);
    expect(screen.queryByText('1')).not.toBeOnTheScreen();
    expect(screen.getAllByText('●')).toHaveLength(2);
  });

  it('reports the code as it is typed', async () => {
    const onValueChange = jest.fn();
    const user = userEvent.setup();
    await render(<OTPInput onValueChange={onValueChange} />);

    await user.type(screen.getByLabelText(label()), '12');

    expect(onValueChange).toHaveBeenLastCalledWith('12');
  });

  it('discards non-digit characters', async () => {
    const onValueChange = jest.fn();
    const user = userEvent.setup();
    await render(<OTPInput onValueChange={onValueChange} />);

    await user.type(screen.getByLabelText(label()), '1a2');

    expect(onValueChange).toHaveBeenLastCalledWith('12');
  });

  it('truncates a pasted code longer than its length', async () => {
    const onValueChange = jest.fn();
    const user = userEvent.setup();
    await render(<OTPInput length={4} onValueChange={onValueChange} />);

    await user.paste(screen.getByLabelText(label(4)), '1234567');

    expect(onValueChange).toHaveBeenLastCalledWith('1234');
  });

  it('calls onComplete once the last digit arrives', async () => {
    const onComplete = jest.fn();
    const user = userEvent.setup();
    function Controlled() {
      const [value, setValue] = useState('');
      return <OTPInput length={4} value={value} onValueChange={setValue} onComplete={onComplete} />;
    }
    await render(<Controlled />);

    await user.type(screen.getByLabelText(label(4)), '123');
    expect(onComplete).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText(label(4)), '4');
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith('1234');
  });

  it('stays editable after being filled, so a wrong code can be corrected', async () => {
    const onValueChange = jest.fn();
    const user = userEvent.setup();
    function Controlled() {
      const [value, setValue] = useState('');
      return (
        <OTPInput
          length={4}
          value={value}
          onValueChange={(next) => {
            setValue(next);
            onValueChange(next);
          }}
        />
      );
    }
    await render(<Controlled />);
    const field = screen.getByLabelText(label(4));

    await user.type(field, '1234');
    await user.clear(field);

    expect(onValueChange).toHaveBeenLastCalledWith('');
  });

  // `void onComplete(code)`: a code the server refused went unhandled.
  it('takes a rejected code and stays editable for the next one', async () => {
    const onComplete = jest.fn(() => Promise.reject(new Error('That code has expired.')));
    const user = userEvent.setup();
    function Controlled() {
      const [value, setValue] = useState('');
      return <OTPInput length={4} value={value} onValueChange={setValue} onComplete={onComplete} />;
    }
    await render(<Controlled />);
    const field = screen.getByLabelText(label(4));

    await user.type(field, '1234');
    await nextTask();
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(field).toBeEnabled();
    await user.clear(field);
    await user.type(field, '5678');
    await nextTask();
    expect(onComplete).toHaveBeenLastCalledWith('5678');
  });

  it('ignores input while disabled', async () => {
    const onValueChange = jest.fn();
    const user = userEvent.setup();
    await render(<OTPInput disabled onValueChange={onValueChange} />);

    await user.type(screen.getByLabelText(label()), '12');

    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("names the field with the caller's label, and marks it invalid and disabled", async () => {
    await render(<OTPInput aria-label="Sign-in code" variant="error" disabled />);
    const field = screen.getByLabelText('Sign-in code');
    expect(field.props.onChangeText).toBeDefined();
    expect(field.props['aria-invalid']).toBe(true);
    expect(field.props['aria-disabled']).toBe(true);
    expect(screen.queryByLabelText(label())).toBeNull();
  });

  it('takes accessibilityLabel the same way', async () => {
    await render(<OTPInput accessibilityLabel="Card code" length={4} />);
    const field = screen.getByLabelText('Card code');
    expect(field.props.onChangeText).toBeDefined();
    expect(field.props['aria-invalid']).toBe(false);
  });

  it('blinks its cursor on the animation clock, with no timer, and stops it when unmounted', async () => {
    const setInterval = jest.spyOn(global, 'setInterval');
    const { unmount } = await render(
      <MotionProvider mode="full">
        <OTPInput />
      </MotionProvider>
    );
    // The blinking cursor only exists while focused.
    await fireEvent(screen.getByLabelText(label()), 'focus');
    expect(withRepeat).toHaveBeenCalledTimes(1);
    expect(setInterval).not.toHaveBeenCalled();
    await unmount();
    expect(cancelAnimation).toHaveBeenCalled();
    setInterval.mockRestore();
  });

  it('holds its cursor still when motion is reduced', async () => {
    await render(
      <MotionProvider mode="reduced">
        <OTPInput />
      </MotionProvider>
    );
    await fireEvent(screen.getByLabelText(label()), 'focus');
    expect(withRepeat).not.toHaveBeenCalled();
  });
});
