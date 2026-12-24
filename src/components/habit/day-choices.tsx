import { Pressable, StyleSheet, View } from 'react-native';

import { SmallFace } from '@/components/face/face';
import { ThemedText } from '@/components/themed-text';
import { Layout, Spacing } from '@/constants/theme';
import { useHabits } from '@/context/habits';
import { activitySource, describeActivity } from '@/data/activity';
import { habitWeekRow } from '@/data/gentle';
import { tinyFor } from '@/data/habits';
import { useTheme } from '@/hooks/use-theme';
import type { Habit } from '@/types/habits';
import { fromDayKey, startOfWeek, type DayKey } from '@/utils/date';
import { softTap, tinyTap } from '@/utils/haptics';

type Choice = 'done' | 'tiny' | 'none';

/** One habit on one day: done, the tiny version, or not logged. Saves as soon as it's tapped. */
export function DayChoices({ day, habit }: { day: DayKey; habit: Habit }) {
  const { ledger, startedOn, autoDoneOn, completedOn, tinyOn, toggleHabit, markTiny, markDone } =
    useHabits();
  const activity = autoDoneOn(day)[habit.id];
  const current: Choice = tinyOn(day).includes(habit.id)
    ? 'tiny'
    : completedOn(day).includes(habit.id)
      ? 'done'
      : 'none';

  const choose = (next: Choice) => {
    if (next === current) return;
    if (next === 'tiny') {
      if (markTiny(day, habit.id).logged) tinyTap();
      return;
    }
    if (next === 'none') {
      toggleHabit(day, habit.id);
      return;
    }
    softTap();
    // Not `toggleHabit`: on a Go easy day that would log the tiny version.
    markDone(day, habit.id);
  };

  const state = habitWeekRow(ledger, habit, startOfWeek(fromDayKey(day)), startedOn[habit.id]).cells.find(
    (cell) => cell.key === day
  )?.state;
  const quiet =
    state === 'rest' ? 'Counts as a rest day' : state === 'paused' ? 'Paused that day' : undefined;

  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={habit.title}>
      <ChoiceRow
        label="Done"
        detail={activity ? `${describeActivity(activity)}. ${activitySource(activity)}` : undefined}
        choice="done"
        selected={current === 'done'}
        onPress={choose}
      />
      <ChoiceRow
        label="Tiny version"
        detail={tinyFor(habit)}
        choice="tiny"
        selected={current === 'tiny'}
        // The phone already filled this day in as done, which can't be undone here.
        disabled={!!activity && current !== 'tiny'}
        onPress={choose}
      />
      <ChoiceRow
        label="Not logged"
        detail={quiet}
        choice="none"
        selected={current === 'none'}
        disabled={!!activity}
        onPress={choose}
      />
    </View>
  );
}

type ChoiceRowProps = {
  label: string;
  detail?: string;
  choice: Choice;
  selected: boolean;
  disabled?: boolean;
  onPress: (choice: Choice) => void;
};

function ChoiceRow({ label, detail, choice, selected, disabled, onPress }: ChoiceRowProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={detail ? `${label}. ${detail}` : label}
      aria-checked={selected}
      disabled={disabled}
      onPress={() => onPress(choice)}
      style={({ pressed }) => [styles.row, (pressed || disabled) && styles.dim]}>
      <View style={styles.text}>
        <ThemedText type="row">{label}</ThemedText>
        {detail ? (
          <ThemedText type="subhead" themeColor="textSecondary">
            {detail}
          </ThemedText>
        ) : null}
      </View>
      {selected && choice !== 'none' ? (
        <SmallFace size={MARK} tiny={choice === 'tiny'} />
      ) : (
        <View style={[styles.empty, { borderColor: selected ? theme.text : theme.controlBorder }]}>
          {selected ? <View style={[styles.dot, { backgroundColor: theme.text }]} /> : null}
        </View>
      )}
    </Pressable>
  );
}

const MARK = 32;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.lg,
    minHeight: Layout.rowHeight,
    paddingVertical: Spacing.sm,
  },
  text: {
    flex: 1,
    gap: 3,
  },
  dim: {
    opacity: 0.45,
  },
  empty: {
    width: MARK,
    height: MARK,
    borderRadius: MARK / 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
});
