import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { Icon } from '@/components/ui/icon';
import { Spacing } from '@/constants/theme';
import { useHabits } from '@/context/habits';
import { describeWins } from '@/data/habits';
import { startOfDay, startOfWeek, toDayKey } from '@/utils/date';

/** "a, b and c" */
function joinWords(parts: string[]): string {
  if (parts.length <= 1) return parts.join('');
  return `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`;
}

/**
 * This week's wins, counted per habit ("4 walks, 3 calm minutes"). Only what was done
 * is counted; nothing here mentions days that stayed open.
 */
export function WinsCard() {
  const { winsBetween } = useHabits();
  const today = startOfDay(new Date());
  const wins = winsBetween(toDayKey(startOfWeek(today)), toDayKey(today));
  // Nothing to show yet: no placeholder card, the grid ends the screen.
  if (wins.length === 0) return null;
  const summary = `${joinWords(wins.map(({ habit, count }) => describeWins(habit, count)))}.`;

  return (
    <View style={styles.wins}>
      <View style={styles.header}>
        <Icon name={{ ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' }} size={20} />
        <ThemedText type="headline">Wins this week</ThemedText>
      </View>
      <Animated.View key={summary} entering={FadeIn.duration(400)}>
        <ThemedText type="body" themeColor="textSecondary">
          {summary}
        </ThemedText>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wins: {
    gap: Spacing.sm,
    paddingTop: Spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
});
