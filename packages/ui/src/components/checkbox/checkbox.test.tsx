import { createRef } from 'react';
import { StyleSheet, View, type PressableInstance } from 'react-native';
import { fireEvent, render, screen } from '../../test/render';
import { Checkbox } from './checkbox';
import { Text } from '../text';

describe('Checkbox', () => {
  it('draws a tick only while checked, and announces the state', async () => {
    const onCheckedChange = jest.fn();
    await render(<Checkbox accessibilityLabel="Rin" onCheckedChange={onCheckedChange} />);
    const box = screen.getByRole('checkbox', { name: 'Rin' });

    expect(box).not.toBeChecked();
    expect(screen.queryByTestId('checkbox-tick')).toBeNull();

    await fireEvent.press(box);
    expect(onCheckedChange).toHaveBeenCalledWith(true);
    expect(box).toBeChecked();
    expect(screen.getByTestId('checkbox-tick')).toBeOnTheScreen();
  });
});

describe('Checkbox with a label', () => {
  it('is one checkbox named by its label, toggled by pressing the text', async () => {
    const onCheckedChange = jest.fn();
    await render(
      <Checkbox
        label="Show archived groups"
        description="Groups you closed stay out of totals."
        onCheckedChange={onCheckedChange}
      />
    );

    expect(screen.getAllByRole('checkbox')).toHaveLength(1);
    const box = screen.getByRole('checkbox', { name: /Show archived groups/ });
    expect(screen.getByText('Groups you closed stay out of totals.')).toBeOnTheScreen();

    await fireEvent.press(screen.getByText('Show archived groups'));
    expect(onCheckedChange).toHaveBeenCalledWith(true);
    expect(box).toBeChecked();
  });
});

describe('naming an unlabelled checkbox', () => {
  it('puts accessibilityLabel and testID on the element that is the checkbox', async () => {
    await render(<Checkbox accessibilityLabel="Accept terms" testID="terms" />);
    const control = screen.getByRole('checkbox');
    expect(control.props.accessibilityLabel).toBe('Accept terms');
    expect(screen.getByTestId('terms')).toBe(control);
  });
});

describe("a class on Checkbox's box", () => {
  it("beats the theme's radius and leaves its border", async () => {
    await render(<Checkbox accessibilityLabel="Rin" className="rounded-full" />);
    const [box] = screen.getByRole('checkbox').children as { props: Record<string, unknown> }[];
    const style = StyleSheet.flatten(box!.props.style as never) ?? {};
    expect(style.borderRadius).toBeUndefined();
    expect(style.borderWidth).toBeGreaterThan(0);
  });

  it('hands its ref to the control, for focus and measuring', async () => {
    const ref = createRef<PressableInstance>();
    await render(<Checkbox ref={ref} accessibilityLabel="Notify me" />);
    expect(ref.current).not.toBeNull();
    expect(screen.getByRole('checkbox', { name: 'Notify me' })).toBeOnTheScreen();
  });
});

// A person's row in a split holds their avatar, which a string label could not: apps hid
// a checkbox inside their own pressable to draw it, a checkbox inside a control.
describe('Checkbox with something before its label', () => {
  it('stays one checkbox named by its label, and the whole row toggles it', async () => {
    const onCheckedChange = jest.fn();
    await render(
      <Checkbox
        label="Ash Khatri"
        leading={<Text testID="avatar">AK</Text>}
        onCheckedChange={onCheckedChange}
      />
    );
    const box = screen.getByRole('checkbox', { name: 'Ash Khatri' });
    expect(screen.getAllByRole('checkbox')).toHaveLength(1);
    expect(screen.queryByTestId('avatar')).toBeNull();
    await fireEvent.press(box);
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });
});

describe('Checkbox with something before its label and a name of its own', () => {
  it('takes the caller’s accessibilityLabel over the name it builds', async () => {
    await render(
      <Checkbox
        label="Ash Khatri"
        description="Owner"
        leading={<View />}
        accessibilityLabel="Ash Khatri, can edit"
        onCheckedChange={() => {}}
      />
    );
    const control = screen.getByRole('checkbox');
    // React Native reads `aria-label` before `accessibilityLabel`.
    expect(control.props['aria-label'] ?? control.props.accessibilityLabel).toBe(
      'Ash Khatri, can edit'
    );
  });
});
