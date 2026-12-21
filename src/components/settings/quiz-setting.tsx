import { router } from 'expo-router';

import { SettingsRow, SwitchRow } from '@/components/settings/settings-row';
import { GroupedList } from '@/components/ui/list-row';
import { useHabits } from '@/context/habits';
import { usePreferences } from '@/context/preferences';
import { emptyAnswers } from '@/data/quiz';

/**
 * Habits in Settings: retake "Let's get to know you" (it updates the setup and never touches
 * history), and the faith study switch for anyone who said "Maybe later" or "Yes".
 */
export function QuizSetting() {
  const { quizAnswers, setQuizAnswers } = usePreferences();
  const { setHabitActive } = useHabits();
  const faith = quizAnswers?.faith;

  const rows = [
    <SettingsRow
      key="quiz"
      icon={{ ios: 'list.bullet.clipboard', android: 'checklist', web: 'checklist' }}
      title="Retake the quiz"
      detail="Seven quick questions. Your history stays."
      onPress={() => router.push('/quiz')}
    />,
  ];

  if (faith === 'yes' || faith === 'later') {
    rows.push(
      <SwitchRow
        key="faith"
        icon={{ ios: 'book', android: 'auto_stories', web: 'auto_stories' }}
        title="Faith study"
        detail="Adds a short daily faith reading habit to Today"
        value={faith === 'yes'}
        onValueChange={(on) => {
          setQuizAnswers({ ...emptyAnswers, ...quizAnswers, faith: on ? 'yes' : 'later' });
          // On adds it to Today; off takes it out. Its history stays either way.
          setHabitActive('faith', on);
        }}
      />
    );
  }

  return <GroupedList>{rows}</GroupedList>;
}
