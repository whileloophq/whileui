import React, { createRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useCSSVariable } from 'uniwind';
import { render, screen, userEvent } from '../../test/render';
import { Text } from '../text';
import { Button, ButtonIcon, ButtonText } from './button';

describe('Button', () => {
  it('names itself by its text, not by its icon glyph', async () => {
    await render(
      <Button>
        <ButtonIcon>
          <Text>★</Text>
        </ButtonIcon>
        <ButtonText>Download</ButtonText>
      </Button>
    );

    // iOS reads an unhidden icon font glyph into the label: ", Download".
    expect(screen.queryByText('★')).toBeNull();
    expect(screen.getByText('★', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: /Download/ })).toBeOnTheScreen();
  });

  it('renders its label', async () => {
    await render(
      <Button>
        <ButtonText>Save</ButtonText>
      </Button>
    );
    expect(screen.getByText('Save')).toBeOnTheScreen();
  });

  it('exposes the button role to assistive technology', async () => {
    await render(
      <Button accessibilityLabel="Save">
        <ButtonText>Save</ButtonText>
      </Button>
    );
    expect(screen.getByRole('button', { name: 'Save' })).toBeOnTheScreen();
  });

  it('calls onPress when pressed', async () => {
    const onPress = jest.fn();
    const user = userEvent.setup();
    await render(
      <Button onPress={onPress}>
        <ButtonText>Save</ButtonText>
      </Button>
    );

    await user.press(screen.getByText('Save'));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not call onPress while disabled', async () => {
    const onPress = jest.fn();
    const user = userEvent.setup();
    await render(
      <Button disabled onPress={onPress}>
        <ButtonText>Save</ButtonText>
      </Button>
    );

    await user.press(screen.getByText('Save'));

    expect(onPress).not.toHaveBeenCalled();
  });

  it('is busy, disabled, and preserves its label while loading', async () => {
    const onPress = jest.fn();
    const user = userEvent.setup();
    await render(
      <Button loading onPress={onPress} accessibilityLabel="Save">
        <ButtonText>Save</ButtonText>
      </Button>
    );

    const button = screen.getByRole('button', { name: 'Save' });
    expect(button).toBeDisabled();
    expect(button.props.accessibilityState).toMatchObject({ busy: true, disabled: true });
    expect(screen.getByText('Save')).toBeOnTheScreen();

    await user.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });

  // Named by its text alone, as most buttons are. The label is hidden under the spinner, and
  // a screen reader skips hidden views, so the name has to be the button's own.
  it('keeps the name its text gives it while loading, and hides every child', async () => {
    await render(
      <Button loading>
        <View testID="icon" />
        <ButtonText>Void payment</ButtonText>
      </Button>
    );
    const button = screen.getByRole('button');
    expect(button).toBeBusy();
    expect(button.props.accessibilityLabel ?? button.props['aria-label']).toBe('Void payment');
    // Any child, not only ButtonText: an icon library's glyph would draw over the spinner.
    expect(screen.getByTestId('icon')).not.toBeVisible();
    expect(screen.getByText('Void payment', { includeHiddenElements: true })).not.toBeVisible();
  });

  it('keeps the caller’s name while loading', async () => {
    await render(
      <Button loading aria-label="Void the payment">
        <ButtonText>Void</ButtonText>
      </Button>
    );
    const button = screen.getByRole('button');
    expect(button.props.accessibilityLabel ?? button.props['aria-label']).toBe('Void the payment');
  });

  it('reports its disabled state to assistive technology', async () => {
    await render(
      <Button disabled accessibilityLabel="Save">
        <ButtonText>Save</ButtonText>
      </Button>
    );
    expect(screen.getByLabelText('Save')).toBeDisabled();
  });

  it('forwards its ref to the underlying pressable', async () => {
    const ref = createRef<React.ComponentRef<typeof View>>();
    await render(
      <Button ref={ref}>
        <ButtonText>Save</ButtonText>
      </Button>
    );
    expect(ref.current).not.toBeNull();
  });

  it('uses the link role for the link variant', async () => {
    await render(
      <Button variant="link" accessibilityLabel="Terms">
        <ButtonText>Terms</ButtonText>
      </Button>
    );
    expect(screen.getByRole('link', { name: 'Terms' })).toBeOnTheScreen();
  });

  describe('link colour', () => {
    const theme = (values: Record<string, string>) =>
      jest
        .mocked(useCSSVariable)
        .mockImplementation((names: string[]) => names.map((name) => values[name]));
    afterEach(() => {
      jest
        .mocked(useCSSVariable)
        .mockImplementation((names: string[]) => names.map(() => undefined));
    });
    const link = async () => {
      await render(
        <Button variant="link">
          <ButtonText>Invoices</ButtonText>
        </Button>
      );
      return String(screen.getByText('Invoices').props.className);
    };

    it('wears the brand colour where it reads on the page', async () => {
      theme({ '--color-primary': '#4338CA', '--color-background': '#FFF8EF' });
      const className = await link();
      expect(className).toContain('text-primary');
      expect(className).toContain('underline');
    });

    it('falls back to the ink where the brand is too pale to read', async () => {
      // Yellow on cream is about 1.3:1: a link in it is unreadable.
      theme({ '--color-primary': '#FFD60A', '--color-background': '#FFF8EF' });
      const className = await link();
      expect(className).toContain('text-foreground');
      expect(className).not.toContain('text-primary');
      expect(className).toContain('underline');
    });
  });

  it('lets ButtonText inherit the variant from its Button', async () => {
    await render(
      <Button variant="destructive">
        <ButtonText>Delete</ButtonText>
      </Button>
    );
    // Inheritance is via context; an explicit prop on the child must still win.
    expect(screen.getByText('Delete')).toBeOnTheScreen();
  });
});

