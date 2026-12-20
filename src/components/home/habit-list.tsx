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
import { useTheme } from '@/hooks/use-theme';
import type { Habit } from '@/types/habits';

type HabitListProps = {
  habits: Habit[];
  completed: string[];
  onToggle: (id: string) => void;
};

/** Today's habits as an inset grouped list. Tapping a row ticks the habit off. */
export function HabitList({ habits, completed, onToggle }: HabitListProps) {
  return (
    <GroupedList>
      {habits.map((habit) => (
        <HabitRow
          key={habit.id}
          habit={habit}
          done={completed.includes(habit.id)}
          onToggle={() => onToggle(habit.id)}
        />
      ))}
    </GroupedList>
  );
}

function HabitRow({ habit, done, onToggle }: { habit: Habit; done: boolean; onToggle: () => void }) {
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
      accessibilityLabel={habit.title}
      onPress={() => {
        scale.set(
          withSequence(
            withTiming(0.85, { duration: 90 }),
            withSpring(1, { damping: 14, stiffness: 180 })
          )
        );
        onToggle();
      }}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: theme.surfaceMuted }]}>
      <Icon name={habit.icon} size={22} color="textSecondary" />
      <View style={styles.text}>
        <ThemedText type="callout" themeColor={done ? 'textSecondary' : 'text'}>
          {habit.title}
        </ThemedText>
        <ThemedText type="footnote" themeColor="textTertiary">
          {habit.detail}
        </ThemedText>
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
