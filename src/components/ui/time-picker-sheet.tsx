import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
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

  const step = (delta: number) => setDraft((value) => (value + delta + DAY) % DAY);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheet, { backgroundColor: theme.surface }]}>
        <ThemedText type="title">{title}</ThemedText>
        <View style={styles.stepper}>
          <Pressable accessibilityRole="button" accessibilityLabel="Earlier" onPress={() => step(-STEP)}>
            <Icon name={{ ios: 'minus.circle', android: 'remove_circle', web: 'remove_circle' }} size={32} />
          </Pressable>
          <ThemedText type="largeTitle">{formatClockTime(draft)}</ThemedText>
          <Pressable accessibilityRole="button" accessibilityLabel="Later" onPress={() => step(STEP)}>
            <Icon name={{ ios: 'plus.circle', android: 'add_circle', web: 'add_circle' }} size={32} />
          </Pressable>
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
    flex: 1,
  },
  sheet: {
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
    padding: Layout.screenPadding,
    paddingBottom: Spacing.huge,
    gap: Spacing.xxl,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
