import { usePageTitle } from '../src/nav';
import { BagScreen } from '../src/screens/Bag';

export default function BagRoute() {
  usePageTitle('Bag — OFFGRID');
  return <BagScreen />;
}
