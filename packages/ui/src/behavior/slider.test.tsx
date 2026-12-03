import { useState } from 'react';
import type { SingleGesture } from 'react-native-gesture-handler';
import { createGestureController } from 'react-native-gesture-handler/jest-utils';
import { act, renderHook } from '@testing-library/react-native';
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
});
