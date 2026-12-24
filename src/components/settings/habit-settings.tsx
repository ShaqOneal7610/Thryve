import { router } from 'expo-router';

import { SettingsGroup } from '@/components/settings/settings-group';
import { PlainRow, PlainSwitchRow } from '@/components/ui/plain-row';
import { useHabits } from '@/context/habits';
import { formatLongDate, fromDayKey } from '@/utils/date';

/** Habits in Settings: a lighter day, Pause, and the habits that were archived. */
export function HabitSettings() {
  const { activePause, archived, isGoEasy, setGoEasy, today } = useHabits();

  return (
    <SettingsGroup title="Habits">
      <PlainSwitchRow
        title="Go easy today"
        detail="Every tick logs the tiny version. It counts the same"
        value={isGoEasy(today)}
        onValueChange={(on) => setGoEasy(today, on)}
      />
      <PlainRow
        title="Pause"
        detail={
          activePause
            ? `Paused since ${formatLongDate(fromDayKey(activePause.start))}`
            : 'For exams, illness or a trip. No time limit'
        }
        onPress={() => router.push('/hibernation')}
      />
      {archived.length > 0 ? (
        <PlainRow
          title="Archived habits"
          detail={archived.length === 1 ? 'One habit, days kept' : `${archived.length} habits, days kept`}
          onPress={() => router.push('/habits')}
        />
      ) : null}
    </SettingsGroup>
  );
}
