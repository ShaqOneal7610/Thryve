import { useState } from 'react';

import { BearGreeting } from '@/components/home/bear-greeting';
import { HabitGrid } from '@/components/home/habit-grid';
import { HabitList } from '@/components/home/habit-list';
import { Screen } from '@/components/ui/screen';
import { Section } from '@/components/ui/section';
import { initiallyCompleted, todaysHabits } from '@/data/habits';
import { formatLongDate, getGreeting } from '@/utils/date';

export default function HomeScreen() {
  const [completed, setCompleted] = useState<string[]>(initiallyCompleted);
  const now = new Date();

  const toggle = (id: string) =>
    setCompleted((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    );

  return (
    <Screen title={getGreeting(now)} subtitle={formatLongDate(now)}>
      <BearGreeting done={completed.length} total={todaysHabits.length} />

      <Section title="Today">
        <HabitList habits={todaysHabits} completed={completed} onToggle={toggle} />
      </Section>

      <Section title="Your rhythm">
        <HabitGrid />
      </Section>
    </Screen>
  );
}
