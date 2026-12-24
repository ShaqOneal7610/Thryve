import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { NOTIFICATION_PROMISE } from '@/components/reminders/notification-promise';
import { useReminderPermission, useReminderPlan } from '@/components/reminders/use-reminder-plan';
import { GroupNote } from '@/components/settings/settings-group';
import { Button } from '@/components/ui/button';
import { PlainRow, PlainSwitchRow } from '@/components/ui/plain-row';
import { Spacing } from '@/constants/theme';
import { useHabits } from '@/context/habits';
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
  const { reminder, reminderOn, setReminderOn, reminderOffIds, bedtime, wakeTime } = usePreferences();
  const { habits, activePause } = useHabits();
  const plan = useReminderPlan();
  const { granted, request } = useReminderPermission();
  const quiet = isQuietTime(reminder.minutes, bedtime, wakeTime);

  let status = 'Off';
  if (reminderOn) {
    status = plan
      ? `Next: “${plan.body}”`
      : activePause
        ? 'Quiet while everything is paused'
        : habits.every((habit) => reminderOffIds.includes(habit.id))
          ? 'On, but there’s no habit for it to mention'
          : 'On, once a day at most';
  }

  return (
    <View style={styles.wrap}>
      <View>
        <PlainSwitchRow
          title="Daily reminder"
          detail={status}
          value={reminderOn}
          onValueChange={setReminderOn}
        />
        <PlainRow
          title="When"
          detail={describeReminder(reminder)}
          hint="Change when your one reminder comes"
          onPress={() => router.push('/reminder')}
        />
      </View>
      {reminderOn && quiet ? (
        <GroupNote>
          This time falls in your quiet hours, so it won’t be sent. Pick a time outside them.
        </GroupNote>
      ) : null}
      {reminderOn && native && granted === false ? (
        <View style={styles.permission}>
          <GroupNote>Notifications are off for Thryve, so the reminder can’t arrive yet.</GroupNote>
          <Button label="Allow notifications" variant="soft" onPress={request} />
        </View>
      ) : null}
      <GroupNote>{NOTIFICATION_PROMISE}</GroupNote>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: Spacing.sm,
  },
  permission: {
    alignItems: 'flex-start',
    gap: Spacing.md,
  },
});
