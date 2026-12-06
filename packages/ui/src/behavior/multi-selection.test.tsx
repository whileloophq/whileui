import { act, renderHook } from '@testing-library/react-native';
import { agentAct, agentSnapshot } from '../core/agent-registry';
import { runAgent } from '../test/agent';
import { useMultiSelection } from './multi-selection';

const ITEMS = [
  { id: 'a', label: 'Alpha' },
  { id: 'b', label: 'Beta' },
  { id: 'c', label: 'Gamma', disabled: true },
];

it('toggles independent items and ignores disabled items', async () => {
  const onValueChange = jest.fn();
  const { result } = await renderHook(() =>
    useMultiSelection({ items: ITEMS, defaultValue: ['a'], onValueChange })
  );
  expect(result.current.getItemProps('a')).toMatchObject({
    role: 'checkbox',
    'aria-checked': true,
  });

  await act(() => result.current.getItemProps('b').onPress());
  expect(result.current.selected).toEqual(['a', 'b']);
  expect(onValueChange).toHaveBeenLastCalledWith(['a', 'b']);

  await act(() => result.current.getItemProps('a').onPress());
  expect(result.current.getItemProps('a')['aria-checked']).toBe(false);
  expect(result.current.selected).toEqual(['b']);

  expect(result.current.getItemProps('c').disabled).toBe(true);
  await act(() => result.current.getItemProps('c').onPress());
  expect(onValueChange).toHaveBeenCalledTimes(2);
});

it('returns group props naming the checkbox group and supports direct toggle', async () => {
  const { result } = await renderHook(() =>
    useMultiSelection({ items: ITEMS, label: 'Letters', defaultValue: ['a'] })
  );
  expect(result.current.getGroupProps()).toEqual({
    role: 'group',
    'aria-label': 'Letters',
  });

  await act(() => result.current.toggle('b'));
  expect(result.current.selected).toEqual(['a', 'b']);
});

it('reports changes in controlled mode and reads the current caller value', async () => {
  const onValueChange = jest.fn();
  const { result, rerender } = await renderHook(
    ({ value }: { value: string[] }) => useMultiSelection({ items: ITEMS, value, onValueChange }),
    {
      initialProps: { value: ['a'] },
    }
  );

  await act(() => result.current.getItemProps('b').onPress());
  expect(onValueChange).toHaveBeenLastCalledWith(['a', 'b']);
  expect(result.current.selected).toEqual(['a']);

  await rerender({ value: ['b'] });
  expect(result.current.getItemProps('b')['aria-checked']).toBe(true);
});

describe('agent registry', () => {
  it('describes the group and its items while mounted', async () => {
    const { unmount } = await renderHook(() =>
      useMultiSelection({ items: ITEMS, label: 'Letters', defaultValue: ['a'] })
    );
    const [group] = agentSnapshot();
    expect(group).toMatchObject({
      kind: 'multi-selection',
      label: 'Letters',
      actions: ['toggle'],
      state: {
        value: ['a'],
        items: [
          { id: 'a', label: 'Alpha', selected: true },
          { id: 'b', label: 'Beta' },
          { id: 'c', label: 'Gamma', disabled: true },
        ],
      },
    });

    await unmount();
    expect(agentSnapshot()).toEqual([]);
  });

  it('runs the steps in order, naming the control by ref or by label', async () => {
    const onValueChange = jest.fn();
    const { result, unmount } = await renderHook(() =>
      useMultiSelection({ items: ITEMS, label: 'Letters', onValueChange })
    );
    const [{ ref }] = agentSnapshot();

    const outcome = await runAgent([
      { ref, action: 'toggle', args: ['a'] },
      { label: 'letters', action: 'toggle', args: ['b'] },
    ]);
    expect(outcome.ok).toBe(true);
    expect(outcome.results[1]).toMatchObject({ ok: true, state: { value: ['a', 'b'] } });
    expect(result.current.selected).toEqual(['a', 'b']);
    expect(onValueChange).toHaveBeenLastCalledWith(['a', 'b']);
    await unmount();
  });

  it('refuses disabled items, unknown items and undeclared actions', async () => {
    const { result, unmount } = await renderHook(() =>
      useMultiSelection({ items: ITEMS, label: 'Letters' })
    );
    const [{ ref }] = agentSnapshot();

    expect((await agentAct([{ ref, action: 'toggle', args: ['c'] }])).results[0]).toMatchObject({
      ok: false,
      error: '"Gamma" is disabled.',
    });
    expect((await agentAct([{ ref, action: 'toggle', args: ['z'] }])).results[0]).toMatchObject({
      ok: false,
      error: 'No item "z". Items: a, b, c.',
    });
    expect((await agentAct([{ ref, action: 'clear' }])).results[0]).toMatchObject({
      ok: false,
      error: `"clear" is not an action of ${ref}. Allowed: toggle.`,
    });
    expect((await agentAct([{ ref: 'c0', action: 'toggle' }])).ok).toBe(false);
    expect((await agentAct([{ label: 'Numbers', action: 'toggle' }])).results[0]).toMatchObject({
      ok: false,
      error: 'No control is labelled "Numbers".',
    });
    expect(result.current.selected).toEqual([]);
    await unmount();
  });
});
