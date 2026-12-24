import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Layout, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/auth';
import { useTheme } from '@/hooks/use-theme';

/** After a guest signs in: offer to bring their habits along. Either way nothing is removed. */
export default function SyncOfferSheet() {
  const theme = useTheme();
  const { email, startSync, keepOnPhoneOnly } = useAuth();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.content}>
      <View style={[styles.icon, { backgroundColor: theme.accentSoft }]}>
        <Icon name={{ ios: 'arrow.triangle.2.circlepath', android: 'sync', web: 'sync' }} size={28} />
      </View>
      <View style={styles.header}>
        <ThemedText type="title" accessibilityRole="header">
          Bring your habits with you?
        </ThemedText>
        <ThemedText type="body" themeColor="textSecondary">
          {email ? `You’re signed in as ${email}. ` : ''}Your habits and check-ins on this phone
          can be saved to your account. Nothing on this phone is removed either way.
        </ThemedText>
      </View>
      {failed ? (
        <ThemedText type="footnote" themeColor="textSecondary">
          Syncing didn’t work just now. Your data is still on this phone; try again from Settings.
        </ThemedText>
      ) : null}
      <View style={styles.actions}>
        <Button
          label="Sync my habits"
          disabled={busy}
          onPress={async () => {
            setBusy(true);
            const ok = await startSync();
            setBusy(false);
            if (ok) router.back();
            else setFailed(true);
          }}
        />
        <Button
          label="Keep them on this phone only"
          variant="plain"
          onPress={() => {
            keepOnPhoneOnly();
            router.back();
          }}
        />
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
  icon: {
    width: 64,
    height: 64,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    gap: Spacing.sm,
  },
  actions: {
    gap: Spacing.xs,
  },
});
