import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { GroupedList } from '@/components/ui/list-row';
import { Layout, Radius, Spacing } from '@/constants/theme';
import { useHabits } from '@/context/habits';
import { usePreferences } from '@/context/preferences';
import { useTheme } from '@/hooks/use-theme';
import { softTap } from '@/utils/haptics';

/**
 * The habit library: pick the good habits to build, or make your own as an if-then
 * sentence (Add habit). Turning one off keeps its history; it just leaves Today.
 */
export default function HabitsSheet() {
  const theme = useTheme();
  const { library, isActive, setHabitActive } = useHabits();
  const { quizAnswers } = usePreferences();
  // Faith study only shows for people who asked for it in the quiz (or already have it on).
  // Installs from before the quiz keep seeing it as before.
  const shown = library.filter(
    (habit) =>
      habit.id !== 'faith' || !quizAnswers || quizAnswers.faith === 'yes' || isActive(habit.id)
  );

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      nestedScrollEnabled>
      <View style={styles.header}>
        <ThemedText type="title" accessibilityRole="header">
          Your habits
        </ThemedText>
        <ThemedText type="subhead" themeColor="textSecondary">
          Pick the good habits you’d like to build. You can change them any time.
        </ThemedText>
      </View>

      <GroupedList>
        {shown.map((habit) => {
          const on = isActive(habit.id);
          return (
            <Pressable
              key={habit.id}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              accessibilityLabel={`${habit.title}. ${habit.cue ?? habit.detail}`}
              onPress={() => {
                if (!on) softTap();
                setHabitActive(habit.id, !on);
              }}
              style={({ pressed }) => [styles.row, pressed && { backgroundColor: theme.surfaceMuted }]}>
              <Icon name={habit.icon} size={22} color="textSecondary" />
              <View style={styles.text}>
                <ThemedText type="callout">{habit.title}</ThemedText>
                <ThemedText type="footnote" themeColor="textTertiary">
                  {habit.cue ?? habit.detail}
                </ThemedText>
              </View>
              <View
                style={[
                  styles.check,
                  on
                    ? { backgroundColor: theme.accent, borderColor: theme.accent }
                    : { borderColor: theme.separator },
                ]}>
                {on ? (
                  <Icon
                    name={{ ios: 'checkmark', android: 'check', web: 'check' }}
                    size={14}
                    color="onAccent"
                    weight="bold"
                  />
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </GroupedList>

      <Button
        label="Make your own"
        variant="secondary"
        icon={{ ios: 'plus', android: 'add', web: 'add' }}
        onPress={() => router.push('/add-habit')}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: Layout.screenPadding,
    paddingTop: Spacing.xxl,
    paddingBottom: Spacing.xxxl,
    gap: Spacing.xxl,
  },
  header: {
    gap: Spacing.xs,
  },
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
  check: {
    width: 26,
    height: 26,
    borderRadius: Radius.full,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
