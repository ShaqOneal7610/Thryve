import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Bear } from '@/components/bear/bear';
import { AnchorPicker } from '@/components/reminders/anchor-picker';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Layout, Radius, Spacing } from '@/constants/theme';
import { usePreferences } from '@/context/preferences';
import { useTheme } from '@/hooks/use-theme';

/**
 * Welcome: set up the one daily reminder, anchored to something the person already does.
 * Skipping is fine; the reminder stays off and can be turned on in Settings.
 */
export default function OnboardingScreen() {
  const theme = useTheme();
  const { reminder, setReminder, setReminderOn, setOnboarded } = usePreferences();
  const [draft, setDraft] = useState(reminder);

  const finish = (withReminder: boolean) => {
    if (withReminder) setReminder(draft);
    setReminderOn(withReminder);
    setOnboarded(true);
    router.replace('/');
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={[styles.halo, { backgroundColor: theme.accentSoft }]}>
          <Bear size={84} />
        </View>

        <View style={styles.header}>
          <ThemedText type="largeTitle" accessibilityRole="header">
            One gentle reminder
          </ThemedText>
          <ThemedText type="body" themeColor="textSecondary">
            Thryve sends just one reminder a day, never more. Tie it to something you
            already do.
          </ThemedText>
        </View>

        <AnchorPicker value={draft} onChange={setDraft} />

        <View style={styles.actions}>
          <Button label="Continue" onPress={() => finish(true)} />
          <Button label="No reminder for now" variant="plain" onPress={() => finish(false)} />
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
    paddingHorizontal: Layout.screenPadding,
    paddingTop: Spacing.huge,
    paddingBottom: Spacing.xxxl,
    gap: Spacing.xxl,
  },
  halo: {
    width: 108,
    height: 108,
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
