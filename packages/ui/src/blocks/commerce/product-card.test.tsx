import { StyleSheet } from 'react-native';
import { render, screen } from '../../test/render';
import { ProductCard } from './product-card';

describe('ProductCard', () => {
  it('shows the image source it is given', async () => {
    const result = await render(
      <ProductCard title="Stoneware mugs" price="$48" image={{ uri: 'mugs.webp' }} />
    );
    // SmartImage's image: the one element with a source that reports its load.
    const [image] = result.root!.queryAll(
      (node) => node.props.source != null && typeof node.props.onLoad === 'function'
    );
    expect(JSON.stringify(image?.props.source)).toContain('mugs.webp');
  });

  it('leaves an empty panel when there is no image, never a stand-in emoji', async () => {
    await render(<ProductCard title="Stoneware mugs" price="$48" />);
    expect(screen.getByText('Stoneware mugs')).toBeOnTheScreen();
    expect(screen.queryByText('📦')).toBeNull();
  });

  it("lets a class set the card's radius over the theme's, with a state style after it", async () => {
    await render(
      <ProductCard
        testID="product"
        title="Stoneware mugs"
        price="$48"
        className="rounded-none"
        style={() => ({ opacity: 0.5 })}
      />
    );
    const style = StyleSheet.flatten(screen.getByTestId('product').props.style);
    expect(style.borderRadius).toBeUndefined();
    expect(style.borderWidth).toBeDefined();
    expect(style.opacity).toBe(0.5);
  });

  it("lets a class set the skeleton's radius over the theme's", async () => {
    const result = await render(
      <ProductCard title="Stoneware mugs" price="$48" loading className="rounded-none" />
    );
    const [group] = result.root!.queryAll(
      (node) =>
        typeof node.props.className === 'string' && node.props.className.includes('rounded-none')
    );
    const style = StyleSheet.flatten(group?.props.style);
    expect(style.borderRadius).toBeUndefined();
    expect(style.borderWidth).toBeDefined();
  });
});
