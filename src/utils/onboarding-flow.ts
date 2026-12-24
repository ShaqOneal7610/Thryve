import { router } from 'expo-router';

/** The step after the welcome / sign-in screen on first launch: the habit quiz. */
export function goToSetup() {
  router.push('/quiz');
}
