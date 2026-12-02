import { StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '../../test/render';
import { PlanToggle } from './plan-toggle';

const flat = (style: unknown) => StyleSheet.flatten(style as never) ?? {};

describe('PlanToggle', () => {
  it("lets a class set the track's radius over the theme's", async () => {
    await render(
      <PlanToggle testID="plan" value="monthly" className="rounded-full" style={{ opacity: 0.5 }} />
    );
    const style = flat(screen.getByTestId('plan').props.style);
    expect(style.borderRadius).toBeUndefined();
    expect(style.opacity).toBe(0.5);
  });

  it('is a radio group that reports the period chosen', async () => {
    const onValueChange = jest.fn();
    await render(
      <PlanToggle value="monthly" annualDiscount="Save 20%" onValueChange={onValueChange} />
    );
    expect(screen.getByRole('radio', { name: 'Monthly' })).toBeChecked();
    const annual = screen.getByRole('radio', { name: /Annual/ });
    expect(annual).not.toBeChecked();
    await fireEvent.press(annual);
    expect(onValueChange).toHaveBeenCalledWith('annual');
  });

  it('is read-only without a handler', async () => {
    await render(<PlanToggle value="annual" />);
    expect(screen.getByRole('radio', { name: 'Monthly' })).toBeDisabled();
  });
});
