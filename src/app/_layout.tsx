import { Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useMemo, useState } from 'react';

import { ReminderSync } from '@/components/reminders/reminder-sync';
import { SplashOverlay } from '@/components/splash-overlay';
import { LoadProblem } from '@/components/ui/load-problem';
import { getNavigationTheme, Radius } from '@/constants/theme';
import { AuthProvider, useAuth } from '@/context/auth';
import { HabitsProvider, useHabits } from '@/context/habits';
import { PreferencesProvider, usePreferences } from '@/context/preferences';
import { useTheme } from '@/hooks/use-theme';
import { loadSaved, startFresh, StorageKeys, useFailedKeys } from '@/lib/local-store';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  // A new key makes AuthProvider read the saved account again.
  const [accountLoad, setAccountLoad] = useState(0);
  return (
    <PreferencesProvider>
      <HabitsProvider>
        <AuthProvider key={accountLoad}>
          <ThemedRoot reloadAccount={() => setAccountLoad((count) => count + 1)} />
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
function ThemedRoot({ reloadAccount }: { reloadAccount: () => void }) {
  const theme = useTheme();
  const navigationTheme = useMemo(() => getNavigationTheme(theme), [theme]);
  const prefs = usePreferences();
  const habits = useHabits();
  const { hydrated: authReady } = useAuth();
  const { onboarded } = prefs;

  // Saved data that didn't open: show that instead of the app, so nothing replaces it.
  const failedKeys = useFailedKeys();
  const failed = Object.values(StorageKeys).filter((key) => failedKeys.has(key));
  const accountFailed = failed.includes(StorageKeys.account);
  const [reopening, setReopening] = useState(false);
  const problem = failed.length > 0 || prefs.loadFailed || habits.loadFailed || reopening;
  const ready = prefs.hydrated && habits.hydrated && authReady && !problem;

  const retry = async () => {
    setReopening(true);
    await Promise.all([
      prefs.loadFailed ? prefs.retryLoad() : null,
      habits.loadFailed ? habits.retryLoad() : null,
    ]);
    if (accountFailed && (await loadSaved(StorageKeys.account)).status !== 'failed') {
      reloadAccount();
      return;
    }
    setReopening(false);
  };

  const startFreshAll = async () => {
    if (habits.loadFailed && !(await habits.startFreshHabits())) return false;
    // Someone whose habits did open has been through setup already.
    const onboardedBefore = habits.hydrated && habits.showedUpDays.length > 0;
    if (
      prefs.loadFailed &&
      !(await prefs.startFreshPreferences({ onboarded: onboardedBefore }))
    ) {
      return false;
    }
    // Without its saved account the app is already in the signed-out, not-syncing state.
    return accountFailed ? startFresh(StorageKeys.account) : true;
  };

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
          </Stack.Protected>

          {/* "Let's get to know you": first launch, and again from Settings. */}
          <Stack.Screen name="quiz" options={{ gestureEnabled: false }} />
          <Stack.Screen name="add-habit" options={sheet(1)} />
          <Stack.Screen name="email-sign-in" options={sheet(0.75, 1)} />
          <Stack.Screen name="auth/callback" options={{ animation: 'fade' }} />
        </Stack>
      ) : null}
      {problem ? (
        <LoadProblem
          onRetry={retry}
          onStartFresh={startFreshAll}
          canStartFresh={failed.every((key) => failedKeys.get(key) === 'unreadable')}
        />
      ) : null}
      <SplashOverlay />
    </ThemeProvider>
  );
}
