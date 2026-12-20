import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AnchorPicker } from '@/components/reminders/anchor-picker';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Layout, Spacing } from '@/constants/theme';
import { usePreferences } from '@/context/preferences';
import { useTheme } from '@/hooks/use-theme';

/** Sheet for changing when the single daily reminder comes. Opened from Settings. */
export default function ReminderSheet() {
  const theme = useTheme();
  const { reminder, setReminder, setReminderOn } = usePreferences();
  const [draft, setDraft] = useState(reminder);

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.content}
      nestedScrollEnabled>
      <View style={styles.header}>
        <ThemedText type="title" accessibilityRole="header">
          Daily reminder
        </ThemedText>
        <ThemedText type="subhead" themeColor="textSecondary">
          Still just one a day. Changing it moves your reminder; it never adds another.
        </ThemedText>
      </View>

      <AnchorPicker value={draft} onChange={setDraft} />

      <Button
        label="Save"
        onPress={() => {
          setReminder(draft);
          setReminderOn(true);
          router.back();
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
