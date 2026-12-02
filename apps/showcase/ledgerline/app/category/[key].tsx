import { useLocalSearchParams } from 'expo-router';
import { CategoryScreen } from '../../src/screens/Category';

/** `/category/dining`: one category's month, pushed over the tabs so back returns. */
export default function CategoryRoute() {
  const { key } = useLocalSearchParams<{ key: string }>();
  return <CategoryScreen categoryKey={key} />;
}
