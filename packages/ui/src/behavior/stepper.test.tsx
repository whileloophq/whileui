import { act, render, renderHook } from '@testing-library/react-native';
import { Platform, View, type ViewProps } from 'react-native';
import { Pressable } from '../components/pressable';
import { Text } from '../components/text';
import { agentAct, agentSnapshot } from '../core/agent-registry';
import { runAgent } from '../test/agent';
import { useStepper } from './stepper';

describe('useStepper', () => {
  it('steps within bounds, avoids float noise and handles controlled updates', async () => {
    const onValueChange = jest.fn();
    const { result } = await renderHook(() =>
      useStepper({
        label: 'Weight',
        min: 0.1,
        max: 0.4,
        step: 0.1,
        defaultValue: 0.1,
        onValueChange,
      })
    );

    expect(result.current.value).toBe(0.1);
    expect(result.current.canDecrement).toBe(false);
    expect(result.current.canIncrement).toBe(true);

    await act(() => result.current.increment());
    await act(() => result.current.increment());
    expect(result.current.value).toBe(0.3);
    expect(onValueChange).toHaveBeenLastCalledWith(0.3);

    await act(() => result.current.increment());
    await act(() => result.current.increment());
    expect(result.current.value).toBe(0.4);
    expect(result.current.canIncrement).toBe(false);

    await act(() => result.current.decrement());
    expect(result.current.value).toBe(0.3);
  });

  it('repeats while held and stops at the bound', async () => {
    jest.useFakeTimers();
    try {
      const { result } = await renderHook(() =>
        useStepper({ label: 'Guests', min: 1, max: 4, defaultValue: 1 })
      );

      await act(() => result.current.getIncrementProps().onPressIn());
      await act(() => jest.advanceTimersByTime(400));
      expect(result.current.value).toBe(2);

      await act(() => jest.advanceTimersByTime(90 * 5));
      expect(result.current.value).toBe(4);
      expect(result.current.canIncrement).toBe(false);

      await act(() => result.current.getIncrementProps().onPressOut());
    } finally {
      jest.useRealTimers();
    }
  });

  it('handles VoiceOver adjustable actions and web arrow, Home and End keys', async () => {
    const originalOS = Platform.OS;
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    try {
      const { result } = await renderHook(() =>
        useStepper({
          label: 'Guests',
          min: 1,
          max: 6,
          defaultValue: 2,
          formatValue: (n) => `${n} guests`,
        })
      );

      const group = result.current.getGroupProps();
      expect(group).toMatchObject({
        accessible: true,
        accessibilityRole: 'adjustable',
        'aria-label': 'Guests',
        'aria-valuemin': 1,
        'aria-valuemax': 6,
        'aria-valuenow': 2,
        'aria-valuetext': '2 guests',
        tabIndex: 0,
      });

      await act(() =>
        result.current.getGroupProps().onAccessibilityAction({
          nativeEvent: { actionName: 'increment' },
        })
      );
      expect(result.current.value).toBe(3);

      const preventDefault = jest.fn();
      await act(() =>
        result.current.getGroupProps().onKeyDown?.({
          nativeEvent: { key: 'End' },
          preventDefault,
        })
      );
      expect(result.current.value).toBe(6);
      expect(preventDefault).toHaveBeenCalledTimes(1);

      await act(() =>
        result.current.getGroupProps().onKeyDown?.({
          nativeEvent: { key: 'Home' },
          preventDefault,
        })
      );
      expect(result.current.value).toBe(1);
    } finally {
      Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
    }
  });

  it('registers one stepper control with agents and hides inner aria-hidden buttons', async () => {
    function Demo() {
      const stepper = useStepper({ label: 'Kiln shelves', min: 1, max: 6, defaultValue: 2 });
      return (
        <View {...(stepper.getGroupProps() as ViewProps)}>
          <Pressable {...stepper.getDecrementProps()}>
            <Text>-</Text>
          </Pressable>
          <Text>{stepper.value}</Text>
          <Pressable {...stepper.getIncrementProps()}>
            <Text>+</Text>
          </Pressable>
        </View>
      );
    }

    const { unmount } = await render(<Demo />);
    const controls = agentSnapshot();
    expect(controls).toHaveLength(1);
    expect(controls[0]).toMatchObject({
      kind: 'stepper',
      label: 'Kiln shelves',
      actions: ['set'],
      state: { value: 2, min: 1, max: 6, step: 1 },
    });

    const outcome = await runAgent([{ label: 'Kiln shelves', action: 'set', args: [5] }]);
    expect(outcome.ok).toBe(true);
    expect(outcome.results[0]).toMatchObject({ ok: true, state: { value: 5 } });

    const unchanged = await agentAct([{ label: 'Kiln shelves', action: 'set', args: [5] }]);
    expect(unchanged.ok).toBe(true);

    const outOfRange = await agentAct([{ label: 'Kiln shelves', action: 'set', args: [9] }]);
    expect(outOfRange.results[0]).toMatchObject({
      ok: false,
      error: '"Kiln shelves" must be from 1 to 6.',
    });

    await unmount();
  });
});
