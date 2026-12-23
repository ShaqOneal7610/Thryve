import { router } from 'expo-router';
import { useRef, type ComponentRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Tick } from '@/components/ui/tick';
import { Layout, Spacing } from '@/constants/theme';
import type { Habit } from '@/types/habits';

type HabitRowProps = {
  habit: Habit;
  state: 'open' | 'done' | 'tiny';
  auto: boolean;
  /** Paused: the name steps back, and everything still works. */
  quiet: boolean;
  onToggle: () => void;
  onTiny: () => void;
};

/** One habit: tap the words for its page, tap the circle for done, hold it for tiny. */
export function HabitRow({ habit, state, auto, quiet, onToggle, onTiny }: HabitRowProps) {
  const row = useRef<ComponentRef<typeof View>>(null);

  // The habit page opens out of this row, so it needs to know where the row is.
  const open = () => {
    const go = (y: number) =>
      router.push({ pathname: '/habit/[id]', params: { id: habit.id, y: String(Math.round(y)) } });
    if (row.current) row.current.measureInWindow((_x, y) => go(y || 0));
    else go(0);
  };

  return (
    <View ref={row} collapsable={false} style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={habit.cue ? `Open ${habit.title}. ${habit.cue}` : `Open ${habit.title}`}
        onPress={open}
        style={({ pressed }) => [styles.words, pressed && styles.pressed]}>
        <ThemedText type="row" themeColor={quiet ? 'textSecondary' : 'text'}>
          {habit.title}
        </ThemedText>
        {habit.cue ? (
          <ThemedText type="subhead" themeColor="textSecondary" style={styles.cue}>
            {habit.cue}
          </ThemedText>
        ) : null}
      </Pressable>
      <Tick title={habit.title} state={state} auto={auto} onPress={onToggle} onTiny={onTiny} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.lg,
    minHeight: Layout.rowHeight,
  },
  words: {
    flex: 1,
    alignSelf: 'stretch',
    justifyContent: 'center',
    paddingVertical: Spacing.sm,
  },
  cue: {
    marginTop: Spacing.xxs,
  },
  pressed: {
    opacity: 0.6,
  },
});