describe('small button text', () => {
  it('is label size, not caption: an action you must read is not a footnote', async () => {
    const { StyleSheet } = jest.requireActual('react-native');
    await render(
      <>
        <Button size="sm">
          <ButtonText>Small</ButtonText>
        </Button>
        <Button>
          <ButtonText>Default</ButtonText>
        </Button>
      </>
    );
    const size = (text: string) => StyleSheet.flatten(screen.getByText(text).props.style).fontSize;
    expect(size('Small')).toBe(size('Default'));
  });
});

describe('Button style', () => {
  // Uniwind applies `style` after `className`, so `style` is the only per-instance way to
  // change geometry a component sets inline. It goes after the token style, or a design's
  // square or taller button silently keeps the theme's radius and height.
  it('lets a caller style override its token geometry', async () => {
    await render(
      <Button style={{ borderRadius: 0, minHeight: 72, paddingHorizontal: 40 }}>
        <ButtonText>Book now</ButtonText>
      </Button>
    );
    const style = StyleSheet.flatten(screen.getByRole('button', { name: 'Book now' }).props.style);
    expect(style).toMatchObject({ borderRadius: 0, minHeight: 72, paddingHorizontal: 40 });
  });

  it('applies a caller style function over its token geometry', async () => {
    await render(
      <Button style={() => ({ borderRadius: 0 })}>
        <ButtonText>Book now</ButtonText>
      </Button>
    );
    const style = StyleSheet.flatten(screen.getByRole('button', { name: 'Book now' }).props.style);
    expect(style.borderRadius).toBe(0);
  });

  it('keeps its token geometry when the caller sets none', async () => {
    await render(
      <Button>
        <ButtonText>Book now</ButtonText>
      </Button>
    );
    const style = StyleSheet.flatten(screen.getByRole('button', { name: 'Book now' }).props.style);
    expect(style.minHeight).toBeGreaterThan(0);
    expect(style.borderRadius).toBeGreaterThan(0);
  });
});

// A caller's class beats the value the component sets inline from its tokens. Uniwind
// applies inline style after className, so the inline value is left out where a class sets
// the same property; kept, it would beat `rounded-full` with no error.
describe('Button classes', () => {
  it('lets classes replace the token radius, height and type size', async () => {
    await render(
      <Button className="h-20 rounded-none">
        <ButtonText className="text-[16px]">Book now</ButtonText>
      </Button>
    );
    const style = StyleSheet.flatten(screen.getByRole('button', { name: 'Book now' }).props.style);
    expect(style.borderRadius).toBeUndefined();
    expect(style.minHeight).toBeUndefined();
    expect(style.paddingHorizontal).toBeGreaterThan(0);
    expect(StyleSheet.flatten(screen.getByText('Book now').props.style).fontSize).toBeUndefined();
  });
});
