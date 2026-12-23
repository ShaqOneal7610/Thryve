import { router } from 'expo-router';

import { SettingsRow } from '@/components/settings/settings-row';
import { useHabits } from '@/context/habits';
import { formatLongDate, fromDayKey } from '@/utils/date';

/** The row into Your rules, where every switch lives. */
export function YourRulesRow() {
  return (
    <SettingsRow
      icon={{ ios: 'slider.horizontal.3', android: 'tune', web: 'tune' }}
      title="Your rules"
      detail="Reminders, haptics, what Home shows, your data"
      onPress={() => router.push('/your-rules')}
    />
  );
}

/** The row into Pause, saying whether anything is paused. */
export function PauseRow() {
  const { activePause } = useHabits();

  return (
    <SettingsRow
      icon={{ ios: 'snowflake', android: 'ac_unit', web: 'ac_unit' }}
      title="Pause everything"
      detail={
        activePause
          ? `Paused since ${formatLongDate(fromDayKey(activePause.start))}`
          : 'For exams, illness or a trip. Free, no time limit'
      }
      accessibilityHint="Pause everything for exams, illness or a trip"
      onPress={() => router.push('/hibernation')}
    />
  );
}
