import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Icon, type IconName } from '@/components/ui/icon';
import { GroupedList } from '@/components/ui/list-row';
import { Layout, Radius, Spacing, Typography } from '@/constants/theme';
import { useHabits } from '@/context/habits';
import { customHabitIcons } from '@/data/habits';
import { useTheme } from '@/hooks/use-theme';
import { softTap } from '@/utils/haptics';

/**
 * The habit library: pick the good habits to build, or make your own with a name and an
 * icon. Turning one off keeps its history; it just leaves Today.
 */
export default function HabitsSheet() {
  const theme = useTheme();
  const { library, isActive, setHabitActive, addCustomHabit } = useHabits();
  const [name, setName] = useState('');
  const [icon, setIcon] = useState<IconName>(customHabitIcons[0]);
  const trimmed = name.trim();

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
        {library.map((habit) => {
          const on = isActive(habit.id);
          return (
            <Pressable
              key={habit.id}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              accessibilityLabel={`${habit.title}. ${habit.detail}`}
              onPress={() => {
                if (!on) softTap();
                setHabitActive(habit.id, !on);
              }}
              style={({ pressed }) => [styles.row, pressed && { backgroundColor: theme.surfaceMuted }]}>
              <Icon name={habit.icon} size={22} color="textSecondary" />
              <View style={styles.text}>
                <ThemedText type="callout">{habit.title}</ThemedText>
                <ThemedText type="footnote" themeColor="textTertiary">
                  {habit.detail}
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

      <View style={styles.create}>
        <ThemedText type="headline">Make your own</ThemedText>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Name your habit"
          placeholderTextColor={theme.textTertiary}
          maxLength={40}
          returnKeyType="done"
          accessibilityLabel="Habit name"
          style={[
            styles.input,
            { backgroundColor: theme.surface, color: theme.text, borderColor: theme.separator },
          ]}
        />
        <View style={styles.icons} accessibilityRole="radiogroup">
          {customHabitIcons.map((option, index) => {
            const selected = option === icon;
            return (
              <Pressable
                key={index}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLabel={`Icon ${index + 1}`}
                onPress={() => setIcon(option)}
                style={[
                  styles.iconChoice,
                  {
                    backgroundColor: selected ? theme.accentSoft : theme.surface,
                    borderColor: selected ? theme.accentText : theme.separator,
                  },
                ]}>
                <Icon name={option} size={22} color={selected ? 'accentText' : 'textSecondary'} />
              </Pressable>
            );
          })}
        </View>
        <Button
          label="Add habit"
          disabled={!trimmed}
          onPress={() => {
            softTap();
            addCustomHabit(trimmed, icon);
            setName('');
          }}
        />
      </View>
    </ScrollView>
  );
}

const ICON_CHOICE = 52;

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
  create: {
    gap: Spacing.md,
  },
  input: {
    ...Typography.body,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    minHeight: 52,
  },
  icons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: Spacing.sm,
  },
  iconChoice: {
    width: '23%',
    height: ICON_CHOICE,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
