import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { CueChips, type CueChip } from '@/components/add-habit/cue-chips';
import { TinyVersionCard } from '@/components/add-habit/tiny-version-card';
import {
  restDaysForTarget,
  WeeklyTargetCard,
} from '@/components/add-habit/weekly-target-card';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Layout, Radius, Spacing, Typography } from '@/constants/theme';
import { useHabits } from '@/context/habits';
import { DEFAULT_WEEKLY_TARGET } from '@/data/habits';
import { useTheme } from '@/hooks/use-theme';
import { softTap } from '@/utils/haptics';

/**
 * Add habit as one if-then sentence: "After I ___, I will ___". If-then plans are the
 * best-supported habit technique, and the new habit follows a moment the person already
 * has. Each habit also gets a tiny version and a weekly target with rest days.
 *
 * Opened from the habit library, and from the quiz ("I'll make my own").
 */
export default function AddHabitSheet() {
  const theme = useTheme();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const { addCustomHabit, setActiveHabits } = useHabits();
  const [cueText, setCueText] = useState('');
  const [chip, setChip] = useState<CueChip | null>(null);
  const [action, setAction] = useState('');
  const [tiny, setTiny] = useState('');
  const [target, setTarget] = useState(DEFAULT_WEEKLY_TARGET);
  const [focused, setFocused] = useState<'cue' | 'action' | null>(null);

  const ready = cueText.trim().length > 0 && action.trim().length > 0;

  const add = () => {
    if (!ready) return;
    const trimmedAction = action.trim();
    const title = trimmedAction.charAt(0).toUpperCase() + trimmedAction.slice(1);
    const cue = chip && chip.fill === cueText.trim() ? chip.cue : `After I ${cueText.trim()}`;
    const id = addCustomHabit({
      title,
      cue,
      tinyAction: tiny.trim() || title,
      weeklyTarget: target,
      restDaysPerWeek: restDaysForTarget(target),
    });
    softTap();
    if (from === 'quiz') {
      // First launch: this one habit is the whole start.
      setActiveHabits([id]);
      router.replace('/onboarding');
      return;
    }
    router.back();
  };

  const inputStyle = (field: 'cue' | 'action') => [
    styles.input,
    {
      backgroundColor: theme.surface,
      color: theme.text,
      borderColor: focused === field ? theme.accentText : theme.separator,
    },
  ];

  return (
    <KeyboardAvoidingView
      behavior={process.env.EXPO_OS === 'ios' ? 'padding' : undefined}
      style={[styles.flex, { backgroundColor: theme.background }]}>
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.back()}
          hitSlop={8}
          style={({ pressed }) => [styles.cancel, pressed && styles.pressed]}>
          <ThemedText type="body" themeColor="textSecondary">
            Cancel
          </ThemedText>
        </Pressable>
        <ThemedText type="headline" accessibilityRole="header" style={styles.topTitle}>
          New habit
        </ThemedText>
        <View style={styles.cancel} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled>
        <View style={styles.field}>
          <ThemedText type="largeTitle" themeColor="textSecondary">
            After I
          </ThemedText>
          <TextInput
            value={cueText}
            onChangeText={(text) => {
              setCueText(text);
              if (chip && chip.fill !== text.trim()) setChip(null);
            }}
            onFocus={() => setFocused('cue')}
            onBlur={() => setFocused(null)}
            placeholder="brush my teeth at night"
            placeholderTextColor={theme.textTertiary}
            maxLength={40}
            returnKeyType="next"
            accessibilityLabel="After I, the moment you already have"
            style={inputStyle('cue')}
          />
        </View>

        <View style={styles.field}>
          <ThemedText type="largeTitle" themeColor="textSecondary">
            I will
          </ThemedText>
          <TextInput
            value={action}
            onChangeText={setAction}
            onFocus={() => setFocused('action')}
            onBlur={() => setFocused(null)}
            placeholder="breathe slowly for 1 minute"
            placeholderTextColor={theme.textTertiary}
            maxLength={40}
            returnKeyType="done"
            accessibilityLabel="I will, the new habit"
            style={inputStyle('action')}
          />
        </View>

        <CueChips
          selected={chip}
          onSelect={(next) => {
            softTap();
            setChip(next);
            setCueText(next.fill);
          }}
        />

        <View style={styles.cards}>
          <TinyVersionCard value={tiny} onChange={setTiny} />
          <WeeklyTargetCard target={target} onChange={setTarget} />
        </View>

        <ThemedText type="footnote" themeColor="textTertiary" style={styles.center}>
          Most habits take about 2 to 3 months to feel automatic. Some take longer.
          That’s normal.
        </ThemedText>

        <Button
          label="Add habit"
          disabled={!ready}
          accessibilityHint={ready ? undefined : 'Fill in both parts of the sentence first'}
          onPress={add}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Layout.screenPadding - Spacing.sm,
    paddingTop: Spacing.lg,
    minHeight: 56,
  },
  cancel: {
    minWidth: 72,
    minHeight: 44,
    paddingHorizontal: Spacing.sm,
    justifyContent: 'center',
  },
  topTitle: {
    flex: 1,
    textAlign: 'center',
  },
  content: {
    paddingHorizontal: Layout.screenPadding,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xxxl,
    gap: Spacing.xl,
  },
  field: {
    gap: Spacing.sm,
  },
  input: {
    ...Typography.title,
    borderWidth: 1.5,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    minHeight: 56,
  },
  cards: {
    gap: Spacing.md,
  },
  center: {
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
});
