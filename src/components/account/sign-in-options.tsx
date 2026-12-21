import * as AppleAuthentication from 'expo-apple-authentication';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Radius, Spacing } from '@/constants/theme';
import { useAuth, type SignInResult } from '@/context/auth';
import { useTheme } from '@/hooks/use-theme';

type SignInOptionsProps = {
  /** Where the email sheet should report back to. */
  from: 'welcome' | 'settings';
  onSignedIn: (result: Extract<SignInResult, { ok: true }>) => void;
};

/**
 * "Continue with Apple" (iOS only), "Continue with Google" and "Continue with email".
 * Apple's own button is used on iOS, as Apple's guidelines ask.
 */
export function SignInOptions({ from, onSignedIn }: SignInOptionsProps) {
  const theme = useTheme();
  const { configured, signInWithApple, signInWithGoogle } = useAuth();
  const [appleAvailable, setAppleAvailable] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'ios') AppleAuthentication.isAvailableAsync().then(setAppleAvailable);
  }, []);

  const run = async (signIn: () => Promise<SignInResult>) => {
    setBusy(true);
    setMessage(null);
    const result = await signIn();
    setBusy(false);
    if (result.ok) onSignedIn(result);
    else if (result.message) setMessage(result.message);
  };

  return (
    <View style={styles.wrap}>
      {appleAvailable ? (
        <AppleAuthentication.AppleAuthenticationButton
          buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
          buttonStyle={
            theme.isDark
              ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE
              : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK
          }
          cornerRadius={Radius.full}
          style={styles.apple}
          onPress={() => run(signInWithApple)}
        />
      ) : null}
      <Button
        variant="secondary"
        label="Continue with Google"
        icon={{ ios: 'globe', android: 'language', web: 'language' }}
        disabled={busy || !configured}
        onPress={() => run(signInWithGoogle)}
      />
      <Button
        variant="secondary"
        label="Continue with email"
        icon={{ ios: 'envelope', android: 'mail', web: 'mail' }}
        disabled={busy || !configured}
        onPress={() => router.push({ pathname: '/email-sign-in', params: { from } })}
      />
      {message || !configured ? (
        <Animated.View entering={FadeIn.duration(300)}>
          <ThemedText type="footnote" themeColor="textSecondary" style={styles.message}>
            {message ?? 'Sign-in isn’t set up yet, so accounts are turned off for now.'}
          </ThemedText>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: Spacing.md,
  },
  apple: {
    height: 54,
  },
  message: {
    textAlign: 'center',
  },
});
