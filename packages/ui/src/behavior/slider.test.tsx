import { useState } from 'react';
import type { SingleGesture } from 'react-native-gesture-handler';
import { createGestureController } from 'react-native-gesture-handler/jest-utils';
import fc from 'fast-check';
import { Platform } from 'react-native';
import { act, renderHook, waitFor } from '@testing-library/react-native';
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
    // A max with more places than the step: 10.25 must not round to 10.3, past the max.
    await renderHook(() => useSlider({ label: 'Depth', min: 0, max: 10.25, step: 0.5 }));
    expect((await runAgent([{ label: 'Depth', action: 'set', args: [10.25] }])).ok).toBe(true);
  });
});

// Properties over many grids, uneven ones most of all: where the range is not a whole number
// of steps, `max` stays in reach of End, a drag and an agent alike.
describe('useSlider grid', () => {
  // The keys are the web's, as the slider pattern defines them.
  beforeEach(() => jest.replaceProperty(Platform, 'OS', 'web'));
  afterEach(() => jest.restoreAllMocks());
  // Two places at most, so a value's expected spelling is plain to compute.
  const grid = fc
    .record({
      min: fc.integer({ min: -20, max: 20 }),
      step: fc.constantFrom(0.1, 0.25, 0.3, 0.5, 1, 2, 3, 7),
      tenths: fc.integer({ min: 1, max: 60 }),
    })
    .map(({ min, step, tenths }) => ({ min, step, max: Number((min + tenths / 10).toFixed(2)) }))
    .filter(({ min, max, step }) => (max - min) / step <= 30);

  // Each property's `examples` are hard grids, run before the random ones.

  /** Every value the slider may hold: `min` by `step`, and `max`. */
  function gridOf({ min, max, step }: { min: number; max: number; step: number }) {
    const points: number[] = [];
    for (let k = 0; min + k * step <= max + 1e-9; k++)
      points.push(Number((min + k * step).toFixed(2)));
    if (points[points.length - 1] !== max) points.push(max);
    return points;
  }

  async function sliderOn(props: { min: number; max: number; step: number; from: number }) {
    const onValueChange = jest.fn();
    const hook = await renderHook(() =>
      useSlider({ label: 'Grid', ...props, defaultValue: [props.from], onValueChange })
    );
    const press = (key: string) =>
      act(async () =>
        hook.result.current
          .getThumbProps(0)
          .onKeyDown?.({ nativeEvent: { key }, preventDefault() {} })
      );
    return { hook, press, onValueChange, value: () => hook.result.current.values[0]! };
  }

  it('walks every point of the grid with the arrows, up to max and back to min', async () => {
    await fc.assert(
      fc.asyncProperty(grid, async (range) => {
        const points = gridOf(range);
        const { hook, press, value } = await sliderOn({ ...range, from: range.min });
        const up = [value()];
        for (let i = 1; i < points.length; i++) {
          await press('ArrowRight');
          up.push(value());
        }
        const down = [value()];
        for (let i = 1; i < points.length; i++) {
          await press('ArrowLeft');
          down.push(value());
        }
        await hook.unmount();
        expect(up).toEqual(points);
        expect(down).toEqual([...points].reverse());
      }),
      { numRuns: 40, examples: [[{ min: 0, step: 0.5, max: 5.6 }]] }
    );
  });

  it('goes to max on End and to min on Home, from anywhere', async () => {
    await fc.assert(
      fc.asyncProperty(grid, fc.double({ min: 0, max: 1, noNaN: true }), async (range, at) => {
        const points = gridOf(range);
        const from = points[Math.floor(at * (points.length - 1))]!;
        const { hook, press, value } = await sliderOn({ ...range, from });
        await press('End');
        const end = value();
        await press('Home');
        const home = value();
        await hook.unmount();
        expect(end).toBe(range.max);
        expect(home).toBe(range.min);
      }),
      { numRuns: 40, examples: [[{ min: 0, step: 7, max: 0.1 }, 0]] }
    );
  });

  it("lands an agent's value on the nearest point of the grid", async () => {
    await fc.assert(
      fc.asyncProperty(grid, fc.double({ min: 0, max: 1, noNaN: true }), async (range, at) => {
        const asked = range.min + at * (range.max - range.min);
        // From the far end, so the step always moves the thumb: halfway rounds down, to min.
        const from = at <= 0.5 ? range.max : range.min;
        const { hook, onValueChange, value } = await sliderOn({ ...range, from });
        let landed: number;
        try {
          const outcome = await runAgent([{ label: 'Grid', action: 'set', args: [asked] }]);
          expect(outcome.ok).toBe(true);
          // The slider itself, not the bridge's word for it: what the app was told, and what
          // the hook holds. `result` follows the hook a passive effect later, so wait for it.
          expect(onValueChange).toHaveBeenCalledTimes(1);
          landed = (onValueChange.mock.lastCall as [number[]])[0][0]!;
          await waitFor(() => expect(value()).toBe(landed));
          expect(outcome.results[0]).toMatchObject({ state: { value: landed } });
        } finally {
          // Unmounted whatever failed: a slider left behind shares the next run's label.
          await hook.unmount();
        }
        const points = gridOf(range);
        expect(points).toContain(landed);
        const best = Math.min(...points.map((point) => Math.abs(point - asked)));
        expect(Math.abs(landed - asked)).toBeLessThanOrEqual(best + 1e-9);
      }),
      { numRuns: 40, examples: [[{ min: 0, step: 0.5, max: 0.1 }, 0.5000000000000001]] }
    );
  });
});
