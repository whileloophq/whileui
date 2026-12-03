import { useState } from 'react';
import { TextInput } from 'react-native';
import { fireEvent, render, renderHook, screen } from '../test/render';
import { AmountInput } from '../components/amount-input';
import { Input } from '../components/input';
import { NumericInput } from '../components/numeric-input';
import { Textarea } from '../components/textarea';
import { useFocusChain, type FocusChainTarget } from './focus-chain';

function target(): FocusChainTarget & { focus: jest.Mock } {
  return { focus: jest.fn() };
}

describe('useFocusChain', () => {
  it('shows Next on every field but the last, which shows the submit key', async () => {
    const { result } = await renderHook(() => useFocusChain(['name', 'email', 'title']));
    expect(result.current.field('name')).toMatchObject({
      returnKeyType: 'next',
      submitBehavior: 'submit',
    });
    expect(result.current.field('title')).toMatchObject({
      returnKeyType: 'done',
      submitBehavior: 'blurAndSubmit',
    });
  });

  it('moves focus to the next field, skipping one that is not mounted', async () => {
    const { result } = await renderHook(() => useFocusChain(['a', 'b', 'c']));
    const [a, c] = [target(), target()];
    result.current.field('a').ref(a);
    result.current.field('c').ref(c);

    result.current.field('a').onSubmitEditing?.();
    expect(c.focus).toHaveBeenCalledTimes(1);
  });

  it('runs onSubmit from the last field, with the key it names', async () => {
    const onSubmit = jest.fn();
    const { result } = await renderHook(() =>
      useFocusChain(['email', 'name'], { onSubmit, submitKey: 'send' })
    );
    const last = result.current.field('name');
    expect(last.returnKeyType).toBe('send');
    last.onSubmitEditing?.();
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('leaves Return to a multiline field, which keeps adding lines', async () => {
    const { result } = await renderHook(() => useFocusChain(['title', 'notes']));
    const notes = result.current.field('notes', { multiline: true });
    expect(Object.keys(notes)).toEqual(['ref']);
  });

  it('keeps one ref per field across renders, so a field is not detached each render', async () => {
    const { result, rerender } = await renderHook(() => useFocusChain(['a', 'b']));
    const first = result.current.field('a').ref;
    await rerender({});
    expect(result.current.field('a').ref).toBe(first);
  });
});

function Form({ onSubmit }: { onSubmit: () => void }) {
  const [amount, setAmount] = useState('');
  const chain = useFocusChain(['name', 'weight', 'amount', 'notes', 'last'], { onSubmit });
  return (
    <>
      <Input {...chain.field('name')} testID="name" />
      <NumericInput {...chain.field('weight')} testID="weight" />
      <AmountInput
        {...chain.field('amount')}
        size="field"
        currency="EUR"
        label="Fee"
        value={amount}
        onValueChange={setAmount}
      />
      <Textarea {...chain.field('notes', { multiline: true })} testID="notes" />
      <Input {...chain.field('last')} testID="last" />
    </>
  );
}

describe('useFocusChain on the WhileUI fields', () => {
  it('reaches Input, NumericInput, AmountInput and Textarea, and the last field submits', async () => {
    const focus = jest.spyOn(TextInput.prototype, 'focus');
    const onSubmit = jest.fn();
    await render(<Form onSubmit={onSubmit} />);

    expect(screen.getByTestId('name').props.returnKeyType).toBe('next');
    expect(screen.getByTestId('weight').props.returnKeyType).toBe('next');
    expect(screen.getByLabelText('Fee').props.returnKeyType).toBe('next');
    expect(screen.getByTestId('notes').props.returnKeyType).toBeUndefined();
    expect(screen.getByTestId('last').props.returnKeyType).toBe('done');

    // Each Next focuses the field after it: the weight, the amount, then the notes.
    await fireEvent(screen.getByTestId('name'), 'submitEditing');
    await fireEvent(screen.getByTestId('weight'), 'submitEditing');
    await fireEvent(screen.getByLabelText('Fee'), 'submitEditing');
    expect(focus).toHaveBeenCalledTimes(3);

    await fireEvent(screen.getByTestId('last'), 'submitEditing');
    expect(onSubmit).toHaveBeenCalledTimes(1);
    focus.mockRestore();
  });
});
