import { CheckInList } from '@/components/check-in/check-in-list';
import { BearGreeting } from '@/components/home/bear-greeting';
import { ConsistencyCard } from '@/components/home/consistency-card';
import { HabitCalendar } from '@/components/home/habit-calendar';
import { HabitList } from '@/components/home/habit-list';
import { ShortNightCard } from '@/components/home/short-night-card';
import { Screen } from '@/components/ui/screen';
import { Section } from '@/components/ui/section';
import { useHabits } from '@/context/habits';
import { isMorningAfterShortNight } from '@/data/sleep';
import { formatLongDate, getGreeting, toDayKey } from '@/utils/date';

export default function HomeScreen() {
  const { habits, completedOn, autoDoneOn, toggleHabit } = useHabits();
  const now = new Date();
  const today = toDayKey(now);
  const completed = completedOn(today);

  return (
    <Screen title={getGreeting(now)} subtitle={formatLongDate(now)}>
      <BearGreeting done={completed.length} total={habits.length} />

      {isMorningAfterShortNight(now) ? <ShortNightCard /> : null}

      <Section title="Today">
        <HabitList
          habits={habits}
          completed={completed}
          autoDone={autoDoneOn(today)}
          onToggle={(habitId) => toggleHabit(today, habitId)}
        />
      </Section>

      <Section title="Check-ins">
        <CheckInList day={today} />
      </Section>

      <Section title="This week">
        <ConsistencyCard />
      </Section>

      <Section title="Your rhythm">
        <HabitCalendar />
      </Section>
    </Screen>
  );
}
