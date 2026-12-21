import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { GoEasyCard, SuggestionCard, SupportCard } from '@/components/check-in/follow-up-card';
import { MoodFace } from '@/components/check-in/mood-face';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Layout, Radius, Spacing } from '@/constants/theme';
import { useHabits } from '@/context/habits';
import { feelingWords, moods } from '@/data/check-ins';
import { isRoughMood, needsSupportCard } from '@/data/gentle';
import { pickSuggestion, type Suggestion } from '@/data/suggestions';
import { usePreferences } from '@/context/preferences';
import { useTheme } from '@/hooks/use-theme';
import type { Mood } from '@/types/habits';
import { formatLongDate, fromDayKey, toDayKey } from '@/utils/date';
import { softTap } from '@/utils/haptics';

/** What the sheet shows after saving: one follow-up at most. */
type FollowUp =
  | { kind: 'suggestion'; suggestion: Suggestion }
  | { kind: 'goEasy' }
  | { kind: 'support' };

/**
 * Check-in sheet: pick one of five faces, optionally add a few words, save.
 * People can check in as many times a day as they like. After saving, the sheet offers at
 * most one follow-up: the support card (only after a hard stretch: 10 of the last 14
 * check-in days low), else "Go easy today?" after a low check-in, else one small action.
 * Mood stays on the phone.
 */
export default function CheckInSheet() {
  const theme = useTheme();
  const params = useLocalSearchParams<{ date?: string }>();
  const day = params.date ?? toDayKey(new Date());
  const isToday = day === toDayKey(new Date());
  const { checkIns, checkInsOn, addCheckIn, habits, isGoEasy, setGoEasy } = useHabits();
  const { supportDismissedOn, setSupportDismissedOn, dismissCard } = usePreferences();
  const [mood, setMood] = useState<Mood | null>(null);
  const [words, setWords] = useState<string[]>([]);
  const [followUp, setFollowUp] = useState<FollowUp | null>(null);

  const earlier = checkInsOn(day).length;
  const toggleWord = (word: string) =>
    setWords((current) =>
      current.includes(word) ? current.filter((item) => item !== word) : [...current, word]
    );

  const save = () => {
    if (!mood) return;
    const now = new Date();
    const entry = { id: 'new', day, minutes: now.getHours() * 60 + now.getMinutes(), mood, words };
    addCheckIn({ day, mood, words });
    const today = toDayKey(now);
    if (needsSupportCard([...checkIns, entry], today, supportDismissedOn)) {
      setFollowUp({ kind: 'support' });
    } else if (!isToday) {
      // Suggestions are about right now, so past-day check-ins just close.
      router.back();
    } else if (isRoughMood(mood) && !isGoEasy(day)) {
      setFollowUp({ kind: 'goEasy' });
    } else {
      setFollowUp({ kind: 'suggestion', suggestion: pickSuggestion(mood) });
    }
  };

  if (followUp) {
    return (
      <ScrollView
        style={{ backgroundColor: theme.background }}
        contentContainerStyle={styles.content}>
        {followUp.kind === 'support' ? (
          <SupportCard
            onNotNow={() => {
              setSupportDismissedOn(toDayKey(new Date()));
              router.back();
            }}
          />
        ) : followUp.kind === 'goEasy' ? (
          <GoEasyCard
            habits={habits}
            onAccept={() => {
              softTap();
              setGoEasy(day, true);
              router.back();
            }}
            onSkip={() => {
              dismissCard('goEasy', day);
              router.back();
            }}
          />
        ) : (
          <SuggestionCard
            suggestion={followUp.suggestion}
            onSkip={() => router.back()}
            onAccept={() => {
              router.back();
              if (followUp.suggestion.id === 'breathing') {
                router.navigate({
                  pathname: '/meditate',
                  params: { mode: 'breathing', request: String(Date.now()) },
                });
              }
            }}
          />
        )}
      </ScrollView>
    );
  }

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
              onPress={() => {
                softTap();
                setMood(option.id);
              }}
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
        onPress={save}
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
