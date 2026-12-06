import { createRef } from 'react';
import {
  AccessibilityInfo,
  Platform,
  StyleSheet,
  Text,
  type TextInputInstance,
} from 'react-native';
import { fireEvent, render, screen } from '../../test/render';
import { INTERACTION_TOKENS } from '../../lib/interaction-tokens';
import { FormControl, FormField, FormHint, FormLabel, FormMessage } from './form-field';
import { Input } from '../input';
import { NumericInput } from '../numeric-input';
import { Textarea } from '../textarea';
import { Select, SelectTrigger, SelectValue } from '../select';

describe('FormField', () => {
  it('renders the label, hint, and message', async () => {
    await render(
      <FormField>
        <FormLabel>Email</FormLabel>
        <FormControl>
          <FormHint>Work address</FormHint>
        </FormControl>
        <FormMessage>Required</FormMessage>
      </FormField>
    );

    expect(screen.getByText('Email')).toBeOnTheScreen();
    expect(screen.getByText('Work address')).toBeOnTheScreen();
    expect(screen.getByText('Required')).toBeOnTheScreen();
  });

  it('marks a required field', async () => {
    await render(
      <FormField required>
        <FormLabel>Email</FormLabel>
      </FormField>
    );

    // Shown, but hidden from assistive technology: the control announces required.
    expect(screen.getByText(' *', { includeHiddenElements: true })).toBeOnTheScreen();
  });

  it('renders nothing for an empty message', async () => {
    await render(
      <FormField>
        <FormMessage>{undefined}</FormMessage>
      </FormField>
    );

    expect(screen.queryByText('Required')).not.toBeOnTheScreen();
  });

  it('uses the destructive label when invalid', async () => {
    await render(
      <FormField invalid>
        <FormLabel>Email</FormLabel>
      </FormField>
    );

    expect(screen.getByText('Email').props.className).toContain('text-destructive');
  });

  it('fades a disabled field with the soft disabled opacity', async () => {
    await render(
      <FormField testID="field" disabled>
        <FormLabel>Email</FormLabel>
      </FormField>
    );

    expect(StyleSheet.flatten(screen.getByTestId('field').props.style)).toEqual({
      opacity: INTERACTION_TOKENS.disabledOpacitySoft,
    });
    expect(screen.getByText('Email').props.className).toContain('text-muted-foreground');
  });

  it('passes disabled state to its editable controls', async () => {
    await render(
      <FormField disabled>
        <Input placeholder="Email" />
        <Textarea placeholder="Notes" />
        <NumericInput accessibilityLabel="Amount" />
      </FormField>
    );

    expect(screen.getByPlaceholderText('Email')).toBeDisabled();
    expect(screen.getByPlaceholderText('Notes')).toBeDisabled();
    expect(screen.getByLabelText('Amount')).toBeDisabled();
  });

  it('passes invalid state to its controls while explicit props take precedence', async () => {
    await render(
      <FormField invalid disabled>
        <Input placeholder="Inherited" />
        <Input placeholder="Override" variant="plain" editable />
      </FormField>
    );

    expect(screen.getByPlaceholderText('Inherited').props['aria-invalid']).toBe(true);
    expect(screen.getByPlaceholderText('Override').props['aria-invalid']).toBe(true);
    expect(screen.getByPlaceholderText('Override')).not.toBeDisabled();
  });

  it('passes disabled and invalid state through the select compound control', async () => {
    await render(
      <FormField invalid disabled>
        <Select>
          <SelectTrigger accessibilityLabel="Plan">
            <SelectValue />
          </SelectTrigger>
        </Select>
      </FormField>
    );

    const trigger = screen.getByLabelText('Plan');
    expect(trigger).toBeDisabled();
    expect(trigger.props['aria-invalid']).toBe(true);
  });

  it('names each text control by its FormLabel', async () => {
    // Without the link a NumericInput has no name at all, and an Input is named only by
    // its placeholder, which disappears once the user types.
    await render(
      <>
        <FormField>
          <FormLabel>Weight</FormLabel>
          <NumericInput value={72} />
        </FormField>
        <FormField>
          <FormLabel>Bio</FormLabel>
          <Textarea />
        </FormField>
        <FormField>
          <FormLabel>Email</FormLabel>
          <Input placeholder="you@company.com" />
        </FormField>
      </>
    );

    expect(screen.getByLabelText('Weight')).toBeOnTheScreen();
    expect(screen.getByLabelText('Bio')).toBeOnTheScreen();
    expect(screen.getByLabelText('Email')).toBeOnTheScreen();
  });

  it('announces required once, without the asterisk', async () => {
    await render(
      <FormField required>
        <FormLabel>Email</FormLabel>
        <Input />
      </FormField>
    );

    expect(screen.queryByText('*', { exact: false })).toBeNull();
    // RNTL resolves labelled-by from the label's raw text ("Email *"), so match loosely
    // and pick the field out from the label itself.
    const field = screen
      .getAllByLabelText('Email', { exact: false })
      .find((node) => node.props['aria-required']);
    expect(field).toBeDefined();
    // iOS reads the label's whole string, nested asterisk included, unless it is named.
    // The label is hidden on iOS, where the field carries its name, so query it as hidden.
    expect(
      screen.getByText('Email', { exact: false, includeHiddenElements: true }).props
        .accessibilityLabel
    ).toBe('Email');
  });

  it("keeps a caller's own label link, in React Native's older form too", async () => {
    await render(
      <FormField>
        <FormLabel>Amount</FormLabel>
        <Text nativeID="own-label">Amount in dollars</Text>
        <NumericInput value={5} accessibilityLabelledBy="own-label" />
      </FormField>
    );

    expect(screen.getByLabelText('Amount in dollars')).toBeOnTheScreen();
    expect(screen.queryAllByLabelText('Amount', { exact: true })).toHaveLength(0);
  });

  it("keeps the caller's own label", async () => {
    await render(
      <FormField>
        <FormLabel>Amount</FormLabel>
        <NumericInput value={5} accessibilityLabel="Amount in dollars" />
      </FormField>
    );

    expect(screen.getByLabelText('Amount in dollars')).toBeOnTheScreen();
  });
  it('focuses its text field when the label is pressed, as a label does on the web', async () => {
    // A tap on plain text closes the keyboard, and a sheet drops back down with it; the
    // label hands the tap to its field instead.
    const email = createRef<TextInputInstance>();
    const bio = createRef<TextInputInstance>();
    const weight = createRef<TextInputInstance>();
    await render(
      <>
        <FormField>
          <FormLabel>Email</FormLabel>
          <Input ref={email} />
        </FormField>
        <FormField>
          <FormLabel>Bio</FormLabel>
          <Textarea ref={bio} />
        </FormField>
        <FormField>
          <FormLabel>Weight</FormLabel>
          <NumericInput ref={weight} value={72} />
        </FormField>
      </>
    );

    // Every TextInput shares one mocked `focus` here, so the call's `this` says which
    // field it reached.
    const focus = jest.spyOn(email.current!, 'focus');
    for (const [label, ref] of [
      ['Email', email],
      ['Bio', bio],
      ['Weight', weight],
    ] as const) {
      focus.mockClear();
      await fireEvent.press(screen.getByText(label, { includeHiddenElements: true }));
      expect(focus.mock.contexts.map((field) => field === ref.current)).toEqual([true]);
    }
  });

  it('leaves the label plain text where it has no text field to focus', async () => {
    // A pressable Text is announced as actionable on Android, so a label that would do
    // nothing must not be one.
    await render(
      <>
        <FormField>
          <FormLabel>Plan</FormLabel>
          <Select>
            <SelectTrigger accessibilityLabel="Plan">
              <SelectValue />
            </SelectTrigger>
          </Select>
        </FormField>
        <FormField disabled>
          <FormLabel>Locked</FormLabel>
          <Input />
        </FormField>
      </>
    );

    expect(screen.getByText('Plan').props.onPress).toBeUndefined();
    expect(
      screen.getByText('Locked', { includeHiddenElements: true }).props.onPress
    ).toBeUndefined();
  });
  describe('the name a text field announces', () => {
    afterEach(() => jest.restoreAllMocks());

    it('on iOS, is its label, and VoiceOver does not read the label a second time', async () => {
      // iOS has no labelled-by, so the field carries the label's text for the rotor, a tap
      // into the field and Voice Control ("tap Email").
      jest.replaceProperty(Platform, 'OS', 'ios');
      await render(
        <>
          <FormField>
            <FormLabel>Email</FormLabel>
            <Input placeholder="you@company.com" />
          </FormField>
          <FormField disabled>
            <FormLabel>Weight</FormLabel>
            <NumericInput value={72} />
          </FormField>
        </>
      );

      expect(screen.getByLabelText('Email').props.accessibilityLabel).toBe('Email');
      expect(screen.getByText('Email', { includeHiddenElements: true }).props['aria-hidden']).toBe(
        true
      );
      // A disabled field is still named; it is only its label that cannot focus it.
      expect(screen.getByLabelText('Weight').props.accessibilityLabel).toBe('Weight');
    });

    it("on iOS, leaves the label readable where the field has the caller's own name", async () => {
      jest.replaceProperty(Platform, 'OS', 'ios');
      await render(
        <FormField>
          <FormLabel>Amount</FormLabel>
          <NumericInput value={5} accessibilityLabel="Amount in dollars" />
        </FormField>
      );

      expect(screen.getByLabelText('Amount in dollars')).toBeOnTheScreen();
      expect(screen.getByText('Amount').props['aria-hidden']).toBeUndefined();
    });

    it('on Android, stays a link to the label, which TalkBack follows', async () => {
      jest.replaceProperty(Platform, 'OS', 'android');
      await render(
        <FormField>
          <FormLabel>Email</FormLabel>
          <Input />
        </FormField>
      );

      const field = screen.getByLabelText('Email');
      expect(field.props.accessibilityLabel).toBeUndefined();
      expect(field.props['aria-labelledby']).toBeDefined();
      expect(screen.getByText('Email').props['aria-hidden']).toBeUndefined();
    });
  });

  // The field points to its hint and its error, so each is read with the field.
  describe("a field's hint and error message", () => {
    afterEach(() => jest.restoreAllMocks());

    function Email({ error }: { error?: string }) {
      return (
        <FormField invalid={Boolean(error)}>
          <FormLabel>Email</FormLabel>
          <Input />
          <FormHint>We send receipts here</FormHint>
          <FormMessage>{error}</FormMessage>
        </FormField>
      );
    }

    it('on the web, describe every kind of field by id, the message first', async () => {
      jest.replaceProperty(Platform, 'OS', 'web');
      await render(
        <>
          <Email error="Enter an address with an @" />
          <FormField>
            <FormLabel>Notes</FormLabel>
            <Textarea />
            <FormMessage>Too long</FormMessage>
          </FormField>
          <FormField>
            <FormLabel>Seats</FormLabel>
            <NumericInput value={2} />
            <FormHint>Up to 8</FormHint>
          </FormField>
        </>
      );

      const message = screen.getByText('Enter an address with an @');
      const hint = screen.getByText('We send receipts here');
      expect(screen.getByLabelText('Email').props['aria-describedby']).toBe(
        `${message.props.nativeID} ${hint.props.nativeID}`
      );
      expect(screen.getByLabelText('Notes').props['aria-describedby']).toBe(
        screen.getByText('Too long').props.nativeID
      );
      expect(screen.getByLabelText('Seats').props['aria-describedby']).toBe(
        screen.getByText('Up to 8').props.nativeID
      );
    });

    it('on iOS and Android, read as the field’s hint, which follows the message', async () => {
      jest.replaceProperty(Platform, 'OS', 'android');
      await render(<Email />);
      const field = screen.getByLabelText('Email');
      expect(field.props.accessibilityHint).toBe('We send receipts here');

      await screen.rerender(<Email error="Enter an address with an @" />);
      expect(screen.getByLabelText('Email').props.accessibilityHint).toBe(
        'Enter an address with an @. We send receipts here'
      );
      await screen.rerender(<Email />);
      expect(screen.getByLabelText('Email').props.accessibilityHint).toBe('We send receipts here');
    });

    it('mark the field invalid and colour an invalid hint', async () => {
      await render(<Email error="Enter an address with an @" />);
      expect(screen.getByLabelText('Email').props['aria-invalid']).toBe(true);
      // A colour every theme defines; `text-destructive-muted` is in none.
      expect(screen.getByText('We send receipts here').props.className).toContain(
        'text-destructive'
      );
      expect(screen.getByText('We send receipts here').props.className).not.toContain(
        'destructive-muted'
      );
    });

    it('on iOS and Android, announce a message that appears or changes, not one already there', async () => {
      jest.replaceProperty(Platform, 'OS', 'ios');
      const announce = jest
        .spyOn(AccessibilityInfo, 'announceForAccessibility')
        .mockImplementation(() => undefined);
      await render(<Email error="Already wrong" />);
      expect(announce).not.toHaveBeenCalled();

      await screen.rerender(<Email />);
      await screen.rerender(<Email error="Enter an address with an @" />);
      await screen.rerender(<Email error="Enter an address with an @" />);
      await screen.rerender(<Email error="That address is taken" />);
      await screen.rerender(<Email />);
      await screen.rerender(<Email error="That address is taken" />);
      expect(announce.mock.calls).toEqual([
        ['Enter an address with an @'],
        ['That address is taken'],
        ['That address is taken'],
      ]);
    });

    it('on the web, show the message as an alert, which a browser reads as it appears', async () => {
      jest.replaceProperty(Platform, 'OS', 'web');
      const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
      await render(<Email />);
      await screen.rerender(<Email error="Enter an address with an @" />);
      expect(screen.getByText('Enter an address with an @').props.role).toBe('alert');
      // Once on the page: the browser reads the alert itself, so nothing else says it.
      expect(screen.getAllByText('Enter an address with an @')).toHaveLength(1);
      expect(announce).not.toHaveBeenCalled();
    });

    it("keeps a caller's own description", async () => {
      jest.replaceProperty(Platform, 'OS', 'web');
      await render(
        <FormField>
          <FormLabel>Email</FormLabel>
          <Input aria-describedby="terms" />
          <FormHint>We send receipts here</FormHint>
        </FormField>
      );
      expect(screen.getByLabelText('Email').props['aria-describedby']).toBe('terms');
    });
  });

  it("keeps a disabled field dimmed beside the caller's style", async () => {
    await render(
      <FormField testID="field" disabled style={{ marginTop: 6 }}>
        <FormLabel>Email</FormLabel>
      </FormField>
    );
    const style = StyleSheet.flatten(screen.getByTestId('field').props.style);
    expect(style.marginTop).toBe(6);
    expect(style.opacity).toBe(INTERACTION_TOKENS.disabledOpacitySoft);
  });
});
