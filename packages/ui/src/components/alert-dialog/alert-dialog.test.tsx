import { Alert, Platform, StyleSheet } from 'react-native';
import { FontProvider } from '../../lib/font-context';
import React from 'react';
import { render, screen, userEvent, waitFor } from '../../test/render';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from './alert-dialog';
import { ButtonText } from '../button/button';

function Example(props: Omit<React.ComponentProps<typeof AlertDialog>, 'children'>) {
  return (
    <AlertDialog {...props}>
      <AlertDialogTrigger>
        <ButtonText>Delete</ButtonText>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this item?</AlertDialogTitle>
          <AlertDialogDescription>This cannot be undone.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep</AlertDialogCancel>
          <AlertDialogAction>Delete</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

describe('AlertDialog', () => {
  it('stays closed until asked to open', async () => {
    await render(<Example />);
    expect(screen.queryByText('Delete this item?')).not.toBeOnTheScreen();
  });

  it('opens from its trigger', async () => {
    const user = userEvent.setup();
    await render(<Example />);

    await user.press(screen.getByText('Delete'));

    expect(screen.getByText('Delete this item?')).toBeOnTheScreen();
    expect(screen.getByText('This cannot be undone.')).toBeOnTheScreen();
  });

  it('renders open when its owner says so', async () => {
    await render(<Example open />);
    expect(screen.getByText('Delete this item?')).toBeOnTheScreen();
  });

  it('tells its owner when it wants to close, and does not close itself', async () => {
    const onOpenChange = jest.fn();
    const user = userEvent.setup();
    await render(<Example open onOpenChange={onOpenChange} />);

    await user.press(screen.getByText('Keep'));

    expect(onOpenChange).toHaveBeenCalledWith(false);
    // Controlled: the owner holds `open`, so the dialog must still be on screen.
    expect(screen.getByText('Delete this item?')).toBeOnTheScreen();
  });

  it('closes itself when uncontrolled', async () => {
    const user = userEvent.setup();
    await render(<Example defaultOpen />);

    await user.press(screen.getByText('Keep'));

    expect(screen.queryByText('Delete this item?')).not.toBeOnTheScreen();
  });

  it('runs the action handler and closes', async () => {
    const onPress = jest.fn();
    const user = userEvent.setup();
    await render(
      <AlertDialog defaultOpen>
        <AlertDialogContent>
          <AlertDialogTitle>Delete this item?</AlertDialogTitle>
          <AlertDialogAction onPress={onPress}>Delete</AlertDialogAction>
        </AlertDialogContent>
      </AlertDialog>
    );

    await user.press(screen.getByText('Delete'));

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Delete this item?')).not.toBeOnTheScreen();
  });

  it('styles a destructive confirming action with destructive theme tokens', async () => {
    await render(
      <AlertDialog defaultOpen>
        <AlertDialogContent>
          <AlertDialogTitle>Delete this item?</AlertDialogTitle>
          <AlertDialogAction variant="destructive">Delete forever</AlertDialogAction>
        </AlertDialogContent>
      </AlertDialog>
    );

    const action = screen.getByRole('button', { name: 'Delete forever' });
    expect(action.props.className).toContain('bg-destructive');
    expect(screen.getByText('Delete forever').props.className).toContain(
      'text-destructive-foreground'
    );
  });

  it('keeps a default native confirmation non-destructive', async () => {
    const original = Platform.OS;
    Platform.OS = 'ios';
    const nativeAlert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

    try {
      await render(
        <AlertDialog defaultOpen>
          <AlertDialogContent presentation="native">
            <AlertDialogTitle>Apply these changes?</AlertDialogTitle>
            <AlertDialogDescription>The new settings take effect now.</AlertDialogDescription>
            <AlertDialogCancel>Not now</AlertDialogCancel>
            <AlertDialogAction>Apply</AlertDialogAction>
          </AlertDialogContent>
        </AlertDialog>
      );

      await waitFor(() => expect(nativeAlert).toHaveBeenCalledTimes(1));
      expect(nativeAlert.mock.calls[0]?.[2]?.[1]?.style).toBe('default');
    } finally {
      Platform.OS = original;
      nativeAlert.mockRestore();
    }
  });

  // Regression: neither control set an `accessibilityRole`, so both buttons in a
  // destructive confirmation announced as plain views.
  //
  // The related fix — `accessible={false}` on the backdrop and the panel, so iOS stops
  // collapsing the whole dialog into one accessibility element — is deliberately not
  // asserted here. RNTL walks the React tree and finds descendants regardless of an
  // ancestor's `accessible` prop, so this layer cannot tell the two states apart. That
  // one is a native E2E gate.
  it('announces its buttons as buttons', async () => {
    await render(<Example open />);

    expect(screen.getByRole('button', { name: 'Keep' })).toBeOnTheScreen();
    // Two: the trigger and the confirm action. The trigger only became a button in the
    // same sweep, so one match here would mean one of them had regressed.
    expect(screen.getAllByRole('button', { name: 'Delete' })).toHaveLength(2);
  });

  it('marks its title as a header so assistive technology can land on it', async () => {
    await render(<Example open />);
    expect(screen.getByRole('header')).toHaveTextContent('Delete this item?');
  });
});

describe('AlertDialog font', () => {
  // These parts rendered React Native's own Text, which reads nothing from FontProvider, so
  // under an app font the dialog's words fell back to the system face on every platform.
  it('sets its title, description and text buttons in the app font', async () => {
    await render(
      <FontProvider
        value={{
          'font-normal': 'Brand_400Regular',
          'font-medium': 'Brand_500Medium',
          'font-semibold': 'Brand_600SemiBold',
        }}
      >
        <Example open />
      </FontProvider>
    );
    const family = (text: string) =>
      StyleSheet.flatten(screen.getByText(text).props.style).fontFamily;
    expect(family('Delete this item?')).toBe('Brand_600SemiBold');
    expect(family('This cannot be undone.')).toBe('Brand_400Regular');
    expect(family('Keep')).toBe('Brand_500Medium');
  });
});
