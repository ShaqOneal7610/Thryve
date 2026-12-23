import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View, type LayoutChangeEvent } from 'react-native';

import { DaysShowedUpCard } from '@/components/grid/days-showed-up-card';
import { DaySquare, SQUARE_LABELS } from '@/components/habits/day-square';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Layout, Spacing } from '@/constants/theme';
import { useHabits } from '@/context/habits';
import { usePreferences } from '@/context/preferences';
import { cueDoingTheWork, habitWeekRow } from '@/data/gentle';
import { tinyFor } from '@/data/habits';
import { useTheme } from '@/hooks/use-theme';
import { formatLongDate, fromDayKey, startOfDay, startOfWeek } from '@/utils/date';

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const SQUARE_GAP = 8;
const MAX_SQUARE = 38;

/**
 * One habit up close: its cue and action, the tiny version, this week's squares and the
 * "Days you showed up" count. After three steady weeks it offers, once, to switch the
 * reminder off, because the cue may be doing the work now.
 */
export default function HabitDetailSheet() {
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { library, ledger, startedOn, daysFor } = useHabits();
  const {
    reminderOn,
    reminderOffIds,
    setReminderOffIds,
    reminderKeptIds,
    setReminderKeptIds,
  } = usePreferences();
  const [width, setWidth] = useState(0);
  const habit = library.find((item) => item.id === id);

  if (!habit) {
    return (
      <ScrollView
        style={{ backgroundColor: theme.background }}
        contentContainerStyle={styles.content}>
        <ThemedText type="title" accessibilityRole="header">
          This habit isn&apos;t here anymore.
        </ThemedText>
        <View style={styles.done}>
          <Button label="Done" variant="plain" onPress={() => router.back()} />
        </View>
      </ScrollView>
    );
  }

  const row = habitWeekRow(ledger, habit, startOfWeek(startOfDay(new Date())), startedOn[habit.id]);
  const square = Math.min(MAX_SQUARE, Math.floor((width - SQUARE_GAP * 6) / 7));
  const reminderOff = reminderOffIds.includes(habit.id);
  const offerFade =
    reminderOn &&
    !reminderOff &&
    !reminderKeptIds.includes(habit.id) &&
    cueDoingTheWork(ledger, habit);

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.content}
      nestedScrollEnabled>
      <View style={styles.header}>
        {habit.cue ? (
          <ThemedText type="footnote" themeColor="textSecondary">
            {habit.cue}
          </ThemedText>
        ) : null}
        <ThemedText type="title" accessibilityRole="header">
          {habit.title}
        </ThemedText>
      </View>

      <Card style={styles.card}>
        <ThemedText type="footnote" themeColor="textSecondary">
          On rough days, this counts too
        </ThemedText>
        <ThemedText type="headline">{tinyFor(habit)}</ThemedText>
      </Card>

      <Card style={styles.card}>
        <View style={styles.weekHeader}>
          <ThemedText type="headline">This week</ThemedText>
          <ThemedText type="subhead" themeColor="accentText">
            {row.target > 0 ? `${row.count} ${row.count === 1 ? 'day' : 'days'} this week` : 'Paused'}
          </ThemedText>
        </View>
        <View onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}>
          {width > 0 && square > 0 ? (
            <View style={[styles.squares, { gap: SQUARE_GAP }]}>
              {row.cells.map((cell, index) => (
                <View
                  key={cell.key}
                  style={[styles.day, { width: square }]}
                  accessible
                  accessibilityLabel={`${formatLongDate(fromDayKey(cell.key))}: ${SQUARE_LABELS[cell.state]}`}>
                  <ThemedText type="caption" themeColor="textTertiary">
                    {WEEKDAYS[index]}
                  </ThemedText>
                  <DaySquare state={cell.state} size={square} />
                </View>
              ))}
            </View>
          ) : null}
        </View>
      </Card>

      <DaysShowedUpCard count={daysFor(habit.id).count} />

      {offerFade ? (
        <Card style={styles.card}>
          <ThemedText type="headline">Want to turn the reminder off?</ThemedText>
          <ThemedText type="subhead" themeColor="textSecondary">
            Your cue might be doing the work now.
          </ThemedText>
          <View style={styles.actions}>
            <Button
              label="Turn it off"
              onPress={() => setReminderOffIds([...reminderOffIds, habit.id])}
            />
            <Button
              label="Keep it"
              variant="plain"
              onPress={() => setReminderKeptIds([...reminderKeptIds, habit.id])}
            />
          </View>
        </Card>
      ) : null}

      {reminderOff ? (
        <View style={styles.quiet}>
          <ThemedText type="footnote" themeColor="textTertiary" style={styles.center}>
            Reminder off for this habit. Your cue is doing the work.
          </ThemedText>
          <Button
            label="Turn it back on"
            variant="plain"
            onPress={() => setReminderOffIds(reminderOffIds.filter((item) => item !== habit.id))}
          />
        </View>
      ) : null}

      <View style={styles.done}>
        <Button label="Done" variant="plain" onPress={() => router.back()} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: Layout.screenPadding,
    paddingTop: Spacing.xxl,
    paddingBottom: Spacing.xxxl,
    gap: Spacing.xl,
  },
  header: {
    gap: Spacing.xs,
  },
  card: {
    gap: Spacing.sm,
  },
  weekHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: Spacing.xs,
  },
  squares: {
    flexDirection: 'row',
  },
  day: {
    alignItems: 'center',
    gap: Spacing.xs,
  },
  actions: {
    gap: Spacing.xs,
    marginTop: Spacing.sm,
  },
  quiet: {
    alignItems: 'center',
    gap: Spacing.xs,
  },
  center: {
    textAlign: 'center',
  },
  done: {
    alignItems: 'center',
  },
});
