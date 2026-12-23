import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { SmallFace } from '@/components/face/face';
import { TimePickerSheet } from '@/components/ui/time-picker-sheet';
import { Layout, Spacing } from '@/constants/theme';
import { anchors, type Reminder } from '@/data/reminders';
import { useTheme } from '@/hooks/use-theme';
import { formatClockTime } from '@/utils/date';

type AnchorPickerProps = {
  value: Reminder;
  onChange: (reminder: Reminder) => void;
};

/**
 * "Remind me after I…": pick one everyday moment (or a set time) for the single daily
 * reminder. Used in onboarding and in Settings.
 */
export function AnchorPicker({ value, onChange }: AnchorPickerProps) {
  const theme = useTheme();
  const [pickingTime, setPickingTime] = useState(false);

  const rows = [
    ...anchors.map((anchor) => ({
      key: anchor.id,
      title: anchor.label.charAt(0).toUpperCase() + anchor.label.slice(1),
      detail: `Around ${formatClockTime(anchor.usualMinutes)}`,
      selected: value.anchor === anchor.id,
      onPress: () => onChange({ anchor: anchor.id, minutes: anchor.usualMinutes }),
    })),
    {
      key: 'time',
      title: 'Pick a time instead',
      detail: value.anchor === 'time' ? formatClockTime(value.minutes) : 'Any time you like',
      selected: value.anchor === 'time',
      onPress: () => setPickingTime(true),
    },
  ];

  return (
    <View style={styles.wrap}>
      <ThemedText type="label" themeColor="textSecondary">
        Remind me after I…
      </ThemedText>
      <View accessibilityRole="radiogroup" accessibilityLabel="Remind me after I">
          {rows.map((row) => (
            <Pressable
              key={row.key}
              accessibilityRole="radio"
              aria-checked={row.selected}
              accessibilityLabel={`${row.title}. ${row.detail}`}
              onPress={row.onPress}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
              <View style={styles.text}>
                <ThemedText type="row">{row.title}</ThemedText>
                <ThemedText type="subhead" themeColor="textSecondary">
                  {row.detail}
                </ThemedText>
              </View>
              {row.selected ? (
                <SmallFace size={32} />
              ) : (
                <View style={[styles.open, { borderColor: theme.controlBorder }]} />
              )}
            </Pressable>
          ))}
      </View>

      <TimePickerSheet
        visible={pickingTime}
        title="Remind me at"
        initialMinutes={value.minutes}
        confirmLabel="Set time"
        onConfirm={(minutes) => onChange({ anchor: 'time', minutes })}
        onClose={() => setPickingTime(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: Spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.lg,
    paddingVertical: Spacing.sm,
    minHeight: Layout.rowHeight,
  },
  text: {
    flex: 1,
    gap: 3,
  },
  open: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
  },
  pressed: {
    opacity: 0.6,
  },
});
