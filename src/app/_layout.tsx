import { Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useMemo } from 'react';

import { ReminderSync } from '@/components/reminders/reminder-sync';
import { SplashOverlay } from '@/components/splash-overlay';
import { getNavigationTheme, Radius } from '@/constants/theme';
import { AuthProvider, useAuth } from '@/context/auth';
import { HabitsProvider, useHabits } from '@/context/habits';
import { PreferencesProvider, usePreferences } from '@/context/preferences';
import { useTheme } from '@/hooks/use-theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <PreferencesProvider>
      <HabitsProvider>
        <AuthProvider>
          <ThemedRoot />
        </AuthProvider>
      </HabitsProvider>
    </PreferencesProvider>
  );
}

const sheet = (...detents: number[]) => ({
  presentation: 'formSheet' as const,
  sheetAllowedDetents: detents,
  sheetGrabberVisible: true,
  sheetCornerRadius: Radius.lg,
});

/**
 * Root navigator, themed from the user's palette. On first launch only the welcome and
 * setup screens are reachable; once setup is done, only the app is.
 */
function ThemedRoot() {
  const theme = useTheme();
  const navigationTheme = useMemo(() => getNavigationTheme(theme), [theme]);
  const { hydrated: prefsReady, onboarded } = usePreferences();
  const { hydrated: habitsReady } = useHabits();
  const { hydrated: authReady } = useAuth();
  const ready = prefsReady && habitsReady && authReady;

  return (
    <ThemeProvider value={navigationTheme}>
      <StatusBar style={theme.isDark ? 'light' : 'dark'} />
      {ready ? <ReminderSync /> : null}
      {ready ? (
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: theme.background },
          }}>
          <Stack.Protected guard={onboarded} redirectTo="welcome">
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="habits" options={sheet(0.9)} />
            <Stack.Screen name="reminder" options={sheet(0.85, 1)} />
            <Stack.Screen name="day/[date]" options={sheet(0.65, 1)} />
            <Stack.Screen name="check-in" options={sheet(0.85, 1)} />
            <Stack.Screen name="account-sign-in" options={sheet(0.6, 1)} />
            <Stack.Screen name="sync-offer" options={sheet(0.6, 1)} />
            <Stack.Screen name="delete-account" options={sheet(0.55, 1)} />
            <Stack.Screen name="habit/[id]" options={sheet(0.75, 1)} />
            <Stack.Screen name="your-rules" options={sheet(0.9, 1)} />
            <Stack.Screen name="hibernation" options={sheet(0.75, 1)} />
          </Stack.Protected>

          <Stack.Protected guard={!onboarded} redirectTo="(tabs)">
            <Stack.Screen name="welcome" options={{ animation: 'fade' }} />
            <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
          </Stack.Protected>

          {/* First launch, and again from Settings. */}
          <Stack.Screen name="quiz" />
          <Stack.Screen name="add-habit" options={sheet(1)} />
          <Stack.Screen name="email-sign-in" options={sheet(0.75, 1)} />
          <Stack.Screen name="auth/callback" options={{ animation: 'fade' }} />
        </Stack>
      ) : null}
      <SplashOverlay />
    </ThemeProvider>
  );
}
