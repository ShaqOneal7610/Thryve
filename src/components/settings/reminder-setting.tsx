import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Icon } from '@/components/ui/icon';
import { GroupedList } from '@/components/ui/list-row';
import { Switch } from '@/components/ui/switch';
import { Spacing } from '@/constants/theme';
import { usePreferences } from '@/context/preferences';
import { describeReminder } from '@/data/reminders';
import { useTheme } from '@/hooks/use-theme';

/**
 * The single daily reminder: one switch and one row to change when it comes.
 * Deliberately not a list, so there is no way to add a second reminder.
 */
export function ReminderSetting() {
  const theme = useTheme();
  const { reminder, reminderOn, setReminderOn } = usePreferences();

  return (
    <View style={styles.wrap}>
      <GroupedList>
        {[
          <View key="switch" style={styles.row}>
            <Icon name={{ ios: 'bell', android: 'notifications', web: 'notifications' }} size={22} color="textSecondary" />
            <View style={styles.text}>
              <ThemedText type="callout">Daily reminder</ThemedText>
              <ThemedText type="footnote" themeColor="textTertiary">
                {reminderOn ? 'On, once a day' : 'Off'}
              </ThemedText>
            </View>
            <Switch
              value={reminderOn}
              onValueChange={setReminderOn}
              accessibilityLabel="Daily reminder"
            />
          </View>,
          <Pressable
            key="when"
            accessibilityRole="button"
            accessibilityHint="Change when your one reminder comes"
            onPress={() => router.push('/reminder')}
            style={({ pressed }) => [styles.row, pressed && { backgroundColor: theme.surfaceMuted }]}>
            <Icon name={{ ios: 'clock', android: 'schedule', web: 'schedule' }} size={22} color="textSecondary" />
            <View style={styles.text}>
              <ThemedText type="callout" themeColor={reminderOn ? 'text' : 'textSecondary'}>
                When
              </ThemedText>
              <ThemedText type="footnote" themeColor="textTertiary">
                {describeReminder(reminder)}
              </ThemedText>
            </View>
            <Icon name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} size={16} color="textTertiary" />
          </Pressable>,
        ]}
      </GroupedList>
      <ThemedText type="footnote" themeColor="textTertiary" style={styles.note}>
        Thryve sends one reminder a day at most. There’s no way to add more, on purpose.
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: Spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    minHeight: 64,
  },
  text: {
    flex: 1,
    gap: Spacing.xxs,
  },
  note: {
    paddingHorizontal: Spacing.lg,
  },
});
