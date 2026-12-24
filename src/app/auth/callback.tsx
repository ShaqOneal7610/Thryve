import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useAuth } from '@/context/auth';
import { useTheme } from '@/hooks/use-theme';

/**
 * Where Google sign-in and email links return to (thryve://auth/callback). Finishes the
 * sign-in if it hasn't been already, then steps out of the way.
 */
export default function AuthCallback() {
  const theme = useTheme();
  const { code } = useLocalSearchParams<{ code?: string }>();
  const { completeFromCode } = useAuth();

  useEffect(() => {
    const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));
    if (code) completeFromCode(code).finally(leave);
    else leave();
  }, [code, completeFromCode]);

  return (
    <View style={[styles.center, { backgroundColor: theme.background }]}>
      <ActivityIndicator color={theme.accentText} />
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
