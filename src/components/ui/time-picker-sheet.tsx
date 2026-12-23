import { useState } from 'react';
import { AccessibilityInfo, Modal, Pressable, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { LessGlyph, MoreGlyph } from '@/components/ui/glyphs';
import { IconButton } from '@/components/ui/icon-button';
import { Layout, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatClockTime } from '@/utils/date';

export type TimePickerSheetProps = {
  visible: boolean;
  title: string;
  /** Starting time, in minutes after midnight. */
  initialMinutes: number;
  /** Label for the one confirm button, e.g. "Set bedtime". */
  confirmLabel: string;
  onConfirm: (minutes: number) => void;
  onClose: () => void;
};

const STEP = 15;
const DAY = 24 * 60;

/**
 * iOS and web fallback: a simple sheet that steps the time in 15-minute increments.
 * Android uses the Material picker in `time-picker-sheet.android.tsx`.
 */
export function TimePickerSheet({
  visible,
  title,
  initialMinutes,
  confirmLabel,
  onConfirm,
  onClose,
}: TimePickerSheetProps) {
  const theme = useTheme();
  const [draft, setDraft] = useState(initialMinutes);
  const [wasVisible, setWasVisible] = useState(visible);
  if (wasVisible !== visible) {
    setWasVisible(visible);
    if (visible) setDraft(initialMinutes);
  }

  const reduceMotion = useReducedMotion();
  const step = (delta: number) => {
    const next = (draft + delta + DAY) % DAY;
    setDraft(next);
    // Web reads the live region; iPhone needs telling.
    if (process.env.EXPO_OS === 'ios') AccessibilityInfo.announceForAccessibility(formatClockTime(next));
  };

  return (
    <Modal visible={visible} transparent animationType={reduceMotion ? 'fade' : 'slide'} onRequestClose={onClose}>
      <Pressable style={[styles.scrim, { backgroundColor: theme.text }]}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="Close" />
      <View style={[styles.sheet, { backgroundColor: theme.background }]}>
        <ThemedText type="title" accessibilityRole="header">
          {title}
        </ThemedText>
        <View style={styles.stepper}>
          <IconButton soft label="Earlier" onPress={() => step(-STEP)}>
            <LessGlyph color={theme.text} />
          </IconButton>
          <ThemedText
            type="largeTitle"
            maxFontSizeMultiplier={1.3}
            accessibilityLiveRegion="polite"
            style={styles.time}>
            {formatClockTime(draft)}
          </ThemedText>
          <IconButton soft label="Later" onPress={() => step(STEP)}>
            <MoreGlyph color={theme.text} />
          </IconButton>
        </View>
        <Button
          label={confirmLabel}
          onPress={() => {
            onConfirm(draft);
            onClose();
          }}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: {
    ...StyleSheet.absoluteFill,
    opacity: 0.4,
  },
  sheet: {
    marginTop: 'auto',
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
    padding: Layout.screenPadding,
    paddingBottom: Spacing.huge,
    gap: Spacing.xxl,
  },
  time: {
    flexShrink: 1,
    textAlign: 'center',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
