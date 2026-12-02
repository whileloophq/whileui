import { Redirect } from 'expo-router';

/** Any address the shop does not have lands on the shop. */
export default function NotFound() {
  return <Redirect href="/" />;
}
