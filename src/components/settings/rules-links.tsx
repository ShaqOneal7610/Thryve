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

/** The row into Hibernation, saying whether the bear is awake. */
export function HibernationRow() {
  const { activePause } = useHabits();

  return (
    <SettingsRow
      icon={{ ios: 'snowflake', android: 'ac_unit', web: 'ac_unit' }}
      title="Hibernation"
      detail={
        activePause
          ? `Hibernating since ${formatLongDate(fromDayKey(activePause.start))}`
          : 'The bear is awake'
      }
      accessibilityHint="Pause everything for exams, illness or a trip"
      onPress={() => router.push('/hibernation')}
    />
  );
}
