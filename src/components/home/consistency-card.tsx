import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import { useHabits } from '@/context/habits';
import { useTheme } from '@/hooks/use-theme';
import { addDays, startOfDay, startOfWeek, toDayKey } from '@/utils/date';

type DayState = 'done' | 'repaired' | 'rest' | 'open' | 'today' | 'upcoming';

const LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const STATE_LABELS: Record<DayState, string> = {
  done: 'done',
  repaired: 'repaired',
  rest: 'rest day',
  open: 'open, can still count',
  today: 'today, not done yet',
  upcoming: 'upcoming',
};

/**
 * Habit consistency as a weekly target (e.g. 5 of 7 days) with one planned rest day.
 * An open day is never a reset or a warning, and never called "missed": it gets a gentle
 * "Repair it" option. Wording counts what was done, never what wasn't.
 */
export function ConsistencyCard() {
  const theme = useTheme();
  const { completedOn, weeklyTarget, restWeekday, repaired, repairDay } = useHabits();
  const today = startOfDay(new Date());
  const todayKey = toDayKey(today);

  const days = Array.from({ length: 7 }, (_, index) => {
    const date = addDays(startOfWeek(today), index);
    const key = toDayKey(date);
    const active = completedOn(key).length > 0;
    let state: DayState;
    if (active) state = 'done';
    else if (repaired.includes(key)) state = 'repaired';
    else if (date.getDay() === restWeekday) state = 'rest';
    else if (key === todayKey) state = 'today';
    else if (date > today) state = 'upcoming';
    else state = 'open';
    return { date, key, state };
  });

  const count = days.filter((day) => day.state === 'done' || day.state === 'repaired').length;
  const open = days.filter((day) => day.state === 'open').at(-1);
  const justRepaired = days.filter((day) => day.state === 'repaired').at(-1);
  const remaining = Math.max(0, weeklyTarget - count);

  const nice = count > 0 ? `Nice, that's ${count} this week.` : 'A fresh week. Any small step counts.';
  let message: string;
  if (remaining === 0) {
    message = 'Weekly target reached. Lovely and steady.';
  } else if (open) {
    message = `${nice} Want ${WEEKDAY_NAMES[open.date.getDay()]} to count too?`;
  } else if (justRepaired) {
    message = `${WEEKDAY_NAMES[justRepaired.date.getDay()]} counts now. ${nice}`;
  } else {
    message = nice;
  }

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <ThemedText type="headline">Habit consistency</ThemedText>
        <ThemedText type="headline" themeColor="accentText">
          {Math.min(count, weeklyTarget)} of {weeklyTarget} days
        </ThemedText>
      </View>
      <ThemedText type="footnote" themeColor="textSecondary">
        Aim for {weeklyTarget} of 7 days, with {WEEKDAY_NAMES[restWeekday]} to rest.
      </ThemedText>

      <View style={styles.week}>
        {days.map((day, index) => (
          <View
            key={day.key}
            style={styles.day}
            accessible
            accessibilityLabel={`${WEEKDAY_NAMES[day.date.getDay()]}, ${STATE_LABELS[day.state]}`}>
            <DayDot state={day.state} />
            <ThemedText
              type="caption"
              themeColor={day.key === todayKey ? 'text' : 'textTertiary'}>
              {LETTERS[index]}
            </ThemedText>
          </View>
        ))}
      </View>

      <Animated.View key={message} entering={FadeIn.duration(400)} style={styles.footer}>
        <ThemedText type="subhead" themeColor="textSecondary" style={styles.message}>
          {message}
        </ThemedText>
        {open && remaining > 0 ? (
          <View style={[styles.repair, { backgroundColor: theme.accentSoft }]}>
            <Button label="Repair it" variant="plain" onPress={() => repairDay(open.key)} />
          </View>
        ) : null}
      </Animated.View>
    </Card>
  );
}

const DOT = 34;

function DayDot({ state }: { state: DayState }) {
  const theme = useTheme();

  switch (state) {
    case 'done':
      return (
        <View style={[styles.dot, { backgroundColor: theme.accent }]}>
          <Icon name={{ ios: 'checkmark', android: 'check', web: 'check' }} size={16} color="onAccent" weight="bold" />
        </View>
      );
    case 'repaired':
      return (
        <View style={[styles.dot, { backgroundColor: theme.accentSoft }]}>
          <Icon name={{ ios: 'checkmark', android: 'check', web: 'check' }} size={16} color="accentText" />
        </View>
      );
    case 'rest':
      return (
        <View style={[styles.dot, { backgroundColor: theme.surfaceMuted }]}>
          <Icon name={{ ios: 'moon', android: 'bedtime', web: 'bedtime' }} size={15} color="textSecondary" />
        </View>
      );
    case 'open':
      return <View style={[styles.dot, { backgroundColor: theme.surfaceMuted }]} />;
    case 'today':
      return <View style={[styles.dot, styles.ring, { borderColor: theme.accentText }]} />;
    case 'upcoming':
      return <View style={[styles.dot, styles.ring, { borderColor: theme.separator }]} />;
  }
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.xs,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  week: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: Spacing.lg,
  },
  day: {
    alignItems: 'center',
    gap: Spacing.xs + 2,
  },
  dot: {
    width: DOT,
    height: DOT,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    borderWidth: 1.5,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginTop: Spacing.lg,
    minHeight: 44,
  },
  message: {
    flex: 1,
  },
  repair: {
    borderRadius: Radius.full,
  },
});
