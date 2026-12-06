import { act, renderHook, waitFor } from '@testing-library/react-native';
import { agentQuery } from '../core/agent-registry';
import { runAgent } from '../test/agent';
import { useSingleSelection } from './single-selection';
import { useToggle } from './toggle';
import { useDisclosure } from './disclosure';
// The public export, as an app imports it.
import { useAgentControl } from '../index';

const PLANS = [
  { id: 'drop-in', label: 'Drop-in' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'founding', label: 'Founding', disabled: true },
];

describe('useSingleSelection', () => {
  it('gives radios their state and one tab stop, and chooses on press', async () => {
    const onValueChange = jest.fn();
    const { result } = await renderHook(() =>
      useSingleSelection({ items: PLANS, label: 'Plan', onValueChange })
    );
    expect(result.current.getGroupProps()).toMatchObject({
      accessibilityRole: 'radiogroup',
      'aria-label': 'Plan',
    });
    expect(result.current.getItemProps('drop-in')).toMatchObject({
      accessibilityRole: 'radio',
      'aria-checked': false,
      disabled: false,
    });
    expect(result.current.getItemProps('founding').disabled).toBe(true);

    await act(() => result.current.getItemProps('monthly').onPress());
    expect(result.current.selected).toBe('monthly');
    expect(onValueChange).toHaveBeenLastCalledWith('monthly');
    expect(result.current.getItemProps('monthly')['aria-checked']).toBe(true);

    await act(() => result.current.getItemProps('founding').onPress());
    expect(result.current.selected).toBe('monthly');
  });

  it('marks tabs selected, and lets an agent choose one', async () => {
    const { result } = await renderHook(() =>
      useSingleSelection({ items: PLANS, role: 'tab', label: 'Views', defaultValue: 'drop-in' })
    );
    // Jest runs as iOS, where a tab group is VoiceOver's tab bar; the web reads `tablist`.
    expect(result.current.getGroupProps().accessibilityRole).toBe('tabbar');
    expect(result.current.getItemProps('drop-in')).toMatchObject({
      accessibilityRole: 'tab',
      'aria-selected': true,
    });
    expect(agentQuery('views')[0]).toMatchObject({ kind: 'tabs', actions: ['select'] });
    expect((await runAgent([{ label: 'Views', action: 'select', args: ['monthly'] }])).ok).toBe(
      true
    );
    // `result` follows the hook in a passive effect, which can land after the step returns.
    await waitFor(() => expect(result.current.selected).toBe('monthly'));
  });
});

describe('useToggle', () => {
  it('flips a switch on press and sets it for an agent', async () => {
    const onCheckedChange = jest.fn();
    const { result } = await renderHook(() =>
      useToggle({ role: 'switch', label: 'Renew', onCheckedChange })
    );
    expect(result.current.getToggleProps()).toMatchObject({
      accessibilityRole: 'switch',
      'aria-checked': false,
    });
    await act(() => result.current.getToggleProps().onPress());
    expect(result.current.checked).toBe(true);
    await runAgent([{ label: 'Renew', action: 'set', args: [false] }]);
    expect(result.current.checked).toBe(false);
    expect(onCheckedChange.mock.calls).toEqual([[true], [false]]);
  });

  it('exposes a toggle button as pressed, and selected for native readers', async () => {
    const { result } = await renderHook(() => useToggle({ role: 'button', defaultChecked: true }));
    expect(result.current.getToggleProps()).toMatchObject({
      accessibilityRole: 'button',
      'aria-pressed': true,
      'aria-selected': true,
    });
  });
});

describe('useDisclosure', () => {
  it('opens on press and for an agent, and refuses while disabled', async () => {
    const { result, rerender } = await renderHook(
      ({ disabled }: { disabled: boolean }) => useDisclosure({ label: 'Fees', disabled }),
      { initialProps: { disabled: false } }
    );
    expect(result.current.getTriggerProps()['aria-expanded']).toBe(false);
    await act(() => result.current.getTriggerProps().onPress());
    expect(result.current.open).toBe(true);
    await runAgent([{ label: 'Fees', action: 'set', args: [false] }]);
    expect(result.current.open).toBe(false);

    await rerender({ disabled: true });
    expect(
      (await runAgent([{ label: 'Fees', action: 'set', args: [true] }])).results[0]
    ).toMatchObject({ ok: false, error: '"Fees" is disabled.' });
  });

  it('keeps one toggle across renders that change nothing it reads', async () => {
    const { result, rerender } = await renderHook(() => useDisclosure({ label: 'Fees' }));
    const first = result.current.toggle;
    await rerender({});
    expect(result.current.toggle).toBe(first);
  });
});

// The recipe in the reference's "Writing a behavior", through the public export, as an
// app writes a behavior the library does not have.
describe('a new behavior on useAgentControl', () => {
  it('is readable and operable by an agent, refusing what it would not take', async () => {
    function useRating({
      value,
      onValueChange,
    }: {
      value: number;
      onValueChange: (n: number) => void;
    }) {
      useAgentControl({
        kind: 'rating',
        label: 'Your rating',
        read: () => ({ value, max: 5 }),
        actions: {
          set: (input) => {
            const next = Number(input);
            if (!Number.isInteger(next) || next < 1 || next > 5) {
              throw new Error('"Your rating" takes a whole number from 1 to 5.');
            }
            onValueChange(next);
          },
        },
      });
    }
    const onValueChange = jest.fn();
    await renderHook(() => useRating({ value: 3, onValueChange }));
    expect(agentQuery('rating')[0]).toMatchObject({
      kind: 'rating',
      actions: ['set'],
      state: { value: 3, max: 5 },
    });
    expect(
      (await runAgent([{ label: 'Your rating', action: 'set', args: [9] }])).results[0]
    ).toMatchObject({ ok: false, error: '"Your rating" takes a whole number from 1 to 5.' });
    await runAgent([{ label: 'Your rating', action: 'set', args: [4] }]);
    expect(onValueChange).toHaveBeenCalledWith(4);
  });
});
