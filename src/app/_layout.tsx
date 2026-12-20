import { Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useMemo } from 'react';

import { SplashOverlay } from '@/components/splash-overlay';
import { getNavigationTheme, Radius } from '@/constants/theme';
import { HabitsProvider } from '@/context/habits';
import { PreferencesProvider } from '@/context/preferences';
import { useTheme } from '@/hooks/use-theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <PreferencesProvider>
      <HabitsProvider>
        <ThemedRoot />
      </HabitsProvider>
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
        }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="onboarding" options={{ gestureEnabled: false, animation: 'fade' }} />
        <Stack.Screen
          name="reminder"
          options={{
            presentation: 'formSheet',
            sheetAllowedDetents: [0.85, 1],
            sheetGrabberVisible: true,
            sheetCornerRadius: Radius.lg,
          }}
        />
        <Stack.Screen
          name="habits"
          options={{
            presentation: 'formSheet',
            sheetAllowedDetents: [0.9],
            sheetGrabberVisible: true,
            sheetCornerRadius: Radius.lg,
          }}
        />
        <Stack.Screen
          name="day/[date]"
          options={{
            presentation: 'formSheet',
            sheetAllowedDetents: [0.65, 1],
            sheetGrabberVisible: true,
            sheetCornerRadius: Radius.lg,
          }}
        />
        <Stack.Screen
          name="check-in"
          options={{
            presentation: 'formSheet',
            sheetAllowedDetents: [0.85, 1],
            sheetGrabberVisible: true,
            sheetCornerRadius: Radius.lg,
          }}
        />
      </Stack>
      <SplashOverlay />
    </ThemeProvider>
  );
}
