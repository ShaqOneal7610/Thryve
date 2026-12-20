import { Redirect } from 'expo-router';

import AppTabs from '@/components/app-tabs';
import { usePreferences } from '@/context/preferences';

/**
 * Main tab navigator. Native tabs on iOS/Android; a custom tab bar on web (app-tabs.web.tsx).
 * Shows the welcome screen first until it has been seen (in memory only for now).
 */
export default function TabsLayout() {
  const { onboarded } = usePreferences();
  if (!onboarded) return <Redirect href="/onboarding" />;
  return <AppTabs />;
}
