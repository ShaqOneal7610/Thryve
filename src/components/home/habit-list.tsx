import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { Icon } from '@/components/ui/icon';
import { GroupedList } from '@/components/ui/list-row';
import { Radius, Spacing } from '@/constants/theme';
import { activitySource, describeActivity } from '@/data/activity';
import { tinyFor } from '@/data/habits';
import { useTheme } from '@/hooks/use-theme';
import type { Activity, Habit } from '@/types/habits';

type HabitListProps = {
  habits: Habit[];
  /** Habits logged that day, in full or tiny. */
  completed: string[];
  /** Habits logged as their tiny version that day. */
  tiny?: string[];
  /** Habits filled in automatically, with the activity that filled them. */
  autoDone?: Record<string, Activity>;
  /** Go easy today: every habit shows (and logs) its tiny version. */
  goEasy?: boolean;
  /** Tap: done (or undo). */
  onToggle: (id: string) => void;
  /** Long-press: the tiny version. */
  onTiny?: (id: string) => void;
  /** Shows a quiet "Add a habit" row at the end when set. */
  onAdd?: () => void;
};

/**
 * Today's habits as an inset grouped list. Each row shows the cue small and the action
 * large. Tap = done, long-press = tiny (never a split button). Habits filled in from
 * activity show where the tick came from instead.
 */
export function HabitList({
  habits,
  completed,
  tiny = [],
  autoDone = {},
  goEasy = false,
  onToggle,
  onTiny,
  onAdd,
}: HabitListProps) {
  const theme = useTheme();
  // One quiet hint about long-press, on the first open row only.
  const hintFor = onTiny && !goEasy
    ? habits.find((habit) => !completed.includes(habit.id) && !autoDone[habit.id])?.id
    : undefined;

  const rows = habits.map((habit) => (
    <HabitRow
      key={habit.id}
      habit={habit}
      state={tiny.includes(habit.id) ? 'tiny' : completed.includes(habit.id) ? 'done' : null}
      source={tiny.includes(habit.id) ? undefined : autoDone[habit.id]}
      goEasy={goEasy}
      showHoldHint={habit.id === hintFor}
      onToggle={() => onToggle(habit.id)}
      onTiny={onTiny ? () => onTiny(habit.id) : undefined}
    />
  ));
  if (onAdd) {
    rows.push(
      <Pressable
        key="add"
        accessibilityRole="button"
        onPress={onAdd}
        style={({ pressed }) => [styles.row, pressed && { backgroundColor: theme.surfaceMuted }]}>
        <Icon name={{ ios: 'plus.circle', android: 'add_circle', web: 'add_circle' }} size={22} />
        <ThemedText type="callout" themeColor="accentText" style={styles.text}>
          {habits.length ? 'Add a habit' : 'Choose a habit to start'}
        </ThemedText>
        <Icon
          name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
          size={16}
          color="textTertiary"
        />
      </Pressable>
    );
  }
  return <GroupedList>{rows}</GroupedList>;
}

type HabitRowProps = {
  habit: Habit;
  state: 'done' | 'tiny' | null;
  /** Set when the habit was filled in automatically. */
  source?: Activity;
  goEasy: boolean;
  showHoldHint: boolean;
  onToggle: () => void;
  onTiny?: () => void;
};

