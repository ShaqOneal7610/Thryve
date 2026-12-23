import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Spacing } from '@/constants/theme';
import { usePreferences } from '@/context/preferences';
import { cueDoingTheWork, type Ledger } from '@/data/gentle';
import type { Habit } from '@/types/habits';

/**
 * After three steady weeks, offers once to switch this habit's reminder off, because the
 * cue may be doing the work now. Once it is off, says so and offers it back.
 */
export function ReminderNote({ habit, ledger }: { habit: Habit; ledger: Ledger }) {
  const { reminderOn, reminderOffIds, setReminderOffIds, reminderKeptIds, setReminderKeptIds } =
    usePreferences();

  if (!reminderOn) return null;
  if (reminderOffIds.includes(habit.id)) {
    return (
      <View style={styles.note}>
        <ThemedText themeColor="textSecondary" style={styles.words}>
          The reminder is off for this habit.
        </ThemedText>
        <View style={styles.actions}>
          <Button
            label="Turn it back on"
            variant="plain"
            onPress={() => setReminderOffIds(reminderOffIds.filter((id) => id !== habit.id))}
          />
        </View>
      </View>
    );
  }

  if (reminderKeptIds.includes(habit.id) || !cueDoingTheWork(ledger, habit)) {
    return null;
  }
  return (
    <View style={styles.note}>
      <ThemedText themeColor="textSecondary" style={styles.words}>
        Three steady weeks. Want to turn this reminder off?
      </ThemedText>
      <View style={styles.actions}>
        <Button
          label="Turn it off"
          variant="plain"
          onPress={() => setReminderOffIds([...reminderOffIds, habit.id])}
        />
        <Button
          label="Keep it"
          variant="plain"
          onPress={() => setReminderKeptIds([...reminderKeptIds, habit.id])}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  note: {
    paddingTop: Spacing.xxl,
  },
  words: {
    lineHeight: 24,
  },
  // Plain buttons have 16 px inside; this lines their words up with the text above.
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginLeft: -Spacing.lg,
  },
});
