import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { GroupNote, SettingsRow, SwitchRow } from '@/components/settings/settings-row';
import { useReminderPermission, useReminderPlan } from '@/components/reminders/use-reminder-plan';
import { Button } from '@/components/ui/button';
import { GroupedList } from '@/components/ui/list-row';
import { Spacing } from '@/constants/theme';
import { usePreferences } from '@/context/preferences';
import { describeReminder } from '@/data/reminders';
import { isQuietTime } from '@/lib/reminder-scheduler';

const native = process.env.EXPO_OS === 'ios' || process.env.EXPO_OS === 'android';

/**
 * The single daily reminder: one switch and one row to change when it comes, with a
 * preview of exactly what the next one will say. Deliberately not a list, so there is no
 * way to add a second reminder.
 */
export function ReminderSetting() {
  const { reminder, reminderOn, setReminderOn, bedtime, wakeTime } = usePreferences();
  const plan = useReminderPlan();
  const { granted, request } = useReminderPermission();
  const quiet = isQuietTime(reminder.minutes, bedtime, wakeTime);

  let status = 'Off';
  if (reminderOn) {
    status = plan ? `Next: “${plan.body}”` : 'On, once a day at most';
  }

  return (
    <View style={styles.wrap}>
      <GroupedList>
        {[
          <SwitchRow
            key="switch"
            icon={{ ios: 'bell', android: 'notifications', web: 'notifications' }}
            title="Daily reminder"
            detail={status}
            value={reminderOn}
            onValueChange={setReminderOn}
          />,
          <SettingsRow
            key="when"
            icon={{ ios: 'clock', android: 'schedule', web: 'schedule' }}
            title="When"
            titleColor={reminderOn ? 'text' : 'textSecondary'}
            detail={describeReminder(reminder)}
            accessibilityHint="Change when your one reminder comes"
            onPress={() => router.push('/reminder')}
          />,
        ]}
      </GroupedList>
      {reminderOn && quiet ? (
        <GroupNote>
          This time falls in your quiet hours, so it won’t be sent. Pick an earlier moment.
        </GroupNote>
      ) : null}
      {reminderOn && native && granted === false ? (
        <View style={styles.permission}>
          <GroupNote>Notifications are off for Thryve, so the reminder can’t arrive yet.</GroupNote>
          <View style={styles.allow}>
            <Button label="Allow notifications" variant="plain" onPress={request} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: Spacing.sm,
  },
  permission: {
    gap: Spacing.xs,
  },
  allow: {
    alignItems: 'flex-start',
  },
});
