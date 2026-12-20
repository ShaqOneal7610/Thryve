import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { MoodFace } from '@/components/check-in/mood-face';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Layout, Radius, Spacing } from '@/constants/theme';
import { useHabits } from '@/context/habits';
import { feelingWords, moods } from '@/data/check-ins';
import { useTheme } from '@/hooks/use-theme';
import type { Mood } from '@/types/habits';
import { formatLongDate, fromDayKey, toDayKey } from '@/utils/date';

/**
 * Check-in sheet: pick one of five faces, optionally add a few words, save.
 * People can check in as many times a day as they like.
 */
export default function CheckInSheet() {
  const theme = useTheme();
  const params = useLocalSearchParams<{ date?: string }>();
  const day = params.date ?? toDayKey(new Date());
  const isToday = day === toDayKey(new Date());
  const { checkInsOn, addCheckIn } = useHabits();
  const [mood, setMood] = useState<Mood | null>(null);
  const [words, setWords] = useState<string[]>([]);

  const earlier = checkInsOn(day).length;
  const toggleWord = (word: string) =>
    setWords((current) =>
      current.includes(word) ? current.filter((item) => item !== word) : [...current, word]
    );

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.content}
      nestedScrollEnabled>
      <View style={styles.header}>
        <ThemedText type="title" accessibilityRole="header">
          How are you feeling?
        </ThemedText>
        <ThemedText type="subhead" themeColor="textSecondary">
          {isToday ? 'Right now' : formatLongDate(fromDayKey(day))}
          {earlier > 0
            ? `. You've checked in ${earlier === 1 ? 'once' : `${earlier} times`} already, and that's fine.`
            : '.'}
        </ThemedText>
      </View>

      <View style={styles.faces} accessibilityRole="radiogroup">
        {moods.map((option) => {
          const selected = option.id === mood;
          return (
            <Pressable
              key={option.id}
              accessibilityRole="radio"
              accessibilityLabel={option.label}
              accessibilityState={{ selected }}
              onPress={() => setMood(option.id)}
              style={({ pressed }) => [styles.face, pressed && styles.pressed]}>
              <MoodFace
                mood={option.id}
                size={50}
                color={selected ? theme.accentText : theme.textSecondary}
                fill={selected ? theme.accentSoft : 'transparent'}
              />
              <ThemedText
                type="footnote"
                themeColor={selected ? 'accentText' : 'textSecondary'}
                style={styles.faceLabel}>
                {option.label}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.words}>
        <ThemedText type="subhead" themeColor="textSecondary">
          Add a few words if you like
        </ThemedText>
        <View style={styles.chips}>
          {feelingWords.map((word) => {
            const selected = words.includes(word);
            return (
              <Pressable
                key={word}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: selected }}
                onPress={() => toggleWord(word)}
                style={({ pressed }) => [
                  styles.chip,
                  {
                    backgroundColor: selected ? theme.accentSoft : theme.surface,
                    borderColor: selected ? theme.accentText : theme.separator,
                  },
                  pressed && styles.pressed,
                ]}>
                <ThemedText type="subhead" themeColor={selected ? 'accentText' : 'text'}>
                  {word}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>
      </View>

      <Button
        label="Save check-in"
        disabled={!mood}
        onPress={() => {
          if (!mood) return;
          addCheckIn({ day, mood, words });
          router.back();
        }}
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
  faces: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  face: {
    alignItems: 'center',
    gap: Spacing.sm,
    minWidth: 56,
  },
  faceLabel: {
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
  words: {
    gap: Spacing.md,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  chip: {
    borderRadius: Radius.full,
    borderWidth: 1,
    paddingHorizontal: Spacing.lg,
    minHeight: 40,
    justifyContent: 'center',
  },
});
