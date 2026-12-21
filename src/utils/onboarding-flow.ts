import { router } from 'expo-router';

/** The step after the welcome / sign-in screen on first launch. */
export function goToSetup() {
  router.push('/onboarding');
}
