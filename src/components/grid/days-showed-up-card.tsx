import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { Spacing, Typography } from '@/constants/theme';
import { useHabits } from '@/context/habits';
import { usePreferences } from '@/context/preferences';

/**
 * Pass `count` for one habit's own days.
 *
 * "Days you showed up": a count that only ever goes up. Shown on the grid's Month and Year
 * views and on Habit detail, never on Home or a widget. Hidden when switched off in
 * Your rules.
 */
export function DaysShowedUpCard({ count }: { count?: number }) {
  const { stats } = useHabits();
  const { showDaysCount } = usePreferences();
  if (!showDaysCount) return null;
  const days = count ?? stats.daysShowedUp;

  return (
    <Card
      style={styles.card}
      accessible
      accessibilityLabel={`Days you showed up: ${days}. This number never goes down.`}>
      <ThemedText type="subhead" themeColor="textSecondary">
        Days you showed up
      </ThemedText>
      <View style={styles.row}>
        <ThemedText style={styles.number}>{days}</ThemedText>
        <ThemedText type="subhead" themeColor="textSecondary" style={styles.note}>
          This number never goes down.
        </ThemedText>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.lg,
  },
  number: {
    ...Typography.largeTitle,
    fontVariant: ['tabular-nums'],
  },
  note: {
    flex: 1,
  },
});
