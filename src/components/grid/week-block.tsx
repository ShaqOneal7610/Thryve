import { router } from 'expo-router';
import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
} from 'react-native';

import { SealStitch } from '@/components/grid/seal-stitch';
import { DaySquare, SQUARE_LABELS } from '@/components/habits/day-square';
import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { Spacing } from '@/constants/theme';
import { useHabits } from '@/context/habits';
import { usePreferences } from '@/context/preferences';
import { habitWeekRow, isPausedDay, type WeekSummary } from '@/data/gentle';
import { useTheme } from '@/hooks/use-theme';
import type { PauseReason } from '@/types/habits';
import { formatLongDate, formatWeekRange, fromDayKey, toDayKey } from '@/utils/date';

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const SQUARE_GAP = 6;
const MAX_SQUARE = 34;

const HIBERNATION_NOTES: Record<PauseReason | 'none', string> = {
  exams: 'Exam week. The bear slept in its cave and nothing was lost.',
  sick: 'A week to get better. The bear slept in its cave and nothing was lost.',
  travel: 'Away for the week. The bear slept in its cave and nothing was lost.',
  other: 'The bear slept in its cave and nothing was lost.',
  none: 'The bear slept in its cave and nothing was lost.',
};

type WeekBlockProps = {
  week: WeekSummary;
  /** Draw this week's seal in, once (its first time sealed). */
  stitchIn: boolean;
};

/**
 * One week of every habit, a row each. A week that meets its target is sealed with an amber
 * stitch: 5 of 7 gets exactly the same seal as 7 of 7. A week that isn't sealed gets no
 * message at all.
 */
export function WeekBlock({ week, stitchIn }: WeekBlockProps) {
  const theme = useTheme();
  const { habits, ledger, startedOn } = useHabits();
  const { showWeekSeals, pauseReasons } = usePreferences();
  const [width, setWidth] = useState(0);
  // At large text sizes the habit name sits above its squares instead of beside them, so it
  // gets the full width (two lines, then an ellipsis) and the squares keep their size.
  const stacked = useWindowDimensions().fontScale >= 1.3;

  const sealed = showWeekSeals && week.sealed;
  const mondayKey = toDayKey(week.monday);
  const labelWidth = stacked ? 0 : Math.max(72, Math.round(width * 0.27));
  const square = Math.min(
    MAX_SQUARE,
    Math.floor((width - labelWidth - SQUARE_GAP * 6) / 7)
  );
  // A habit started after this week has nothing to show here, so it gets no row.
  const rows = habits
    .map((habit) => habitWeekRow(ledger, habit, week.monday, startedOn[habit.id]))
    .filter((row) => row.cells.some((cell) => cell.state !== 'upcoming'));
  const pause = week.hibernated
    ? ledger.pauses.find((item) => isPausedDay([item], mondayKey))
    : undefined;
  const reason = pause ? (pauseReasons[pause.id] ?? 'none') : 'none';

  return (
    <View style={styles.wrap}>
      <Card
        style={[
          styles.card,
          // Same border width on every block, so squares line up between sealed and open weeks.
          sealed && { borderColor: theme.seal },
        ]}>
        <View style={styles.header}>
          <ThemedText type="headline">{formatWeekRange(week.monday)}</ThemedText>
          {sealed ? (
            <ThemedText type="subhead" themeColor="sealText">
              Sealed
            </ThemedText>
          ) : week.hibernated ? (
            <ThemedText type="subhead" themeColor="textSecondary">
              Hibernation
            </ThemedText>
          ) : null}
        </View>

        <View onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}>
          {width > 0 && square > 0 ? (
            <View style={styles.rows}>
              <View style={styles.row} importantForAccessibility="no-hide-descendants">
                {stacked ? null : <View style={{ width: labelWidth }} />}
                <View style={[styles.squares, { gap: SQUARE_GAP }]}>
                  {WEEKDAYS.map((letter, index) => (
                    <ThemedText
                      key={index}
                      type="caption"
                      themeColor="textTertiary"
                      style={[styles.letter, { width: square }]}>
                      {letter}
                    </ThemedText>
                  ))}
                </View>
              </View>

              {rows.length === 0 ? (
                <ThemedText type="footnote" themeColor="textTertiary">
                  Pick a habit and its squares will fill in here.
                </ThemedText>
              ) : null}

              {rows.map((row) => (
                <View key={row.habit.id} style={stacked ? styles.stackedRow : styles.row}>
                  <Pressable
                    accessibilityRole="link"
                    // The full name, even when the label is cut short at large text sizes.
                    accessibilityLabel={row.habit.title}
                    accessibilityHint="Opens this habit"
                    onPress={() =>
                      router.push({ pathname: '/habit/[id]', params: { id: row.habit.id } })
                    }
                    style={({ pressed }) => [
                      styles.label,
                      !stacked && { width: labelWidth },
                      pressed && styles.pressed,
                    ]}>
                    <ThemedText
                      type="subhead"
                      themeColor="textSecondary"
                      numberOfLines={2}
                      ellipsizeMode="tail">
                      {row.habit.title}
                    </ThemedText>
                  </Pressable>
                  <View style={[styles.squares, { gap: SQUARE_GAP }, stacked && styles.squaresStacked]}>
                    {row.cells.map((cell) => {
                      const date = fromDayKey(cell.key);
                      const label = `${row.habit.title}, ${formatLongDate(date)}: ${SQUARE_LABELS[cell.state]}`;
                      const tile = <DaySquare state={cell.state} size={square} />;
                      if (cell.state === 'upcoming') {
                        return (
                          <View key={cell.key} accessible accessibilityLabel={label}>
                            {tile}
                          </View>
                        );
                      }
                      return (
                        <Pressable
                          key={cell.key}
                          accessibilityRole="button"
                          accessibilityLabel={label}
                          accessibilityHint="Opens this day"
                          hitSlop={{ top: 6, bottom: 6, left: 3, right: 3 }}
                          onPress={() =>
                            router.push({ pathname: '/day/[date]', params: { date: cell.key } })
                          }
                          style={({ pressed }) => pressed && styles.pressed}>
                          {tile}
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ))}
            </View>
          ) : null}
        </View>

        {sealed ? (
          <View style={styles.seal}>
            <SealStitch animate={stitchIn} />
            <ThemedText type="subhead" themeColor="sealText" style={styles.sealText}>
              Week sealed. Rest days count as done.
            </ThemedText>
          </View>
        ) : null}
      </Card>

      {week.hibernated ? (
        <ThemedText type="footnote" themeColor="textTertiary" style={styles.note}>
          {HIBERNATION_NOTES[reason]}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: Spacing.sm,
  },
  card: {
    gap: Spacing.md,
    borderWidth: 1.5,
  },
  header: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    columnGap: Spacing.md,
  },
  rows: {
    gap: Spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stackedRow: {
    gap: Spacing.xs,
  },
  squaresStacked: {
    flex: 0,
  },
  label: {
    minHeight: 44,
    justifyContent: 'center',
    paddingRight: Spacing.sm,
  },
  squares: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  letter: {
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
  seal: {
    gap: Spacing.sm,
    alignItems: 'center',
  },
  sealText: {
    fontWeight: '600',
    textAlign: 'center',
  },
  note: {
    paddingHorizontal: Spacing.lg,
  },
});
