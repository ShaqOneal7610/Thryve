import { Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useMemo } from 'react';

import { SplashOverlay } from '@/components/splash-overlay';
import { getNavigationTheme } from '@/constants/theme';
import { PreferencesProvider } from '@/context/preferences';
import { useTheme } from '@/hooks/use-theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <PreferencesProvider>
      <ThemedRoot />
    </PreferencesProvider>
  );
}

/** Root navigator, themed from the user's chosen palette. Tabs live in the `(tabs)` group. */
function ThemedRoot() {
  const theme = useTheme();
  const navigationTheme = useMemo(() => getNavigationTheme(theme), [theme]);

  return (
    <ThemeProvider value={navigationTheme}>
      <StatusBar style={theme.isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.background },
        }}
      />
      <SplashOverlay />
    </ThemeProvider>
  );
}
