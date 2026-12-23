import { AccessibilityInfo, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { PlainRow } from '@/components/ui/plain-row';
import { SheetContent } from '@/components/ui/sheet-content';
import { useHabits } from '@/context/habits';
import { dayCount } from '@/data/sentence';
import { closeScreen } from '@/utils/close-screen';
import { softTap } from '@/utils/haptics';

/** Habits that were archived, with their days, ready to come back. */
export default function ArchivedHabitsSheet() {
  const { archived, daysFor, setHabitActive } = useHabits();

  return (
    <SheetContent
      title="Archived habits"
      onClose={closeScreen}
      subtitle={
        archived.length ? 'Bring one back whenever you like. Its days are still here.' : undefined
      }>
      {archived.length === 0 ? (
        <ThemedText type="body" themeColor="textSecondary">
          Nothing is archived.
        </ThemedText>
      ) : (
        <View>
          {archived.map((habit) => (
            <PlainRow
              key={habit.id}
              title={habit.title}
              wraps
              detail={dayCount(daysFor(habit.id).count)}
              trailing={
                <Button
                  label="Bring back"
                  variant="soft"
                  accessibilityLabel={`Bring back ${habit.title}`}
                  onPress={() => {
                    softTap();
                    setHabitActive(habit.id, true);
                    AccessibilityInfo.announceForAccessibility(`${habit.title} is back on Home`);
                  }}
                />
              }
            />
          ))}
        </View>
      )}
    </SheetContent>
  );
}
