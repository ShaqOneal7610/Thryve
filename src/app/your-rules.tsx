import { useState } from 'react';
import { Alert, Share } from 'react-native';

import { GroupNote, SettingsGroup } from '@/components/settings/settings-group';
import { Button } from '@/components/ui/button';
import { PlainRow, PlainSwitchRow } from '@/components/ui/plain-row';
import { SheetContent } from '@/components/ui/sheet-content';
import { TimePickerSheet } from '@/components/ui/time-picker-sheet';
import { useAuth } from '@/context/auth';
import { useHabits } from '@/context/habits';
import { usePreferences } from '@/context/preferences';
import { buildEmpty, buildSeed } from '@/data/seed';
import { FALLBACK_NIGHT_START } from '@/lib/reminder-plan';
import { formatClockTime } from '@/utils/date';
import { closeScreen } from '@/utils/close-screen';

/**
 * Your rules: every switch in one place, plus the user's own data.
 * Thryve works the same whichever way each switch is set.
 */
export default function YourRulesSheet() {
  const prefs = usePreferences();
  const { habits, snapshot, resetTo, checkIns } = useHabits();
  // Check-ins are hidden in this version, so only someone who has some reads about them.
  const history = checkIns.length ? 'your habits, their history and your check-ins' : 'your habits and their history';
  const { syncOn, moodBackupOn, deleteEverywhere } = useAuth();
  const [picking, setPicking] = useState<'bedtime' | 'wake' | null>(null);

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
        ? `This clears ${history} on this phone. Your settings, like theme and reminder, stay.`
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
    <SheetContent
      title="Your rules"
      onClose={closeScreen}
      footer={<Button label="Done" variant="secondary" onPress={closeScreen} />}>
      <SettingsGroup title="Quiet hours">
        <PlainRow
          title="Bedtime"
          detail={prefs.bedtime === null ? `Not set. Quiet from ${formatClockTime(FALLBACK_NIGHT_START)}` : formatClockTime(prefs.bedtime)}
          hint="Change when your quiet hours start"
          onPress={() => setPicking('bedtime')}
        />
        <PlainRow
          title="Wake time"
          detail={formatClockTime(prefs.wakeTime)}
          hint="Change when your quiet hours end"
          onPress={() => setPicking('wake')}
        />
        <GroupNote>Nothing is ever sent between your bedtime and wake time.</GroupNote>
      </SettingsGroup>

      {habits.length > 0 ? (
        <SettingsGroup title="Which habits the reminder can mention">
          {habits.map((habit) => (
            <PlainSwitchRow
              key={habit.id}
              title={habit.title}
              value={habitReminderOn(habit.id)}
              onValueChange={(on) => setHabitReminder(habit.id, on)}
            />
          ))}
        </SettingsGroup>
      ) : null}

      <SettingsGroup title="Feel">
        <PlainSwitchRow
          title="Vibration"
          detail="Soft taps when you tick a habit"
          value={prefs.hapticsOn}
          onValueChange={prefs.setHapticsOn}
        />
        <PlainSwitchRow
          title="Short lines on Home"
          detail="Like “Two down, two to go”"
          value={prefs.bearCommentsOn}
          onValueChange={prefs.setBearCommentsOn}
        />
        <PlainSwitchRow
          title="Week celebration"
          detail="When you reach your days for the week"
          value={prefs.showWeekSeals}
          onValueChange={prefs.setShowWeekSeals}
        />
      </SettingsGroup>

      <SettingsGroup title="Your data">
        <PlainRow
          title="Export"
          detail={`${checkIns.length ? 'Your habits and check-ins' : 'Your habits and their history'}, as text you can share`}
          onPress={exportData}
        />
        <PlainRow
          title="Delete on this phone"
          detail={
            syncOn
              ? 'Clears your habits and check-ins here. Your account copy stays'
              : `Clears ${history}`
          }
          hint="Asks before deleting"
          onPress={deleteOnPhone}
        />
        {syncOn ? (
          <PlainRow
            title="Delete everywhere"
            detail="Clears this phone and your account copy"
            hint="Asks before deleting"
            onPress={deleteBoth}
          />
        ) : null}
      </SettingsGroup>

      {__DEV__ ? (
        <SettingsGroup title="Developer">
          <PlainRow
            title="Load sample history"
            detail="About 10 weeks of placeholder data"
            onPress={() => resetTo(buildSeed())}
          />
          <PlainRow
            title="Start fresh"
            detail="No habits and no history"
            onPress={() => resetTo(buildEmpty())}
          />
          <PlainRow
            title="Replay first launch"
            detail="Erases history. The three slides again, as a new user"
            onPress={() => {
              resetTo(buildEmpty());
              // A new user has no reminder and no bedtime until they set them.
              prefs.setReminderOn(false);
              prefs.setBedtime(null);
              prefs.setQuizAnswers(null);
              prefs.setFirstUsedOn(null);
              prefs.setSeenExtras([]);
              prefs.setCelebratedSeals([]);
              prefs.setOnboarded(false);
            }}
          />
        </SettingsGroup>
      ) : null}

      <TimePickerSheet
        visible={picking === 'bedtime'}
        title="Quiet hours start at"
        initialMinutes={prefs.bedtime ?? FALLBACK_NIGHT_START}
        confirmLabel="Set bedtime"
        onConfirm={prefs.setBedtime}
        onClose={() => setPicking(null)}
      />
      <TimePickerSheet
        visible={picking === 'wake'}
        title="Quiet hours end at"
        initialMinutes={prefs.wakeTime}
        confirmLabel="Set wake time"
        onConfirm={prefs.setWakeTime}
        onClose={() => setPicking(null)}
      />
    </SheetContent>
  );
}
