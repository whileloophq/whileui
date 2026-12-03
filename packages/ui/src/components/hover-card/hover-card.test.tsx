import { createRef } from 'react';
import { StyleSheet, type MeasureOnSuccessCallback } from 'react-native';
import type * as HoverCardPrimitive from '@rn-primitives/hover-card';
import { act, fireEvent, render, screen, type RenderResult } from '../../test/render';
import { OverlayHost } from '../../parts/overlay-host';
import { Text } from '../text';
import { HoverCard, HoverCardContent, HoverCardTrigger } from './hover-card';

// The primitive places its panel from the trigger's measured position, and the test
// renderer's `measure` never calls back, so without this the panel never renders.
function placeTrigger(trigger: { measure: (callback: MeasureOnSuccessCallback) => void } | null) {
  if (trigger) trigger.measure = (callback) => callback(0, 0, 40, 40, 0, 0);
}

describe('a class on HoverCardContent', () => {
  it("beats the theme's padding and leaves its radius", async () => {
    const trigger = createRef<HoverCardPrimitive.TriggerRef>();
    await render(
      <HoverCard>
        <HoverCardTrigger ref={trigger} accessibilityLabel="Profile">
          <Text>Profile</Text>
        </HoverCardTrigger>
        <HoverCardContent testID="panel" className="p-[13px]">
          <Text>Body</Text>
        </HoverCardContent>
      </HoverCard>
    );
    placeTrigger(trigger.current);
    await fireEvent.press(screen.getByLabelText('Profile'));
    const style = StyleSheet.flatten(screen.getByTestId('panel').props.style);
    expect(style.padding).toBeUndefined();
    expect(style.borderRadius).toBeGreaterThan(0);
  });
});

function requestClose(result: RenderResult) {
  const [modal] = result.root!.queryAll((instance) => instance.type === 'Modal');
  modal!.props.onRequestClose();
}

describe('HoverCard', () => {
  it('closes before the sheet it sits in on Android back or Escape', async () => {
    const trigger = createRef<HoverCardPrimitive.TriggerRef>();
    const closeSheet = jest.fn();
    const result = await render(
      <OverlayHost open onRequestClose={closeSheet}>
        <HoverCard>
          <HoverCardTrigger ref={trigger} accessibilityLabel="Profile">
            <Text>Profile</Text>
          </HoverCardTrigger>
          <HoverCardContent>
            <Text>Joined in March</Text>
          </HoverCardContent>
        </HoverCard>
      </OverlayHost>
    );
    placeTrigger(trigger.current);
    await fireEvent.press(screen.getByLabelText('Profile'));
    expect(screen.getByText('Joined in March')).toBeOnTheScreen();

    await act(async () => requestClose(result));
    expect(screen.queryByText('Joined in March')).toBeNull();
    expect(closeSheet).not.toHaveBeenCalled();
  });
});
