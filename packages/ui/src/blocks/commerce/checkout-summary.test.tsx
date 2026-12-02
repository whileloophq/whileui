import { StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '../../test/render';
import { CheckoutSummary } from './checkout-summary';
import { nextTask, pendingCallback } from '../../test/async';

const flat = (style: unknown) => StyleSheet.flatten(style as never) ?? {};

describe('a class on CheckoutSummary', () => {
  it("lets a class set the panel's padding over the theme's", async () => {
    await render(
      <CheckoutSummary
        testID="summary"
        items={[]}
        subtotal="$10"
        total="$12"
        className="p-[13px]"
      />
    );
    const style = flat(screen.getByTestId('summary').props.style);
    expect(style.padding).toBeUndefined();
    expect(style.borderRadius).toBeDefined();
  });
});

describe('CheckoutSummary', () => {
  const items = [{ label: 'Glaze kit', value: '$24' }];

  it('checks out once from its button', async () => {
    const onCheckout = jest.fn().mockResolvedValue(undefined);
    await render(
      <CheckoutSummary items={items} subtotal="$24" total="$26" onCheckout={onCheckout} />
    );
    await fireEvent.press(screen.getByRole('button', { name: /checkout/i }));
    expect(onCheckout).toHaveBeenCalledTimes(1);
  });

  it('cannot be pressed again while the order is processing', async () => {
    const onCheckout = jest.fn();
    await render(
      <CheckoutSummary items={items} subtotal="$24" total="$26" onCheckout={onCheckout} loading />
    );
    const button = screen.getByRole('button', { name: 'Processing...' });
    expect(button).toBeDisabled();
    await fireEvent.press(button);
    expect(onCheckout).not.toHaveBeenCalled();
  });

  // `void onCheckout()`: a second tap placed a second order, and a failure went unhandled.
  it('is busy while the checkout it started runs, and can try again after one fails', async () => {
    const checkout = pendingCallback();
    await render(
      <CheckoutSummary items={items} subtotal="$24" total="$26" onCheckout={checkout.callback} />
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Checkout' }));
    const busy = screen.getByRole('button', { name: 'Processing...' });
    expect(busy).toBeBusy();
    await fireEvent.press(busy);
    expect(checkout.callback).toHaveBeenCalledTimes(1);

    await checkout.fail();
    await nextTask();
    await fireEvent.press(screen.getByRole('button', { name: 'Checkout' }));
    expect(checkout.callback).toHaveBeenCalledTimes(2);
  });
});
