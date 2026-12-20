import { Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';

import { SplashOverlay } from '@/components/splash-overlay';
import { Colors, NavigationTheme } from '@/constants/theme';

SplashScreen.preventAutoHideAsync();

/**
 * Root navigator. The tab bar lives in the `(tabs)` group; future full-screen flows
 * (onboarding, product scanning) can be added here as sibling routes.
 */
export default function RootLayout() {
  return (
    <ThemeProvider value={NavigationTheme}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: Colors.background },
        }}
      />
      <SplashOverlay />
    </ThemeProvider>
  );
}
