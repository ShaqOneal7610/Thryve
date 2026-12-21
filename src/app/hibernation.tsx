import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Bear } from '@/components/bear/bear';
import { HibernatingBear } from '@/components/bear/hibernating-bear';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Layout, Radius, Spacing } from '@/constants/theme';
import { useHabits } from '@/context/habits';
import { usePreferences } from '@/context/preferences';
import { useTheme } from '@/hooks/use-theme';
import type { PauseReason } from '@/types/habits';
import { formatLongDate, fromDayKey } from '@/utils/date';

const REASONS: { id: PauseReason; label: string }[] = [
  { id: 'exams', label: 'Exams' },
  { id: 'sick', label: 'Sick' },
  { id: 'travel', label: 'Travel' },
  { id: 'other', label: 'Other' },
];

const reasonLabel = (reason: PauseReason) =>
  REASONS.find((item) => item.id === reason)?.label ?? 'Other';

/**
 * Hibernation: pause everything for as long as life needs. Free, no time limit, and
 * nothing is lost. While paused, days show as snow and the reminder stays quiet.
 */
export default function HibernationSheet() {
  const theme = useTheme();
  const { activePause, startPause, endPause } = useHabits();
  const { pauseReasons, setPauseReasons } = usePreferences();
  const [reason, setReason] = useState<PauseReason | null>(null);

  if (activePause) {
    const pausedFor = pauseReasons[activePause.id];
    return (
      <ScrollView
        style={{ backgroundColor: theme.background }}
        contentContainerStyle={styles.content}>
        <View style={styles.bear}>
          <HibernatingBear size={160} />
        </View>
        <View style={styles.text}>
          <ThemedText type="title" accessibilityRole="header">
            The bear is hibernating
          </ThemedText>
          <ThemedText type="body" themeColor="textSecondary">
            Since {formatLongDate(fromDayKey(activePause.start))}
          </ThemedText>
          {pausedFor ? (
            <ThemedText type="subhead" themeColor="textTertiary">
              {reasonLabel(pausedFor)}
            </ThemedText>
          ) : null}
          <ThemedText type="body" themeColor="textSecondary">
            Your habits, history and seals are all still here. Wake the bear whenever you’re
            ready.
          </ThemedText>
        </View>
        <Button
          label="Wake the bear"
          onPress={() => {
            endPause();
            router.back();
          }}
        />
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.content}>
      <View style={styles.bear}>
        <Bear size={140} mood="sleepy" />
      </View>
      <View style={styles.text}>
        <ThemedText type="title" accessibilityRole="header">
          Hibernation
        </ThemedText>
        <ThemedText type="body" themeColor="textSecondary">
          Pause everything for exams, illness or a trip. Your weekly target and reminder go
          quiet, days show as snow, and nothing is lost. No time limit. Always free.
        </ThemedText>
      </View>

      <View style={styles.reasons}>
        <ThemedText type="headline">What’s going on? (optional)</ThemedText>
        <View style={styles.chips} accessibilityRole="radiogroup">
          {REASONS.map((item) => {
            const selected = reason === item.id;
            return (
              <Pressable
                key={item.id}
                accessibilityRole="radio"
                accessibilityLabel={item.label}
                accessibilityState={{ checked: selected }}
                onPress={() => setReason(selected ? null : item.id)}
                style={({ pressed }) => [
                  styles.chip,
                  {
                    backgroundColor: selected ? theme.accentSoft : theme.surface,
                    borderColor: selected ? theme.accentText : theme.separator,
                  },
                  pressed && styles.pressed,
                ]}>
                <ThemedText type="subhead" themeColor={selected ? 'accentText' : 'text'}>
                  {item.label}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>
        <ThemedText type="footnote" themeColor="textTertiary">
          Only kept on this phone.
        </ThemedText>
      </View>

      <Button
        label="Start hibernating"
        onPress={() => {
          const id = startPause();
          if (reason) setPauseReasons({ ...pauseReasons, [id]: reason });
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
  bear: {
    alignItems: 'center',
  },
  text: {
    gap: Spacing.sm,
  },
  reasons: {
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
    minHeight: 44,
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
});
