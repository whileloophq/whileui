import { Alert, Platform, StyleSheet } from 'react-native';
import { Text } from '../text';
import { FontProvider } from '../../lib/font-context';
import React from 'react';
import { act, render, screen, userEvent, waitFor } from '../../test/render';
import { Pressable } from '../pressable';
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

  // The effect that shows the system alert re-ran whenever `setOpen` changed identity, and
  // `setOpen` followed `onOpenChange`: an owner that re-rendered with a new inline handler
  // while the alert was up showed it a second time.
  it('shows the system alert once while its owner re-renders', async () => {
    const original = Platform.OS;
    Platform.OS = 'ios';
    const nativeAlert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const Owner = ({ tick }: { tick: number }) => (
      <AlertDialog open onOpenChange={() => tick}>
        <AlertDialogContent presentation="native">
          <AlertDialogTitle>Apply these changes?</AlertDialogTitle>
          <AlertDialogAction>Apply</AlertDialogAction>
        </AlertDialogContent>
      </AlertDialog>
    );

    try {
      const view = await render(<Owner tick={0} />);
      await waitFor(() => expect(nativeAlert).toHaveBeenCalledTimes(1));
      await view.rerender(<Owner tick={1} />);
      await view.rerender(<Owner tick={2} />);
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(nativeAlert).toHaveBeenCalledTimes(1);
    } finally {
      Platform.OS = original;
      nativeAlert.mockRestore();
    }
  });

  // The system alert's confirm ran only the Action's own `onPress`; an `asChild` button's
  // handler, which the themed panel runs, never fired there.
  it("runs an asChild action's own handler from the system alert", async () => {
    const original = Platform.OS;
    Platform.OS = 'android';
    const nativeAlert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const childPress = jest.fn();
    const actionPress = jest.fn();

    try {
      await render(
        <AlertDialog defaultOpen>
          <AlertDialogContent presentation="native">
            <AlertDialogTitle>Delete {3} photos?</AlertDialogTitle>
            <AlertDialogAction asChild onPress={actionPress}>
              <Pressable onPress={childPress}>
                <Text>Delete</Text>
              </Pressable>
            </AlertDialogAction>
          </AlertDialogContent>
        </AlertDialog>
      );

      await waitFor(() => expect(nativeAlert).toHaveBeenCalledTimes(1));
      // The title reaches the system alert as it reads on screen.
      expect(nativeAlert.mock.calls[0]?.[0]).toBe('Delete 3 photos?');
      await act(async () => nativeAlert.mock.calls[0]?.[2]?.[1]?.onPress?.());
      expect(childPress).toHaveBeenCalledTimes(1);
      expect(actionPress).toHaveBeenCalledTimes(1);
    } finally {
      Platform.OS = original;
      nativeAlert.mockRestore();
    }
  });

  // The buttons replaced the caller's `style` with their own literal one, and their token
  // values beat the caller's classes.
  it("lets a caller's class and style beat the buttons' theme values", async () => {
    await render(
      <AlertDialog defaultOpen>
        <AlertDialogContent className="rounded-none p-2">
          <AlertDialogTitle>Delete this item?</AlertDialogTitle>
          <AlertDialogCancel className="rounded-full" style={{ marginTop: 7 }}>
            Keep
          </AlertDialogCancel>
          <AlertDialogAction className="min-h-14" style={{ marginTop: 9 }}>
            Delete
          </AlertDialogAction>
        </AlertDialogContent>
      </AlertDialog>
    );

    const cancel = StyleSheet.flatten(screen.getByRole('button', { name: 'Keep' }).props.style);
    expect(cancel.marginTop).toBe(7);
    expect(cancel.borderRadius).toBeUndefined();
    expect(cancel.minHeight).toBeGreaterThan(0);
    const action = StyleSheet.flatten(screen.getByRole('button', { name: 'Delete' }).props.style);
    expect(action.marginTop).toBe(9);
    expect(action.minHeight).toBeUndefined();
    expect(action.borderRadius).toBeGreaterThan(0);

    let node = screen.getByText('Delete this item?').parent;
    while (node && node.props.accessibilityRole !== 'alert') node = node.parent;
    const panel = StyleSheet.flatten(node?.props.style);
    expect(panel.borderRadius).toBeUndefined();
    expect(panel.padding).toBeUndefined();
    expect(panel.borderWidth).toBeGreaterThan(0);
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
