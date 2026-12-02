import { useLocalSearchParams } from 'expo-router';
import { PlanFrame } from '../../src/plan-frame';
import { PlaceScreen } from '../../src/screens/Place';

export default function PlaceRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <PlanFrame>
      <PlaceScreen key={id} id={id} />
    </PlanFrame>
  );
}
