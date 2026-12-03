import { StyleSheet } from 'react-native';
import { act, fireEvent, render, screen } from '../../test/render';
import { Button, ButtonText } from '../button';
import { Text } from '../text';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from './collapsible';

describe('Collapsible', () => {
  it('says whether it is open', async () => {
    await render(
      <Collapsible>
        <CollapsibleTrigger>
          <Text>Details</Text>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <Text>Hidden text</Text>
        </CollapsibleContent>
      </Collapsible>
    );
    const trigger = screen.getByRole('button', { name: 'Details' });
    expect(trigger).toBeCollapsed();
    await fireEvent.press(trigger);
    expect(trigger).toBeExpanded();
    expect(screen.getByText('Hidden text')).toBeOnTheScreen();
  });

  it('with asChild, makes the child the trigger instead of wrapping it', async () => {
    await render(
      <Collapsible>
        <CollapsibleTrigger asChild>
          <Button>
            <ButtonText>Show</ButtonText>
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <Text>Hidden text</Text>
        </CollapsibleContent>
      </Collapsible>
    );
    // One button: the trigger once wrapped the Button in a second pressable.
    expect(screen.getAllByRole('button')).toHaveLength(1);
    const trigger = screen.getByRole('button', { name: 'Show' });
    await fireEvent.press(trigger);
    expect(trigger).toBeExpanded();
  });

  // Closed `forceMount` content only faded to transparent: it still took touches, screen
  // readers still read it, and its buttons stayed in the Tab order.
  it('takes closed forceMount content out of touch, screen readers and layout', async () => {
    jest.useFakeTimers();
    try {
      await render(
        <Collapsible defaultOpen>
          <CollapsibleTrigger>
            <Text>Details</Text>
          </CollapsibleTrigger>
          <CollapsibleContent forceMount testID="panel" style={{ marginTop: 4 }}>
            <Text>Kept text</Text>
          </CollapsibleContent>
        </Collapsible>
      );
      const panel = () => screen.getByTestId('panel', { includeHiddenElements: true });
      expect(panel().props.pointerEvents).toBeUndefined();
      expect(panel().props['aria-hidden']).toBeUndefined();
      expect(StyleSheet.flatten(panel().props.style).marginTop).toBe(4);
      expect(StyleSheet.flatten(panel().props.style).opacity).toBe(1);

      await fireEvent.press(screen.getByRole('button', { name: 'Details' }));
      expect(panel().props.pointerEvents).toBe('none');
      expect(panel().props['aria-hidden']).toBe(true);
      expect(panel().props.importantForAccessibility).toBe('no-hide-descendants');
      expect(screen.queryByText('Kept text')).toBeNull();
      // Still laid out while it fades, then collapsed.
      expect(StyleSheet.flatten(panel().props.style).display).toBeUndefined();
      await act(async () => {
        jest.advanceTimersByTime(250);
      });
      expect(StyleSheet.flatten(panel().props.style).display).toBe('none');
      expect(StyleSheet.flatten(panel().props.style).marginTop).toBe(4);

      await fireEvent.press(screen.getByRole('button', { name: 'Details' }));
      expect(StyleSheet.flatten(panel().props.style).display).toBeUndefined();
      expect(screen.getByText('Kept text')).toBeOnTheScreen();
    } finally {
      jest.useRealTimers();
    }
  });
});
