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
    // One button: the trigger does not wrap the Button in a second pressable.
    expect(screen.getAllByRole('button')).toHaveLength(1);
    const trigger = screen.getByRole('button', { name: 'Show' });
    await fireEvent.press(trigger);
    expect(trigger).toBeExpanded();
  });

  // Fading alone would leave closed content touchable, read aloud and in the Tab order.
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

describe('Collapsible motion', () => {
  const reanimated =
    jest.requireMock<typeof import('react-native-reanimated')>('react-native-reanimated');
  let withTiming: jest.SpiedFunction<typeof reanimated.withTiming>;
  beforeEach(() => {
    withTiming = jest.spyOn(reanimated, 'withTiming');
  });
  afterEach(() => withTiming.mockRestore());

  // The test wrapper turns motion off, so the fade must not run its own 200 ms.
  it('opens at once with motion off', async () => {
    await render(
      <Collapsible>
        <CollapsibleTrigger>
          <Text>Details</Text>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <Text>Shipped Tuesday.</Text>
        </CollapsibleContent>
      </Collapsible>
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Details' }));
    const options = withTiming.mock.calls.map(([, config]) => config);
    expect(options.length).toBeGreaterThan(0);
    expect(options.every((config) => config?.duration === 0)).toBe(true);
  });
});
