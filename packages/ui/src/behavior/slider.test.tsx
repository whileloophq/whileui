import { useState } from 'react';
import type { SingleGesture } from 'react-native-gesture-handler';
import { createGestureController } from 'react-native-gesture-handler/jest-utils';
import { act, renderHook } from '@testing-library/react-native';
import { runAgent } from '../test/agent';
import { useSlider } from './slider';

describe('useSlider', () => {
  it('puts the thumb back at the owner’s value when a drag ends somewhere it refused', async () => {
    const { result } = await renderHook(() => {
      const [value, setValue] = useState([10]);
      // The owner caps the value at 50, whatever the finger says.
      return useSlider({
        label: 'Cap',
        value,
        onValueChange: (next) => setValue([Math.min(next[0]!, 50)]),
      });
    });
    await act(async () =>
      result.current.onTrackLayout({ nativeEvent: { layout: { width: 100 } } } as never)
    );
    // The track's first gesture is the drag; the second is the tap.
    const pan = createGestureController(result.current.trackGesture.gestures[0] as SingleGesture);
    // Each step in its own act, so the JS thread hears of the move before the release,
    // as it does on a device when the finger lingers.
    await act(async () => {
      pan.begin({ x: 10 });
      pan.activate({ x: 20 });
    });
    await act(async () => pan.update({ x: 90 }));
    await act(async () => pan.end({ x: 90 }));
    expect(result.current.values).toEqual([50]);
    expect(result.current.fractions.get()).toEqual([0.5]);
  });

  it.each([
    // The grid starts at min, so its decimals count as much as the step's.
    { min: 0.5, max: 10, step: 1, from: 1.5, to: 2.5 },
    // A step String() writes with an exponent still has its places.
    { min: 0, max: 1e-6, step: 1e-7, from: 0, to: 1e-7 },
  ])(
    'steps from $from to $to on a grid from $min by $step',
    async ({ min, max, step, from, to }) => {
      const onValueChange = jest.fn();
      const { result } = await renderHook(() =>
        useSlider({ label: 'Grid', min, max, step, defaultValue: [from], onValueChange })
      );
      await act(async () =>
        result.current
          .getThumbProps(0)
          .onAccessibilityAction({ nativeEvent: { actionName: 'increment' } } as never)
      );
      expect(onValueChange).toHaveBeenLastCalledWith([to]);
    }
  );

  it('lets an agent set a max that sits off the grid', async () => {
    // Rounded to the step's one place, 10.25 became 10.3, past the max, and was refused.
    await renderHook(() => useSlider({ label: 'Depth', min: 0, max: 10.25, step: 0.5 }));
    expect((await runAgent([{ label: 'Depth', action: 'set', args: [10.25] }])).ok).toBe(true);
  });
});
