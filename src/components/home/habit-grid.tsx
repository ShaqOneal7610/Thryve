import { useMemo, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { Spacing } from '@/constants/theme';
import { buildHabitHistory } from '@/data/habits';
import { useTheme } from '@/hooks/use-theme';

const CELL = 12;
const GAP = 3;
const STEP = CELL + GAP;
const MAX_WEEKS = 26;

/**
 * GitHub-style contribution grid: one column per week (Sunday at the top), most recent
 * week on the right. The number of weeks adapts to the available width.
 */
export function HabitGrid() {
  const theme = useTheme();
  const [width, setWidth] = useState(0);

  const weeks = Math.min(MAX_WEEKS, Math.max(1, Math.floor((width + GAP) / STEP)));
  const columns = useMemo(() => (width > 0 ? buildHabitHistory(weeks) : []), [weeks, width]);

  const activeDays = columns.flat().filter((day) => day && day.level > 0).length;
  const monthLabels = columns.map((column, index) => {
    const first = column[0];
    if (!first) return null;
    const previous = columns[index - 1]?.[0];
    const isNewMonth = !previous || previous.date.getMonth() !== first.date.getMonth();
    // Skip a label in the very first column if the month is nearly over, to avoid overlap.
    if (!isNewMonth || (index === 0 && first.date.getDate() > 21)) return null;
    return first.date.toLocaleDateString('en-US', { month: 'short' });
  });

  return (
    <Card>
      <View onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}>
        {width > 0 ? (
          <View style={[styles.centered, { width: weeks * STEP - GAP }]}>
            <View style={styles.months}>
              {monthLabels.map((label, index) =>
                label ? (
                  <ThemedText
                    key={index}
                    type="caption"
                    themeColor="textTertiary"
                    style={[styles.month, { left: index * STEP }]}>
                    {label}
                  </ThemedText>
                ) : null
              )}
            </View>
            <View
              style={styles.grid}
              accessible
              accessibilityLabel={`Habit history: ${activeDays} active days in the last ${weeks} weeks`}>
              {columns.map((column, columnIndex) => (
                <View key={columnIndex} style={styles.column}>
                  {column.map((day, dayIndex) => (
                    <View
                      key={dayIndex}
                      style={[
                        styles.cell,
                        { backgroundColor: day ? theme.habitLevels[day.level] : 'transparent' },
                      ]}
                    />
                  ))}
                </View>
              ))}
            </View>
          </View>
        ) : null}
      </View>

      <View style={styles.footer}>
        <ThemedText type="footnote" themeColor="textSecondary">
          {activeDays} active days
        </ThemedText>
        <View style={styles.legend}>
          <ThemedText type="caption" themeColor="textTertiary">
            Less
          </ThemedText>
          {theme.habitLevels.map((color) => (
            <View key={color} style={[styles.legendCell, { backgroundColor: color }]} />
          ))}
          <ThemedText type="caption" themeColor="textTertiary">
            More
          </ThemedText>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  centered: {
    alignSelf: 'center',
  },
  months: {
    height: 18,
  },
  month: {
    position: 'absolute',
    top: 0,
  },
  grid: {
    flexDirection: 'row',
    gap: GAP,
  },
  column: {
    gap: GAP,
  },
  cell: {
    width: CELL,
    height: CELL,
    borderRadius: 3,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.md,
  },
  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  legendCell: {
    width: 10,
    height: 10,
    borderRadius: 2,
  },
});
