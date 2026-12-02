import { StyleSheet } from 'react-native';
import { FontProvider } from '../../lib/font-context';
import { render, screen } from '../../test/render';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './dialog';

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
});
