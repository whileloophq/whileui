import { createRef } from 'react';
import { StyleSheet, type MeasureOnSuccessCallback } from 'react-native';
import type * as PopoverPrimitive from '@rn-primitives/popover';
import { act, fireEvent, render, screen, type RenderResult } from '../../test/render';
import { OverlayHost } from '../../parts/overlay-host';
import { Text } from '../text';
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from './popover';

// The primitive places its panel from the trigger's measured position, and the test
// renderer's `measure` never calls back, so without this the panel never renders.
function placeTrigger(trigger: { measure: (callback: MeasureOnSuccessCallback) => void } | null) {
  if (trigger) trigger.measure = (callback) => callback(0, 0, 40, 40, 0, 0);
}

describe('a class on PopoverContent', () => {
  it("beats the theme's padding and leaves its radius", async () => {
    const trigger = createRef<PopoverPrimitive.TriggerRef>();
    await render(
      <Popover>
        <PopoverTrigger ref={trigger} accessibilityLabel="Details">
          <Text>Details</Text>
        </PopoverTrigger>
        <PopoverContent testID="panel" className="p-[13px]">
          <Text>Body</Text>
        </PopoverContent>
      </Popover>
    );
    placeTrigger(trigger.current);
    await fireEvent.press(screen.getByLabelText('Details'));
    const style = StyleSheet.flatten(screen.getByTestId('panel').props.style);
    expect(style.padding).toBeUndefined();
    expect(style.borderRadius).toBeGreaterThan(0);
  });
});

function requestClose(result: RenderResult) {
  const [modal] = result.root!.queryAll((instance) => instance.type === 'Modal');
  modal!.props.onRequestClose();
}

describe('Popover', () => {
  it('opens from its trigger and closes from inside', async () => {
    const trigger = createRef<PopoverPrimitive.TriggerRef>();
    await render(
      <Popover>
        <PopoverTrigger ref={trigger} accessibilityLabel="Share">
          <Text>Share</Text>
        </PopoverTrigger>
        <PopoverContent>
          <Text>Copy link</Text>
          <PopoverClose accessibilityLabel="Done">
            <Text>Done</Text>
          </PopoverClose>
        </PopoverContent>
      </Popover>
    );
    expect(screen.queryByText('Copy link')).toBeNull();
    placeTrigger(trigger.current);
    await fireEvent.press(screen.getByLabelText('Share'));
    expect(screen.getByText('Copy link')).toBeOnTheScreen();

    await fireEvent.press(screen.getByLabelText('Done'));
    expect(screen.queryByText('Copy link')).toBeNull();
  });

  it('closes before the sheet it sits in on Android back or Escape', async () => {
    const trigger = createRef<PopoverPrimitive.TriggerRef>();
    const closeSheet = jest.fn();
    const result = await render(
      <OverlayHost open onRequestClose={closeSheet}>
        <Popover>
          <PopoverTrigger ref={trigger} accessibilityLabel="Share">
            <Text>Share</Text>
          </PopoverTrigger>
          <PopoverContent>
            <Text>Copy link</Text>
          </PopoverContent>
        </Popover>
      </OverlayHost>
    );
    placeTrigger(trigger.current);
    await fireEvent.press(screen.getByLabelText('Share'));
    expect(screen.getByText('Copy link')).toBeOnTheScreen();

    await act(async () => requestClose(result));
    expect(screen.queryByText('Copy link')).toBeNull();
    expect(closeSheet).not.toHaveBeenCalled();

    await act(async () => requestClose(result));
    expect(closeSheet).toHaveBeenCalledTimes(1);
  });
});
