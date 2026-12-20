import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Icon } from '@/components/ui/icon';
import { GroupedList } from '@/components/ui/list-row';
import { TimePickerSheet } from '@/components/ui/time-picker-sheet';
import { Spacing } from '@/constants/theme';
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
      icon: anchor.icon,
      title: anchor.label.charAt(0).toUpperCase() + anchor.label.slice(1),
      detail: `Around ${formatClockTime(anchor.usualMinutes)}`,
      selected: value.anchor === anchor.id,
      onPress: () => onChange({ anchor: anchor.id, minutes: anchor.usualMinutes }),
    })),
    {
      key: 'time',
      icon: { ios: 'clock', android: 'schedule', web: 'schedule' } as const,
      title: 'Pick a time instead',
      detail: value.anchor === 'time' ? formatClockTime(value.minutes) : 'Any time you like',
      selected: value.anchor === 'time',
      onPress: () => setPickingTime(true),
    },
  ];

  return (
    <View style={styles.wrap}>
      <ThemedText type="headline">Remind me after I…</ThemedText>
      <View accessibilityRole="radiogroup">
        <GroupedList>
          {rows.map((row) => (
            <Pressable
              key={row.key}
              accessibilityRole="radio"
              accessibilityState={{ selected: row.selected }}
              accessibilityLabel={`${row.title}. ${row.detail}`}
              onPress={row.onPress}
              style={({ pressed }) => [styles.row, pressed && { backgroundColor: theme.surfaceMuted }]}>
              <Icon name={row.icon} size={22} color="textSecondary" />
              <View style={styles.text}>
                <ThemedText type="callout">{row.title}</ThemedText>
                <ThemedText type="footnote" themeColor="textTertiary">
                  {row.detail}
                </ThemedText>
              </View>
              {row.selected ? (
                <Icon name={{ ios: 'checkmark', android: 'check', web: 'check' }} size={20} />
              ) : null}
            </Pressable>
          ))}
        </GroupedList>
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
    gap: Spacing.md,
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
});
