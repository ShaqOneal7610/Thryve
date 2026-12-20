import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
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
  const summary = wins.length
    ? `${joinWords(wins.map(({ habit, count }) => describeWins(habit, count)))}.`
    : 'Your wins this week will gather here.';

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <Icon name={{ ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' }} size={20} />
        <ThemedText type="headline">Wins this week</ThemedText>
      </View>
      <Animated.View key={summary} entering={FadeIn.duration(400)}>
        <ThemedText type="body" themeColor="textSecondary">
          {summary}
        </ThemedText>
      </Animated.View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
});
