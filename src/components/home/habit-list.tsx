import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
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
import { useTheme } from '@/hooks/use-theme';
import { softTap } from '@/utils/haptics';
import type { Activity, Habit } from '@/types/habits';

type HabitListProps = {
  habits: Habit[];
  completed: string[];
  /** Habits filled in automatically, with the activity that filled them. */
  autoDone?: Record<string, Activity>;
  onToggle: (id: string) => void;
  /** Shows a quiet "Add a habit" row at the end when set. */
  onAdd?: () => void;
};

/**
 * Today's habits as an inset grouped list. Tapping a row ticks the habit off; habits
 * filled in from activity show where the tick came from instead.
 */
export function HabitList({ habits, completed, autoDone = {}, onToggle, onAdd }: HabitListProps) {
  const theme = useTheme();
  const rows = habits.map((habit) => (
    <HabitRow
      key={habit.id}
      habit={habit}
      done={completed.includes(habit.id)}
      source={autoDone[habit.id]}
      onToggle={() => onToggle(habit.id)}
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
  done: boolean;
  /** Set when the habit was filled in automatically. */
  source?: Activity;
  onToggle: () => void;
};

function HabitRow({ habit, done, source, onToggle }: HabitRowProps) {
  const theme = useTheme();
  const fill = useSharedValue(done ? 1 : 0);
  const scale = useSharedValue(1);

  useEffect(() => {
    fill.set(withTiming(done ? 1 : 0, { duration: 220 }));
  }, [done, fill]);

  const checkStyle = useAnimatedStyle(() => ({
    opacity: fill.get(),
    transform: [{ scale: scale.get() }],
  }));

  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: done }}
      accessibilityLabel={
        source ? `${habit.title}, ${describeActivity(source)}, ${activitySource(source)}` : habit.title
      }
      accessibilityHint={source ? 'Filled in automatically' : undefined}
      disabled={!!source}
      onPress={() => {
        scale.set(
          withSequence(
            withTiming(0.85, { duration: 90 }),
            withSpring(1, { damping: 14, stiffness: 180 })
          )
        );
        if (!done) softTap();
        onToggle();
      }}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: theme.surfaceMuted }]}>
      <Icon name={habit.icon} size={22} color="textSecondary" />
      <View style={styles.text}>
        <ThemedText type="callout" themeColor={done ? 'textSecondary' : 'text'}>
          {habit.title}
        </ThemedText>
        <ThemedText type="footnote" themeColor="textTertiary">
          {source ? describeActivity(source) : habit.detail}
        </ThemedText>
        {source ? (
          <View style={styles.sourceLabel}>
            <Icon
              name={{ ios: 'arrow.triangle.2.circlepath', android: 'sync', web: 'sync' }}
              size={12}
              color="accentText"
            />
            <ThemedText type="caption" themeColor="accentText">
              {activitySource(source)}
            </ThemedText>
          </View>
        ) : null}
      </View>
      <View style={[styles.checkRing, { borderColor: done ? theme.accent : theme.separator }]}>
        <Animated.View style={[styles.checkFill, { backgroundColor: theme.accent }, checkStyle]}>
          <Icon
            name={{ ios: 'checkmark', android: 'check', web: 'check' }}
            size={16}
            color="onAccent"
            weight="bold"
          />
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
    minHeight: 64,
  },
  text: {
    flex: 1,
    gap: Spacing.xxs,
  },
  sourceLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginTop: Spacing.xxs,
  },
  checkRing: {
    width: 28,
    height: 28,
    borderRadius: Radius.full,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkFill: {
    width: 28,
    height: 28,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
