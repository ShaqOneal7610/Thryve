import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';

import { DaySquare, SQUARE_LABELS } from '@/components/habits/day-square';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Radius, Spacing } from '@/constants/theme';
import { useHabits } from '@/context/habits';
import { usePreferences } from '@/context/preferences';
import { weekSummary } from '@/data/gentle';
import { useTheme } from '@/hooks/use-theme';
import { formatLongDate, fromDayKey, startOfWeek } from '@/utils/date';

const LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/**
 * This week across all habits: "3 of 5" and seven squares. Rest days fill in with a moon
 * and count as done; Hibernation days show as snow and leave the target. Meeting the
 * target seals the week (5 of 7 exactly like 7 of 7). An open day past the rest days gets
 * a free "Repair it". Wording counts what was done, never what wasn't.
 */
export function WeekStrip() {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const { ledger, weeklyTarget, restDaysPerWeek, repairDay, activePause } = useHabits();
  const { showWeekSeals } = usePreferences();
  const week = weekSummary(
    ledger,
    startOfWeek(fromDayKey(ledger.today)),
    weeklyTarget,
    restDaysPerWeek
  );
  const open = week.days.filter((day) => day.state === 'open').at(-1);
  const justRepaired = week.days.filter((day) => day.state === 'repaired').at(-1);

  let message: string;
  if (activePause) {
    message = 'Hibernating. The week rests with the bear.';
  } else if (week.sealed) {
    message = showWeekSeals ? 'Week sealed. Rest days count as done.' : `${week.count} days this week.`;
  } else if (open) {
    message = `Want ${WEEKDAY_NAMES[open.date.getDay()]} to count too?`;
  } else if (justRepaired) {
    message = `${WEEKDAY_NAMES[justRepaired.date.getDay()]} counts now.`;
  } else if (week.count > 0) {
    message = `${week.count} ${week.count === 1 ? 'day' : 'days'} so far. Rest days count as done.`;
  } else {
    message = 'A fresh week. Any small step counts.';
  }
  const sealed = week.sealed && showWeekSeals;

  return (
    // Sits on the page, not in a card: Today's habits below are the one card that leads.
    // A sealed week draws its seal as an outline around the strip.
    <View style={[styles.strip, { borderColor: sealed ? theme.seal : 'transparent' }]}>
      <View style={styles.header}>
        <ThemedText type="headline">This week</ThemedText>
        {week.target > 0 ? (
          <ThemedText type="headline" themeColor={sealed ? 'sealText' : 'accentText'}>
            {Math.min(week.count, week.target)} of {week.target}
          </ThemedText>
        ) : null}
      </View>

      <View style={styles.week}>
        {week.days.map((day, index) => (
          <View
            key={day.key}
            style={styles.day}
            accessible
            accessibilityLabel={`${formatLongDate(day.date)}, ${SQUARE_LABELS[day.state]}`}>
            <DaySquare state={day.state} size={36} />
            <ThemedText
              type="caption"
              themeColor={day.key === ledger.today ? 'text' : 'textTertiary'}>
              {LETTERS[index]}
            </ThemedText>
          </View>
        ))}
      </View>

      <Animated.View
        key={message}
        entering={reduceMotion ? undefined : FadeIn.duration(400)}
        style={styles.footer}>
        <ThemedText
          type="subhead"
          themeColor={sealed ? 'sealText' : 'textSecondary'}
          style={styles.message}>
          {message}
        </ThemedText>
        {open && !week.sealed && !activePause ? (
          <View style={[styles.repair, { backgroundColor: theme.accentSoft }]}>
            <Button
              label="Repair it"
              variant="plain"
              accessibilityLabel={`Repair ${WEEKDAY_NAMES[open.date.getDay()]}, so it counts`}
              onPress={() => repairDay(open.key)}
            />
          </View>
        ) : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  strip: {
    gap: Spacing.xs,
    // The outline sits in the screen padding, so the text lines up with the titles.
    marginHorizontal: -Spacing.md,
    paddingHorizontal: Spacing.md - 1.5,
    paddingVertical: Spacing.md,
    borderWidth: 1.5,
    borderRadius: Radius.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  week: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: Spacing.md,
  },
  day: {
    alignItems: 'center',
    gap: Spacing.xs + 2,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginTop: Spacing.md,
    minHeight: 44,
  },
  message: {
    flex: 1,
  },
  repair: {
    borderRadius: Radius.full,
  },
});
