import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '../../test/render';
import { runAgent } from '../../test/agent';
import { agentQuery } from '../../core/agent-registry';
import { AmountInput, type AmountInputProps } from './amount-input';

function Amount(props: Partial<AmountInputProps>) {
  const [amount, setAmount] = useState('');
  return (
    <AmountInput
      currency="EUR"
      label="Amount in EUR"
      value={amount}
      onValueChange={setAmount}
      {...props}
    />
  );
}

const field = (name = 'Amount in EUR') => screen.getByLabelText(name);
const state = (name = 'amount') => agentQuery(name)[0]!.state;

describe('AmountInput', () => {
  it('reads a comma as the decimal point, and refuses a third decimal', async () => {
    await render(<Amount />);
    await fireEvent.changeText(field(), '12,5');
    expect(field().props.value).toBe('12.5');
    await fireEvent.changeText(field(), '12.505');
    expect(field().props.value).toBe('12.5');
    expect(state()).toMatchObject({ value: '12.5', minor: 1250, currency: 'EUR', decimals: 2 });
  });

  it('gives yen no decimals, and each currency its keyboard and placeholder', async () => {
    await render(<Amount currency="JPY" label="Amount in JPY" />);
    expect(field('Amount in JPY').props).toMatchObject({
      keyboardType: 'number-pad',
      placeholder: '0',
    });
    await fireEvent.changeText(field('Amount in JPY'), '1200.5');
    expect(field('Amount in JPY').props.value).toBe('');
  });

  it('takes a minus sign only when signed', async () => {
    await render(<Amount />);
    await fireEvent.changeText(field(), '-4');
    expect(field().props.value).toBe('');
  });

  it('is set by an agent within the same rules, as one field', async () => {
    await render(<Amount signed />);
    expect(agentQuery('amount')).toHaveLength(1);
    const set = (amount: string) =>
      runAgent([{ label: 'Amount in EUR', action: 'set', args: [amount] }]);
    expect((await set('-2.40')).ok).toBe(true);
    expect(state()).toMatchObject({ value: '-2.40', minor: -240 });
    // The amount it holds, with spaces around it: a no-op.
    expect((await set(' -2.40 ')).results[0]).toMatchObject({ ok: true, unchanged: true });
    expect((await set('2.405')).results[0]).toMatchObject({
      ok: false,
      error: '"Amount in EUR" takes an amount in EUR with at most 2 decimals.',
    });
  });

  // A payment row's amount is one field among others, not the figure a screen leads with.
  it('draws a field-sized amount in the field shell, with the same rules', async () => {
    await render(<Amount size="field" />);
    const input = field();
    expect(StyleSheet.flatten(input.props.style).fontSize).toBeLessThan(24);
    await fireEvent.changeText(input, '41.255');
    expect(field().props.value).toBe('');
    await fireEvent.changeText(input, '41.25');
    expect(field().props.value).toBe('41.25');
    expect(screen.getByText('EUR')).toBeOnTheScreen();
  });

  // A converted total tidies "12.5" to "12.50" when the person leaves the field.
  it('tells the caller when the field is left', async () => {
    const onBlur = jest.fn();
    await render(<Amount size="field" onBlur={onBlur} />);
    await fireEvent(field(), 'blur');
    expect(onBlur).toHaveBeenCalledTimes(1);
  });
});
