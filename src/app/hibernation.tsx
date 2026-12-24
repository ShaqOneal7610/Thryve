import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Face } from '@/components/face/face';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { SheetContent } from '@/components/ui/sheet-content';
import { Radius, Spacing } from '@/constants/theme';
import { useHabits } from '@/context/habits';
import { usePreferences } from '@/context/preferences';
import { useTheme } from '@/hooks/use-theme';
import type { PauseReason } from '@/types/habits';
import { formatLongDate, fromDayKey } from '@/utils/date';
import { closeScreen } from '@/utils/close-screen';

const REASONS: { id: PauseReason; label: string }[] = [
  { id: 'exams', label: 'Exams' },
  { id: 'sick', label: 'Sick' },
  { id: 'travel', label: 'Travel' },
  { id: 'other', label: 'Other' },
];

const reasonLabel = (reason: PauseReason) =>
  REASONS.find((item) => item.id === reason)?.label ?? 'Other';

/**
 * Pause (once called Hibernation): stops everything for as long as life needs. Free, no time limit, and
 * nothing is lost. While paused, days show as snow and the reminder stays quiet.
 */
export default function PauseSheet() {
  const theme = useTheme();
  const { activePause, startPause, endPause } = useHabits();
  const { pauseReasons, setPauseReasons } = usePreferences();
  const [reason, setReason] = useState<PauseReason | null>(null);

  if (activePause) {
    const pausedFor = pauseReasons[activePause.id];
    const since = `Since ${formatLongDate(fromDayKey(activePause.start))}`;
    return (
      <SheetContent
        title="Paused"
        onClose={closeScreen}
        subtitle={`${since}${pausedFor && pausedFor !== 'other' ? `, ${reasonLabel(pausedFor).toLowerCase()}` : ''}. Your habits and history are all still here.`}
        footer={
          <Button
            label="Resume"
            onPress={() => {
              endPause();
              closeScreen();
            }}
          />
        }>
        <View style={styles.face}>
          <Face size={200} mood="asleep" smile={0.4} craters={theme.scene === 'night'} />
        </View>
      </SheetContent>
    );
  }

  return (
    <SheetContent
      title="Pause"
      onClose={closeScreen}
      subtitle="For exams, illness or a trip. Your reminder and weekly targets go quiet and everything is kept. No time limit, always free."
      footer={
        <Button
          label="Pause"
          onPress={() => {
            const id = startPause();
            if (reason) setPauseReasons({ ...pauseReasons, [id]: reason });
            closeScreen();
          }}
        />
      }>
      <View style={styles.reasons}>
        <ThemedText type="label" themeColor="textSecondary">
          What for? Optional, and only kept on this phone.
        </ThemedText>
        <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel="What for?">
          {REASONS.map((item) => {
            const selected = reason === item.id;
            return (
              <Pressable
                key={item.id}
                accessibilityRole="radio"
                aria-checked={selected}
                onPress={() => setReason(selected ? null : item.id)}
                style={({ pressed }) => [
                  styles.chip,
                  { backgroundColor: selected ? theme.accent : theme.surfaceMuted },
                  pressed && styles.pressed,
                ]}>
                <ThemedText type="chip" themeColor={selected ? 'onAccent' : 'text'}>
                  {item.label}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>
      </View>
    </SheetContent>
  );
}

const styles = StyleSheet.create({
  face: {
    alignItems: 'center',
    paddingVertical: Spacing.lg,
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
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 18,
    borderRadius: Radius.full,
  },
  pressed: {
    opacity: 0.6,
  },
});
