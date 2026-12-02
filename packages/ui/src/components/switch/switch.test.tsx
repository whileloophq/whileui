import { createRef, useState } from 'react';
import { StyleSheet, View, type PressableInstance } from 'react-native';
import { render, screen, userEvent } from '../../test/render';
import { Switch } from './switch';

describe('Switch', () => {
  it('exposes a switch that starts off', async () => {
    await render(<Switch />);
    expect(screen.getByRole('switch')).not.toBeChecked();
  });

  it('toggles and reports the next value when pressed', async () => {
    const onCheckedChange = jest.fn();
    const user = userEvent.setup();
    await render(<Switch onCheckedChange={onCheckedChange} />);

    await user.press(screen.getByRole('switch'));

    expect(onCheckedChange).toHaveBeenCalledWith(true);
    expect(screen.getByRole('switch')).toBeChecked();
  });

  it('stays on the value its owner gives it', async () => {
    const user = userEvent.setup();
    function Controlled() {
      const [checked, setChecked] = useState(false);
      return <Switch checked={checked} onCheckedChange={setChecked} />;
    }
    await render(<Controlled />);

    await user.press(screen.getByRole('switch'));

    expect(screen.getByRole('switch')).toBeChecked();
  });

  it('does not toggle while disabled', async () => {
    const onCheckedChange = jest.fn();
    const user = userEvent.setup();
    await render(<Switch disabled onCheckedChange={onCheckedChange} />);

    await user.press(screen.getByRole('switch'));

    expect(onCheckedChange).not.toHaveBeenCalled();
    expect(screen.getByRole('switch')).toBeDisabled();
    expect(screen.getByRole('switch')).not.toBeChecked();
  });

  it('starts from defaultChecked', async () => {
    await render(<Switch defaultChecked />);
    expect(screen.getByRole('switch')).toBeChecked();
  });
});

describe('Switch with a label', () => {
  it('is one switch named by its label, toggled by pressing the text', async () => {
    const onCheckedChange = jest.fn();
    const user = userEvent.setup();
    await render(<Switch label="Notify me" onCheckedChange={onCheckedChange} />);

    expect(screen.getAllByRole('switch')).toHaveLength(1);
    await user.press(screen.getByText('Notify me'));

    expect(onCheckedChange).toHaveBeenCalledWith(true);
    expect(screen.getByRole('switch', { name: /Notify me/ })).toBeChecked();
  });
});

describe('naming an unlabelled control', () => {
  it('puts accessibilityLabel and testID on the element that is the switch', async () => {
    // They landed on the inner track, so web named nothing: a browser reads the
    // switch's own aria-label, not one on a child.
    await render(<Switch accessibilityLabel="Dark mode" testID="dark" />);
    const control = screen.getByRole('switch');
    expect(control.props.accessibilityLabel).toBe('Dark mode');
    expect(screen.getByTestId('dark')).toBe(control);
  });
});

describe("a class on Switch's track", () => {
  it("beats the theme's padding and leaves its border", async () => {
    await render(<Switch className="p-[13px]" />);
    const [track] = screen.getByRole('switch').children as { props: Record<string, unknown> }[];
    const style = StyleSheet.flatten(track!.props.style as never) ?? {};
    expect(style.padding).toBeUndefined();
    expect(style.borderWidth).toBeGreaterThan(0);
  });

  it('hands its ref to the control, for focus and measuring', async () => {
    const ref = createRef<PressableInstance>();
    await render(<Switch ref={ref} accessibilityLabel="Notify me" />);
    expect(ref.current).not.toBeNull();
    expect(screen.getByRole('switch', { name: 'Notify me' })).toBeOnTheScreen();
  });
});

describe('Switch with something before its label', () => {
  it('takes the caller’s accessibilityLabel over the name it builds', async () => {
    await render(
      <Switch
        label="Ash Khatri"
        description="Owner"
        leading={<View />}
        accessibilityLabel="Ash Khatri, can edit"
        onCheckedChange={() => {}}
      />
    );
    const control = screen.getByRole('switch');
    // React Native reads `aria-label` before `accessibilityLabel`.
    expect(control.props['aria-label'] ?? control.props.accessibilityLabel).toBe(
      'Ash Khatri, can edit'
    );
  });
});