function HabitRow({ habit, state, source, goEasy, showHoldHint, onToggle, onTiny }: HabitRowProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const done = state !== null;
  const fill = useSharedValue(done ? 1 : 0);
  const scale = useSharedValue(1);
  // "Tiny counts" shows for a moment after a long-press, then stays as a quiet label.
  const [justTiny, setJustTiny] = useState(false);

  useEffect(() => {
    fill.set(withTiming(done ? 1 : 0, { duration: 220 }));
  }, [done, fill]);

  useEffect(() => {
    if (!justTiny) return;
    const timer = setTimeout(() => setJustTiny(false), 1800);
    return () => clearTimeout(timer);
  }, [justTiny]);

  const checkStyle = useAnimatedStyle(() => ({
    opacity: fill.get(),
    transform: [{ scale: scale.get() }],
  }));

  const press = () => {
    if (!reduceMotion) {
      scale.set(
        withSequence(withTiming(0.85, { duration: 90 }), withSpring(1, { damping: 14, stiffness: 180 }))
      );
    }
  };

  const tiny = tinyFor(habit);
  const showTiny = state === 'tiny' || (goEasy && !done);
  const action = showTiny ? tiny : habit.title;
  const cue = habit.cue ?? habit.detail;
  const canTiny = !!onTiny && !source && state !== 'tiny';

  let note: string | null = null;
  if (source) note = describeActivity(source);
  else if (state === 'tiny') note = 'Tiny counts';
  else if (goEasy && !done) note = 'Going easy: tiny fills the square fully';
  else if (showHoldHint) note = `Hold for tiny: ${tiny}`;

  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: done }}
      accessibilityLabel={
        source
          ? `${habit.title}, ${describeActivity(source)}, ${activitySource(source)}`
          : `${cue}. ${action}${state === 'tiny' ? ', tiny version' : ''}`
      }
      accessibilityHint={
        source ? 'Filled in automatically' : canTiny ? `Long press to log the tiny version: ${tiny}` : undefined
      }
      accessibilityActions={canTiny ? [{ name: 'longpress', label: `Log the tiny version: ${tiny}` }] : undefined}
      onAccessibilityAction={(event) => {
        if (event.nativeEvent.actionName === 'longpress' && canTiny) {
          press();
          setJustTiny(true);
          onTiny?.();
        }
      }}
      disabled={!!source}
      delayLongPress={450}
      onLongPress={
        canTiny
          ? () => {
              press();
              setJustTiny(true);
              onTiny?.();
            }
          : undefined
      }
      onPress={() => {
        press();
        onToggle();
      }}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: theme.surfaceMuted }]}>
      <Icon name={habit.icon} size={22} color="textSecondary" />
      <View style={styles.text}>
        <ThemedText type="footnote" themeColor="textSecondary" numberOfLines={1}>
          {cue}
        </ThemedText>
        <ThemedText type="headline" themeColor={done ? 'textSecondary' : 'text'}>
          {action}
        </ThemedText>
        {note ? (
          <Animated.View
            key={note}
            entering={reduceMotion ? undefined : FadeIn.duration(260)}
            exiting={reduceMotion ? undefined : FadeOut.duration(200)}
            style={styles.noteRow}>
            {source ? (
              <Icon
                name={{ ios: 'arrow.triangle.2.circlepath', android: 'sync', web: 'sync' }}
                size={12}
                color="accentText"
              />
            ) : null}
            <ThemedText
              type="caption"
              themeColor={source || state === 'tiny' || justTiny ? 'accentText' : 'textTertiary'}>
              {source ? `${note} · ${activitySource(source)}` : note}
            </ThemedText>
          </Animated.View>
        ) : null}
      </View>
      <View style={[styles.checkRing, { borderColor: done ? theme.doneFill : theme.controlBorder }]}>
        <Animated.View style={[styles.checkFill, { backgroundColor: theme.doneFill }, checkStyle]}>
          <Icon
            name={{ ios: 'checkmark', android: 'check', web: 'check' }}
            size={16}
            color="onAccent"
            weight="bold"
          />
          {state === 'tiny' ? (
            <View
              style={[styles.tinyDot, { backgroundColor: theme.tinyDot, borderColor: theme.surface }]}
            />
          ) : null}
        </Animated.View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    minHeight: 72,
  },
  text: {
    flex: 1,
    gap: Spacing.xxs,
  },
  noteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginTop: Spacing.xxs,
  },
  checkRing: {
    width: 30,
    height: 30,
    borderRadius: Radius.full,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkFill: {
    width: 30,
    height: 30,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tinyDot: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 9,
    height: 9,
    borderRadius: 5,
    borderWidth: 1.5,
  },
});
