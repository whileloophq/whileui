import { usePageTitle } from '../src/nav';
import { Discovery } from '../src/screens/Discovery';

export default function ShopRoute() {
  usePageTitle('OFFGRID — Drop 07');
  return <Discovery />;
}
