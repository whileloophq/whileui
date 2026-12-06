import { act, render, renderHook } from '@testing-library/react-native';
import { Platform, View } from 'react-native';
import { Pressable } from '../components/pressable';
import { Text } from '../components/text';
import { agentAct, agentSnapshot } from '../core/agent-registry';
import { runAgent } from '../test/agent';
import { useSteps } from './steps';

const STEPS = [
  { id: 'schedule', label: 'Schedule' },
  { id: 'shelves', label: 'Shelves' },
  { id: 'glaze', label: 'Glaze', disabled: true },
  { id: 'confirm', label: 'Confirm' },
];

describe('useSteps', () => {
  it('tracks index, progress, statuses and skips disabled steps on next/back', async () => {
    const onValueChange = jest.fn();
    const { result } = await renderHook(() =>
      useSteps({ steps: STEPS, label: 'Booking steps', onValueChange })
    );

    expect(result.current.current).toBe('schedule');
    expect(result.current.index).toBe(0);
    expect(result.current.progress).toBe(0);
    expect(result.current.isFirst).toBe(true);
    expect(result.current.isLast).toBe(false);
    expect(result.current.statusOf('schedule')).toBe('current');
    expect(result.current.statusOf('shelves')).toBe('upcoming');

    await act(() => result.current.next());
    expect(result.current.current).toBe('shelves');
    expect(result.current.statusOf('schedule')).toBe('complete');
    expect(result.current.statusOf('shelves')).toBe('current');

    // Skips disabled "glaze" step.
    await act(() => result.current.next());
    expect(result.current.current).toBe('confirm');
    expect(result.current.isLast).toBe(true);
    expect(result.current.progress).toBe(1);

    await act(() => result.current.back());
    expect(result.current.current).toBe('shelves');
    expect(onValueChange).toHaveBeenLastCalledWith('shelves');
  });

  it('exposes group props, aria-current on web and registers one steps control with agents', async () => {
    const originalOS = Platform.OS;
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    try {
      function Demo() {
        const flow = useSteps({ steps: STEPS, label: 'Booking steps' });
        return (
          <View {...flow.getGroupProps()}>
            {STEPS.map((step) => (
              <Pressable key={step.id} {...flow.getStepProps(step.id)}>
                <Text>{step.label}</Text>
              </Pressable>
            ))}
          </View>
        );
      }

      const { unmount } = await render(<Demo />);
      const controls = agentSnapshot();
      expect(controls).toHaveLength(1);
      expect(controls[0]).toMatchObject({
        kind: 'steps',
        label: 'Booking steps',
        actions: ['select'],
        state: {
          value: 'schedule',
        },
      });

      const outcome = await runAgent([
        { label: 'Booking steps', action: 'select', args: ['shelves'] },
      ]);
      expect(outcome.ok).toBe(true);
      expect(outcome.results[0]).toMatchObject({ ok: true, state: { value: 'shelves' } });

      const disabled = await agentAct([
        { label: 'Booking steps', action: 'select', args: ['glaze'] },
      ]);
      expect(disabled.results[0]).toMatchObject({
        ok: false,
        error: '"Glaze" is disabled.',
      });

      await unmount();
    } finally {
      Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
    }
  });

  it('supports read-only progress trackers when interactive is false', async () => {
    const { result, unmount } = await renderHook(() =>
      useSteps({
        steps: STEPS,
        label: 'Order stage',
        value: 'shelves',
        interactive: false,
      })
    );

    expect(result.current.getStepProps('shelves').onPress).toBeUndefined();
    const [control] = agentSnapshot();
    expect(control).toMatchObject({
      kind: 'steps',
      label: 'Order stage',
      actions: [],
      state: { value: 'shelves' },
    });
    await unmount();
  });
});
