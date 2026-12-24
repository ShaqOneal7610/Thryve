import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { SignInOptions } from '@/components/account/sign-in-options';
import { ThemedText } from '@/components/themed-text';
import { Layout, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/auth';
import { useTheme } from '@/hooks/use-theme';

/** Sign in later, from Settings. A guest is then offered sync; nothing is wiped. */
export default function AccountSignInSheet() {
  const theme = useTheme();
  const { startSync } = useAuth();

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <ThemedText type="title" accessibilityRole="header">
          Sign in
        </ThemedText>
        <ThemedText type="subhead" themeColor="textSecondary">
          Keep your habits safe across phones. Everything already on this phone stays here.
        </ThemedText>
      </View>
      <SignInOptions
        from="settings"
        onSignedIn={(result) => {
          if (result.wasGuest) {
            router.replace('/sync-offer');
          } else {
            startSync();
            router.back();
          }
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: Layout.screenPadding,
    paddingTop: Spacing.xxl,
    paddingBottom: Spacing.xxxl,
    gap: Spacing.xxl,
  },
  header: {
    gap: Spacing.xs,
  },
});
