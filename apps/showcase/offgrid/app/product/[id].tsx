import { Redirect, useLocalSearchParams } from 'expo-router';
import { PRODUCTS, type Product } from '../../src/data';
import { usePageTitle } from '../../src/nav';
import { ProductScreen } from '../../src/screens/Product';

function Page({ product }: { product: Product }) {
  usePageTitle(`${product.name} — OFFGRID`);
  return <ProductScreen product={product} />;
}

export default function ProductRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const product = PRODUCTS.find((p) => p.id === id);
  // A link to a product that is not in the drop lands on the shop.
  if (!product) return <Redirect href="/" />;
  return <Page key={product.id} product={product} />;
}
