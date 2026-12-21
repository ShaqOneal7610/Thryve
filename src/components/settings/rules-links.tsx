import { router } from 'expo-router';

import { SettingsRow } from '@/components/settings/settings-row';
import { GroupedList } from '@/components/ui/list-row';
import { useHabits } from '@/context/habits';
import { formatLongDate, fromDayKey } from '@/utils/date';

/** One row into Your rules, where every switch lives. */
export function YourRulesLink() {
  return (
    <GroupedList>
      {[
        <SettingsRow
          key="rules"
          icon={{ ios: 'slider.horizontal.3', android: 'tune', web: 'tune' }}
          title="Your rules"
          detail="Reminders, haptics, what Home shows, your data"
          onPress={() => router.push('/your-rules')}
        />,
      ]}
    </GroupedList>
  );
}

/** One row into Hibernation, saying whether the bear is awake. */
export function HibernationLink() {
  const { activePause } = useHabits();

  return (
    <GroupedList>
      {[
        <SettingsRow
          key="hibernation"
          icon={{ ios: 'snowflake', android: 'ac_unit', web: 'ac_unit' }}
          title="Hibernation"
          detail={
            activePause
              ? `Hibernating since ${formatLongDate(fromDayKey(activePause.start))}`
              : 'The bear is awake'
          }
          accessibilityHint="Pause everything for exams, illness or a trip"
          onPress={() => router.push('/hibernation')}
        />,
      ]}
    </GroupedList>
  );
}
