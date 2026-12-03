import { StyleSheet } from 'react-native';
import { FontProvider } from '../../lib/font-context';
import { render, screen, userEvent } from '../../test/render';
import { Text } from '../text';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from './dialog';

const family = (text: string) => StyleSheet.flatten(screen.getByText(text).props.style).fontFamily;

describe('Dialog', () => {
  // These parts rendered React Native's own Text, which reads nothing from FontProvider, so
  // under an app font the dialog's words fell back to the system face on every platform.
  it('sets its title and description in the app font', async () => {
    await render(
      <FontProvider
        value={{
          'font-normal': 'Brand_400Regular',
          'font-medium': 'Brand_500Medium',
          'font-semibold': 'Brand_600SemiBold',
        }}
      >
        <Dialog open onOpenChange={() => {}}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Reviews</DialogTitle>
              <DialogDescription>Three guests</DialogDescription>
            </DialogHeader>
          </DialogContent>
        </Dialog>
      </FontProvider>
    );
    expect(family('Reviews')).toBe('Brand_600SemiBold');
    expect(family('Three guests')).toBe('Brand_400Regular');
  });

  // A dialog with no name is announced as just "dialog". The web Modal is the element
  // assistive technology lands on, and nothing tied it to the title inside it.
  it('is named by its title', async () => {
    await render(
      <Dialog open onOpenChange={() => {}}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reviews</DialogTitle>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    );
    const title = screen.getByText('Reviews');
    expect(title.props.nativeID).toBeTruthy();
    let node = title.parent;
    while (node && node.props['aria-labelledby'] === undefined) node = node.parent;
    expect(node?.props['aria-labelledby']).toBe(title.props.nativeID);
  });

  it('carries no dangling reference when it has no title', async () => {
    await render(
      <Dialog open onOpenChange={() => {}}>
        <DialogContent>
          <DialogDescription>Untitled</DialogDescription>
        </DialogContent>
      </Dialog>
    );
    let node = screen.getByText('Untitled').parent;
    while (node && node.props['aria-labelledby'] === undefined) node = node.parent;
    expect(node).toBeNull();
  });

  // Dialog's panel had drifted from AlertDialog's: VoiceOver could leave it for the screen
  // behind, and its token radius and padding beat a caller's classes.
  it("keeps VoiceOver inside its panel and lets a caller's class beat the theme", async () => {
    await render(
      <Dialog open onOpenChange={() => {}}>
        <DialogContent className="rounded-none p-2" style={{ marginTop: 5 }}>
          <DialogTitle>Reviews</DialogTitle>
        </DialogContent>
      </Dialog>
    );
    const panel = screen.getByText('Reviews').parent;
    expect(panel?.props.accessibilityViewIsModal).toBe(true);
    const style = StyleSheet.flatten(panel?.props.style);
    expect(style.borderRadius).toBeUndefined();
    expect(style.padding).toBeUndefined();
    expect(style.borderWidth).toBeGreaterThan(0);
    expect(style.marginTop).toBe(5);
  });

  it('opens from its trigger and closes from its close part', async () => {
    const onOpenChange = jest.fn();
    const user = userEvent.setup();
    await render(
      <Dialog onOpenChange={onOpenChange}>
        <DialogTrigger>
          <Text>Show reviews</Text>
        </DialogTrigger>
        <DialogContent>
          <DialogTitle>Reviews</DialogTitle>
          <DialogClose>
            <Text>Done</Text>
          </DialogClose>
        </DialogContent>
      </Dialog>
    );
    await user.press(screen.getByText('Show reviews'));
    expect(screen.getByText('Reviews')).toBeOnTheScreen();
    await user.press(screen.getByText('Done'));
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
  });
});
