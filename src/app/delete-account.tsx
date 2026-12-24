import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Layout, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/auth';
import { useTheme } from '@/hooks/use-theme';

/** Asks once before deleting the account (Apple requires in-app deletion). */
export default function DeleteAccountSheet() {
  const theme = useTheme();
  const { email, deleteAccount } = useAuth();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <ThemedText type="title" accessibilityRole="header">
          Delete your account?
        </ThemedText>
        <ThemedText type="body" themeColor="textSecondary">
          This deletes {email ?? 'your account'} and everything synced to it. It can’t be undone.
          Habits on this phone stay here, and you can keep using Thryve without an account.
        </ThemedText>
      </View>
      {message ? (
        <ThemedText type="footnote" themeColor="textSecondary">
          {message}
        </ThemedText>
      ) : null}
      <View style={styles.actions}>
        <Button
          label="Delete my account"
          variant="secondary"
          disabled={busy}
          onPress={async () => {
            setBusy(true);
            const result = await deleteAccount();
            setBusy(false);
            if (result.ok) router.back();
            else setMessage(result.message ?? null);
          }}
        />
        <Button label="Keep my account" variant="plain" onPress={() => router.back()} />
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
    gap: Spacing.sm,
  },
  actions: {
    gap: Spacing.xs,
  },
});
