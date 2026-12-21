import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SignInOptions } from '@/components/account/sign-in-options';
import { Bear } from '@/components/bear/bear';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Layout, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/auth';
import { useTheme } from '@/hooks/use-theme';
import { goToSetup } from '@/utils/onboarding-flow';

/** First launch: sign in, or carry on without an account (everything stays on the phone). */
export default function WelcomeScreen() {
  const theme = useTheme();
  const { continueAsGuest, startSync } = useAuth();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={[styles.halo, { backgroundColor: theme.accentSoft }]}>
          <Bear size={96} />
        </View>

        <View style={styles.header}>
          <ThemedText type="largeTitle" accessibilityRole="header">
            Welcome to Thryve
          </ThemedText>
          <ThemedText type="body" themeColor="textSecondary">
            Small, good habits, one gentle day at a time.
          </ThemedText>
        </View>

        <View style={styles.actions}>
          <SignInOptions
            from="welcome"
            onSignedIn={() => {
              startSync();
              goToSetup();
            }}
          />
          <Button
            label="Continue without an account"
            variant="plain"
            onPress={() => {
              continueAsGuest();
              goToSetup();
            }}
          />
          <ThemedText type="footnote" themeColor="textTertiary" style={styles.note}>
            Without an account, everything stays on this phone. You can sign in later.
          </ThemedText>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: Layout.screenPadding,
    paddingTop: Spacing.huge,
    paddingBottom: Spacing.xxxl,
    gap: Spacing.xxl,
  },
  halo: {
    width: 120,
    height: 120,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    gap: Spacing.sm,
  },
  actions: {
    marginTop: 'auto',
    gap: Spacing.sm,
  },
  note: {
    textAlign: 'center',
    paddingHorizontal: Spacing.lg,
  },
});
