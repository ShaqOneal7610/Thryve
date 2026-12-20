import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { ActivityColors, Radius, Spacing } from '@/constants/theme';
import type { ActivityLevel } from '@/types/wellness';

type ActivityGraphProps = {
  levels: ActivityLevel[];
  subtitle: string;
};

/**
 * Contribution-style grid of activity intensity.
 *
 * Note: this keeps the original wrapping layout. A date-based, GitHub-style
 * (weeks × weekdays) grid is planned as a follow-up.
 */
export function ActivityGraph({ levels, subtitle }: ActivityGraphProps) {
  return (
    <Card>
      <ThemedText type="eyebrow" themeColor="textSecondary" style={styles.subtitle}>
        {subtitle}
      </ThemedText>

      <View style={styles.grid}>
        {levels.map((level, index) => (
          <View key={index} style={[styles.cell, { backgroundColor: ActivityColors[level] }]} />
        ))}
      </View>

      <View style={styles.legend}>
        <ThemedText type="micro" themeColor="textSecondary" style={styles.legendText}>
          Less
        </ThemedText>
        {ActivityColors.map((color) => (
          <View key={color} style={[styles.legendCell, { backgroundColor: color }]} />
        ))}
        <ThemedText type="micro" themeColor="textSecondary" style={styles.legendText}>
          More
        </ThemedText>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  subtitle: {
    marginBottom: Spacing.lg,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
  },
  cell: {
    width: '6%',
    aspectRatio: 1,
    borderRadius: Radius.sm,
  },
  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 5,
    marginTop: Spacing.lg,
  },
  legendCell: {
    width: 11,
    height: 11,
    borderRadius: Radius.xs,
  },
  legendText: {
    marginHorizontal: Spacing.xs,
  },
});
