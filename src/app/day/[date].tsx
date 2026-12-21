import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { CheckInList } from '@/components/check-in/check-in-list';
import { HabitList } from '@/components/home/habit-list';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Layout, Spacing } from '@/constants/theme';
import { useHabits } from '@/context/habits';
import { useTheme } from '@/hooks/use-theme';
import { formatLongDate, fromDayKey, startOfDay, toDayKey } from '@/utils/date';
import { softTap, tinyTap } from '@/utils/haptics';

/** Sheet for viewing or editing one day's habits. Opened by tapping a day in the grid. */
export default function DaySheet() {
  const theme = useTheme();
  const { date } = useLocalSearchParams<{ date: string }>();
  const { habits, completedOn, tinyOn, autoDoneOn, toggleHabit, markTiny, isGoEasy } = useHabits();

  const day = fromDayKey(date);
  const isToday = date === toDayKey(new Date());
  const isFuture = day > startOfDay(new Date());
  const done = completedOn(date);

  const summary = isFuture
    ? "This day hasn't happened yet."
    : done.length === 0
      ? isToday
        ? 'Nothing ticked off yet.'
        : 'Tick anything you did. Hold for the tiny version.'
      : `${done.length} ${done.length === 1 ? 'habit' : 'habits'} logged.`;

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.content}
      nestedScrollEnabled>
      <View style={styles.header}>
        <ThemedText type="title" accessibilityRole="header">
          {isToday ? 'Today' : formatLongDate(day)}
        </ThemedText>
        <ThemedText type="subhead" themeColor="textSecondary">
          {summary}
        </ThemedText>
      </View>

      {isFuture ? null : (
        <>
          <HabitList
            habits={habits}
            completed={done}
            tiny={tinyOn(date)}
            autoDone={autoDoneOn(date)}
            goEasy={isGoEasy(date)}
            onToggle={(habitId) => {
              if (toggleHabit(date, habitId).logged) softTap();
            }}
            onTiny={(habitId) => {
              if (markTiny(date, habitId).logged) tinyTap();
            }}
          />
          <View style={styles.group}>
            <ThemedText type="headline">Check-ins</ThemedText>
            <CheckInList day={date} addLabel="Add a check-in" />
          </View>
        </>
      )}

      <View style={styles.done}>
        <Button label="Done" variant="plain" onPress={() => router.back()} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: Layout.screenPadding,
    paddingTop: Spacing.xxl,
    paddingBottom: Spacing.xxxl,
    gap: Spacing.xl,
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
