import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { MoodFace } from '@/components/check-in/mood-face';
import { ThemedText } from '@/components/themed-text';
import { Icon } from '@/components/ui/icon';
import { GroupedList } from '@/components/ui/list-row';
import { Spacing } from '@/constants/theme';
import { useHabits } from '@/context/habits';
import { hasKnownTime, moodLabel } from '@/data/check-ins';
import { useTheme } from '@/hooks/use-theme';
import { formatClockTime, toDayKey, type DayKey } from '@/utils/date';

type CheckInListProps = {
  day: DayKey;
  /** Label for the row that opens a new check-in. */
  addLabel?: string;
};

/**
 * A day's check-ins as a grouped list, ending with a quiet row to add another.
 * There's no limit: people can check in as often as they like.
 */
export function CheckInList({ day, addLabel = 'Check in' }: CheckInListProps) {
  const theme = useTheme();
  const { checkInsOn } = useHabits();
  const entries = checkInsOn(day);
  const isToday = day === toDayKey(new Date());

  const rows = entries.map((entry) => (
    <View
      key={entry.id}
      style={styles.row}
      accessible
      accessibilityLabel={`${moodLabel(entry.mood)}${
        hasKnownTime(entry) ? ` at ${formatClockTime(entry.minutes)}` : ''
      }${
        entry.words.length ? `: ${entry.words.join(', ')}` : ''
      }`}>
      <MoodFace mood={entry.mood} size={26} color={theme.textSecondary} />
      <View style={styles.text}>
        <ThemedText type="callout">{moodLabel(entry.mood)}</ThemedText>
        {entry.words.length ? (
          <ThemedText type="footnote" themeColor="textTertiary">
            {entry.words.join(', ')}
          </ThemedText>
        ) : null}
      </View>
      {hasKnownTime(entry) ? (
        <ThemedText type="footnote" themeColor="textTertiary">
          {formatClockTime(entry.minutes)}
        </ThemedText>
      ) : null}
    </View>
  ));

  const addRow = (
    <Pressable
      key="add"
      accessibilityRole="button"
      accessibilityHint="Opens a check-in"
      onPress={() =>
        router.push(isToday ? '/check-in' : { pathname: '/check-in', params: { date: day } })
      }
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: theme.surfaceMuted }]}>
      <View style={styles.addIcon}>
        <Icon name={{ ios: 'plus.circle', android: 'add_circle', web: 'add_circle' }} size={24} />
      </View>
      <View style={styles.text}>
        <ThemedText type="callout" themeColor="accentText">
          {entries.length ? `${addLabel} again` : addLabel}
        </ThemedText>
        {entries.length === 0 ? (
          <ThemedText type="footnote" themeColor="textTertiary">
            How are you feeling right now?
          </ThemedText>
        ) : null}
      </View>
      <Icon name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} size={16} color="textTertiary" />
    </Pressable>
  );

  return <GroupedList>{[...rows, addRow]}</GroupedList>;
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    minHeight: 56,
  },
  text: {
    flex: 1,
    gap: Spacing.xxs,
  },
  addIcon: {
    width: 26,
    alignItems: 'center',
  },
});
