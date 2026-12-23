import { Redirect } from 'expo-router';

/** An address that isn't in the app opens Home. */
export default function NotFound() {
  return <Redirect href="/" />;
}
