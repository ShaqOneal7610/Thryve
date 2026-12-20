import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { Colors, Radius, Spacing } from '@/constants/theme';
import type { WellnessScore } from '@/types/wellness';

type ScoreCardProps = {
  score: WellnessScore;
};

export function ScoreCard({ score }: ScoreCardProps) {
  const ratio = score.max > 0 ? Math.min(Math.max(score.value / score.max, 0), 1) : 0;

  return (
    <Card style={styles.card}>
      <ThemedText type="eyebrow" themeColor="textLabel">
        {score.label}
      </ThemedText>
      <ThemedText type="metric" themeColor="accent" style={styles.score}>
        {score.value}
        <ThemedText type="metricUnit" themeColor="textMuted">
          {` / ${score.max}`}
        </ThemedText>
      </ThemedText>
      <ThemedText type="caption" themeColor="textSecondary" style={styles.description}>
        {score.description}
      </ThemedText>
      <View
        style={styles.track}
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: score.max, now: score.value }}>
        <View style={[styles.fill, { width: `${ratio * 100}%` }]} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: Spacing.xl,
  },
  score: {
    marginTop: Spacing.md,
  },
  description: {
    marginTop: Spacing.xxs,
  },
  track: {
    height: 6,
    marginTop: Spacing.lg,
    borderRadius: Radius.full,
    backgroundColor: Colors.track,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: Radius.full,
    backgroundColor: Colors.accent,
  },
});
