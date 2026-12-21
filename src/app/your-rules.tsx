import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, Share, StyleSheet, View } from 'react-native';

import { NotificationPromise } from '@/components/reminders/notification-promise';
import { MoodBackupRow } from '@/components/settings/mood-backup-row';
import { GroupNote, SettingsRow, SwitchRow } from '@/components/settings/settings-row';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { GroupedList } from '@/components/ui/list-row';
import { TimePickerSheet } from '@/components/ui/time-picker-sheet';
import { Layout, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/auth';
import { useHabits } from '@/context/habits';
import { usePreferences } from '@/context/preferences';
import { buildEmpty, buildSeed } from '@/data/seed';
import { useTheme } from '@/hooks/use-theme';
import { formatClockTime, formatLongDate, fromDayKey } from '@/utils/date';

const icons = {
  bell: { ios: 'bell', android: 'notifications', web: 'notifications' },
  habit: { ios: 'bell.badge', android: 'notification_add', web: 'notification_add' },
  moon: { ios: 'moon', android: 'bedtime', web: 'bedtime' },
  sun: { ios: 'sunrise', android: 'wb_twilight', web: 'wb_twilight' },
  haptics: { ios: 'hand.tap', android: 'touch_app', web: 'touch_app' },
  bear: { ios: 'bubble.left', android: 'chat_bubble_outline', web: 'chat_bubble_outline' },
  count: { ios: 'number', android: 'tag', web: 'tag' },
  seal: { ios: 'checkmark.seal', android: 'verified', web: 'verified' },
  snow: { ios: 'snowflake', android: 'ac_unit', web: 'ac_unit' },
  export: { ios: 'square.and.arrow.up', android: 'ios_share', web: 'ios_share' },
  delete: { ios: 'trash', android: 'delete', web: 'delete' },
  sample: { ios: 'tray.and.arrow.down', android: 'download', web: 'download' },
  fresh: { ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' },
} as const;

/**
 * Your rules: every switch in one place, plus Hibernation and the user's own data.
 * Thryve works the same whichever way each switch is set.
 */
export default function YourRulesSheet() {
  const theme = useTheme();
  const prefs = usePreferences();
  const { habits, snapshot, resetTo, activePause } = useHabits();
  const { syncOn, moodBackupOn, deleteEverywhere } = useAuth();
  const [pickingWake, setPickingWake] = useState(false);

  const habitReminderOn = (id: string) => !prefs.reminderOffIds.includes(id);
  const setHabitReminder = (id: string, on: boolean) =>
    prefs.setReminderOffIds(
      on ? prefs.reminderOffIds.filter((item) => item !== id) : [...prefs.reminderOffIds, id]
    );

  const exportData = () => {
    Share.share({ message: JSON.stringify(snapshot, null, 2) }).catch(() => {});
  };

  const deleteOnPhone = () => {
    Alert.alert(
      'Delete on this phone?',
      !syncOn
        ? 'This clears your habits, their history and your check-ins on this phone. Your settings, like theme and reminder, stay.'
        : moodBackupOn
          ? 'This clears your habits, their history and your check-ins on this phone. The copy in your account stays. Your settings, like theme and reminder, stay.'
          : 'This clears your habits, their history and your check-ins on this phone. Your habits stay in your account. Your check-ins aren’t backed up, so they’ll be gone. Your settings, like theme and reminder, stay.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => resetTo(buildEmpty()) },
      ]
    );
  };

  const deleteBoth = () => {
    Alert.alert(
      'Delete on this phone and in your account?',
      'This clears your habits, their history and your check-ins on this phone and in your account copy. If another phone is signed in, it puts its copy back the next time it saves a change, so delete on that phone first. Your settings, like theme and reminder, stay.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete both',
          style: 'destructive',
          onPress: async () => {
            const result = await deleteEverywhere();
            if (!result.ok && result.message) Alert.alert('Not deleted', result.message);
          },
        },
      ]
    );
  };

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.content}
      nestedScrollEnabled>
      <View style={styles.header}>
        <ThemedText type="title" accessibilityRole="header">
          Your rules
        </ThemedText>
        <ThemedText type="subhead" themeColor="textSecondary">
          Every switch in one place.
        </ThemedText>
      </View>

      <Group title="Reminders">
        <GroupedList>
          {[
            <SwitchRow
              key="daily"
              icon={icons.bell}
              title="Daily reminder"
              detail="One a day at most"
              value={prefs.reminderOn}
              onValueChange={prefs.setReminderOn}
            />,
            ...habits.map((habit) => (
              <SwitchRow
                key={habit.id}
                icon={icons.habit}
                title={habit.title}
                detail={habitReminderOn(habit.id) ? 'Can be reminded' : 'Your cue does the work'}
                value={habitReminderOn(habit.id)}
                onValueChange={(on) => setHabitReminder(habit.id, on)}
              />
            )),
          ]}
        </GroupedList>
        <NotificationPromise />
      </Group>

      <Group title="Quiet hours">
        <GroupedList>
          {[
            <SettingsRow
              key="bedtime"
              icon={icons.moon}
              title="Bedtime"
              detail={
                prefs.bedtime === null
                  ? 'Set it in Bedtime'
                  : formatClockTime(prefs.bedtime)
              }
              accessibilityHint="Opens Bedtime"
              onPress={() => {
                router.back();
                router.navigate('/bedtime');
              }}
            />,
            <SettingsRow
              key="wake"
              icon={icons.sun}
              title="Wake time"
              detail={formatClockTime(prefs.wakeTime)}
              accessibilityHint="Change when your quiet hours end"
              onPress={() => setPickingWake(true)}
            />,
          ]}
        </GroupedList>
        <GroupNote>Nothing is ever sent between your bedtime and wake time.</GroupNote>
      </Group>

      <Group title="Feel">
        <GroupedList>
          {[
            <SwitchRow
              key="haptics"
              icon={icons.haptics}
              title="Haptics"
              detail="Soft taps when you tick a habit"
              value={prefs.hapticsOn}
              onValueChange={prefs.setHapticsOn}
            />,
            <SwitchRow
              key="bear"
              icon={icons.bear}
              title="The bear’s comments"
              detail="Short lines from the bear on Home"
              value={prefs.bearCommentsOn}
              onValueChange={prefs.setBearCommentsOn}
            />,
          ]}
        </GroupedList>
      </Group>

      <Group title="Home and grid">
        <GroupedList>
          {[
            <SwitchRow
              key="count"
              icon={icons.count}
              title="Days you showed up"
              detail="The count that never goes down"
              value={prefs.showDaysCount}
              onValueChange={prefs.setShowDaysCount}
            />,
            <SwitchRow
              key="seals"
              icon={icons.seal}
              title="Week seals"
              detail="A stitched border when a week’s target is met"
              value={prefs.showWeekSeals}
              onValueChange={prefs.setShowWeekSeals}
            />,
          ]}
        </GroupedList>
      </Group>

      <Group title="Hibernation">
        <GroupedList>
          {[
            <SettingsRow
              key="hibernation"
              icon={icons.snow}
              title="Hibernation"
              detail={
                activePause
                  ? `Hibernating since ${formatLongDate(fromDayKey(activePause.start))}`
                  : 'Pause everything, free and with no time limit'
              }
              onPress={() => router.push('/hibernation')}
            />,
          ]}
        </GroupedList>
      </Group>

      <Group title="Your data">
        <GroupedList>
          {[
            <SettingsRow
              key="export"
              icon={icons.export}
              title="Export my data"
              detail="Your habits and mood check-ins, as a text file you share"
              onPress={exportData}
            />,
            ...(syncOn ? [<MoodBackupRow key="moods" />] : []),
            <SettingsRow
              key="delete-phone"
              icon={icons.delete}
              title="Delete on this phone"
              detail={
                syncOn
                  ? 'Clears your habits and check-ins here. Your account copy stays'
                  : 'Clears your habits and check-ins'
              }
              accessibilityHint="Asks before deleting"
              onPress={deleteOnPhone}
            />,
            ...(syncOn
              ? [
                  <SettingsRow
                    key="delete-everywhere"
                    icon={icons.delete}
                    title="Delete everywhere"
                    detail="Clears this phone and your account copy"
                    accessibilityHint="Asks before deleting"
                    onPress={deleteBoth}
                  />,
                ]
              : []),
          ]}
        </GroupedList>
      </Group>

      {__DEV__ ? (
        <Group title="Developer">
          <GroupedList>
            {[
              <SettingsRow
                key="seed"
                icon={icons.sample}
                title="Load sample history"
                detail="About 10 weeks of placeholder data"
                onPress={() => resetTo(buildSeed())}
              />,
              <SettingsRow
                key="fresh"
                icon={icons.fresh}
                title="Start fresh"
                detail="No history, the default habits"
                onPress={() => resetTo(buildEmpty())}
              />,
              <SettingsRow
                key="replay"
                icon={icons.fresh}
                title="Replay first launch"
                detail="Erases history. Welcome and the quiz again, as a new user"
                onPress={() => {
                  resetTo(buildEmpty());
                  // A new user has no reminder and no bedtime until the quiz sets them.
                  prefs.setReminderOn(false);
                  prefs.setBedtime(null);
                  prefs.setQuizAnswers(null);
                  prefs.setFirstUsedOn(null);
                  prefs.setSeenExtras([]);
                  prefs.setCelebratedSeals([]);
                  prefs.setOnboarded(false);
                }}
              />,
            ]}
          </GroupedList>
        </Group>
      ) : null}

      <View style={styles.done}>
        <Button label="Done" variant="plain" onPress={() => router.back()} />
      </View>

      <TimePickerSheet
        visible={pickingWake}
        title="Quiet hours end at"
        initialMinutes={prefs.wakeTime}
        confirmLabel="Set wake time"
        onConfirm={prefs.setWakeTime}
        onClose={() => setPickingWake(false)}
      />
    </ScrollView>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.group}>
      <ThemedText type="headline" accessibilityRole="header">
        {title}
      </ThemedText>
      {children}
    </View>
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
  group: {
    gap: Spacing.md,
  },
  done: {
    alignItems: 'center',
  },
});
