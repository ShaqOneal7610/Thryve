import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Layout, Radius, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/context/auth';
import { useTheme } from '@/hooks/use-theme';
import { goToSetup } from '@/utils/onboarding-flow';

/**
 * Email sign-in with a one-time code (the email also carries a link that works too).
 * Opened from the welcome screen or from Settings.
 */
export default function EmailSignInSheet() {
  const theme = useTheme();
  const { from } = useLocalSearchParams<{ from?: 'welcome' | 'settings' }>();
  const { sendEmailCode, verifyEmailCode, startSync } = useAuth();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const inputStyle = [
    styles.input,
    { backgroundColor: theme.surface, color: theme.text, borderColor: theme.separator },
  ];
  const validEmail = /^\S+@\S+\.\S+$/.test(email.trim());

  const send = async () => {
    setBusy(true);
    setMessage(null);
    const result = await sendEmailCode(email.trim());
    setBusy(false);
    if (result.ok) setSentTo(email.trim());
    else setMessage(result.message ?? null);
  };

  const verify = async () => {
    if (!sentTo) return;
    setBusy(true);
    setMessage(null);
    const result = await verifyEmailCode(sentTo, code.trim());
    setBusy(false);
    if (!result.ok) {
      setMessage(result.message ?? null);
      return;
    }
    router.back();
    if (from === 'welcome') {
      startSync();
      goToSetup();
    } else if (result.wasGuest) {
      router.push('/sync-offer');
    } else {
      startSync();
    }
  };

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled">
      <View style={styles.header}>
        <ThemedText type="title" accessibilityRole="header">
          {sentTo ? 'Check your email' : 'Continue with email'}
        </ThemedText>
        <ThemedText type="subhead" themeColor="textSecondary">
          {sentTo
            ? `We sent a code to ${sentTo}. Type it here, or tap the link in the email.`
            : 'We’ll email you a code to sign in. No password needed.'}
        </ThemedText>
      </View>

      {sentTo ? (
        <TextInput
          value={code}
          onChangeText={(text) => setCode(text.replace(/\D/g, ''))}
          placeholder="Code"
          placeholderTextColor={theme.textTertiary}
          keyboardType="number-pad"
          autoComplete="one-time-code"
          textContentType="oneTimeCode"
          maxLength={10}
          accessibilityLabel="Code from your email"
          style={[inputStyle, styles.code]}
        />
      ) : (
        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder="you@example.com"
          placeholderTextColor={theme.textTertiary}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          textContentType="emailAddress"
          accessibilityLabel="Email address"
          style={inputStyle}
        />
      )}

      {message ? (
        <ThemedText type="footnote" themeColor="textSecondary">
          {message}
        </ThemedText>
      ) : null}

      <View style={styles.actions}>
        {sentTo ? (
          <>
            <Button label="Sign in" disabled={busy || code.trim().length < 6} onPress={verify} />
            <Button
              label="Use a different email"
              variant="plain"
              onPress={() => {
                setSentTo(null);
                setCode('');
                setMessage(null);
              }}
            />
          </>
        ) : (
          <Button label="Send code" disabled={busy || !validEmail} onPress={send} />
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: Layout.screenPadding,
    paddingTop: Spacing.xxl,
    paddingBottom: Spacing.xxxl,
    gap: Spacing.xl,
  },
  header: {
    gap: Spacing.xs,
  },
  input: {
    ...Typography.body,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    minHeight: 52,
  },
  code: {
    ...Typography.title,
    letterSpacing: 6,
    textAlign: 'center',
  },
  actions: {
    gap: Spacing.xs,
  },
});
