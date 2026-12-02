import { createRef } from 'react';
import { StyleSheet, type MeasureOnSuccessCallback } from 'react-native';
import type * as TooltipPrimitive from '@rn-primitives/tooltip';
import { fireEvent, render, screen } from '../../test/render';
import { Text } from '../text';
import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip';

// The primitive places its panel from the trigger's measured position, and the test
// renderer's `measure` never calls back, so without this the panel never renders.
function placeTrigger(trigger: { measure: (callback: MeasureOnSuccessCallback) => void } | null) {
  if (trigger) trigger.measure = (callback) => callback(0, 0, 40, 40, 0, 0);
}

describe('a class on TooltipContent', () => {
  it("beats the theme's padding and leaves its radius", async () => {
    const trigger = createRef<TooltipPrimitive.TriggerRef>();
    await render(
      <Tooltip>
        <TooltipTrigger ref={trigger} accessibilityLabel="Save">
          <Text>Save</Text>
        </TooltipTrigger>
        <TooltipContent testID="panel" className="px-[13px]">
          Saves a draft
        </TooltipContent>
      </Tooltip>
    );
    placeTrigger(trigger.current);
    await fireEvent.press(screen.getByLabelText('Save'));
    const style = StyleSheet.flatten(screen.getByTestId('panel').props.style);
    expect(style.paddingHorizontal).toBeUndefined();
    expect(style.paddingVertical).toBeGreaterThan(0);
    expect(style.borderRadius).toBeGreaterThan(0);
  });
});

describe('Tooltip', () => {
  it('shows its text once its trigger is pressed', async () => {
    const trigger = createRef<TooltipPrimitive.TriggerRef>();
    await render(
      <Tooltip>
        <TooltipTrigger ref={trigger} accessibilityLabel="Save">
          <Text>Save</Text>
        </TooltipTrigger>
        <TooltipContent>Saves a draft</TooltipContent>
      </Tooltip>
    );
    expect(screen.queryByText('Saves a draft')).toBeNull();
    placeTrigger(trigger.current);
    await fireEvent.press(screen.getByLabelText('Save'));
    expect(screen.getByText('Saves a draft')).toBeOnTheScreen();
  });
});
