import { StyleSheet } from 'react-native';
import { render, screen } from '../../test/render';
import { PricingCard } from './pricing-card';

const flat = (style: unknown) => StyleSheet.flatten(style as never) ?? {};

describe('PricingCard', () => {
  it("lets a class set the card's padding over the theme's", async () => {
    await render(
      <PricingCard testID="plan" name="Pro" price="$9" features={[]} className="p-[13px]" />
    );
    const style = flat(screen.getByTestId('plan').props.style);
    expect(style.padding).toBeUndefined();
    expect(style.borderRadius).toBeDefined();
  });

  it("lets a class set the skeleton's padding over the theme's", async () => {
    const result = await render(
      <PricingCard name="Pro" price="$9" features={[]} loading className="p-[13px]" />
    );
    const [group] = result.root!.queryAll(
      (node) =>
        typeof node.props.className === 'string' && node.props.className.includes('p-[13px]')
    );
    const style = flat(group?.props.style);
    expect(style.padding).toBeUndefined();
    expect(style.borderRadius).toBeDefined();
  });
});
