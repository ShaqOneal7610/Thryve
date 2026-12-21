import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { CheckInList } from '@/components/check-in/check-in-list';
import { CardSlot } from '@/components/home/card-slot';
import { HabitCalendar } from '@/components/home/habit-calendar';
import { HabitList } from '@/components/home/habit-list';
import { WeekStrip } from '@/components/home/week-strip';
import { WinsCard } from '@/components/home/wins-card';
import { Screen } from '@/components/ui/screen';
import { Section } from '@/components/ui/section';
import { Spacing } from '@/constants/theme';
import { useHabits, type TickResult } from '@/context/habits';
import { isEarlyDays } from '@/data/gentle';
import { formatLongDate, getGreeting } from '@/utils/date';
import { softSuccess, tickTap, tinyTap } from '@/utils/haptics';

/**
 * Home: one card slot, this week, today's habits, check-ins and the grid.
 * The main interaction is the habit list: tap = done, long-press = tiny.
 */
export default function HomeScreen() {
  const { habits, completedOn, tinyOn, autoDoneOn, toggleHabit, markTiny, isGoEasy, startedOn, ledger } =
    useHabits();
  const now = new Date();
  const today = ledger.today;

  /** Soft Signature: a fuller tick in a habit's first two weeks, then the light tap. */
  const respond = (habitId: string, result: TickResult) => {
    if (!result.logged) return;
    if (result.comeback) softSuccess();
    else if (result.kind === 'tiny') tinyTap();
    else tickTap(isEarlyDays(startedOn[habitId], today));
  };

  return (
    <Screen title={getGreeting(now)} subtitle={formatLongDate(now)}>
      <CardSlot />

      <View style={styles.week}>
        <WeekStrip />
      </View>

      <Section title="Today">
        <HabitList
          habits={habits}
          completed={completedOn(today)}
          tiny={tinyOn(today)}
          autoDone={autoDoneOn(today)}
          goEasy={isGoEasy(today)}
          onToggle={(habitId) => respond(habitId, toggleHabit(today, habitId))}
          onTiny={(habitId) => respond(habitId, markTiny(today, habitId))}
          onAdd={() => router.push('/habits')}
        />
      </Section>

      <Section title="Check-ins">
        <CheckInList day={today} />
      </Section>

      <Section title="Your grid">
        <View style={styles.stack}>
          <HabitCalendar />
          <WinsCard />
        </View>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  week: {
    marginTop: Spacing.xl,
  },
  stack: {
    gap: Spacing.md,
  },
});
