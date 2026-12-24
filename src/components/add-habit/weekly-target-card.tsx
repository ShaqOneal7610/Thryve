import { AccessibilityInfo, Platform, Pressable, StyleSheet, View } from 'react-native';

import { DaySquare } from '@/components/habits/day-square';
import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { Icon, type IconName } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export const MIN_TARGET = 3;
export const MAX_TARGET = 7;

/** Rest days fill the rest of the week, up to two. */
export function restDaysForTarget(target: number): number {
  return Math.min(2, 7 - target);
}

/** e.g. "5 days, with 2 rest days" or "7 days, with no rest days". */
export function describeTarget(target: number): string {
  const rest = restDaysForTarget(target);
  const restText =
    rest === 0 ? 'with no rest days' : `with ${rest} rest ${rest === 1 ? 'day' : 'days'}`;
  return `${target} days, ${restText}`;
}

type WeeklyTargetCardProps = {
  target: number;
  onChange: (target: number) => void;
};

/** The weekly target, shown as filled days and moon rest days, with quiet − / + controls. */
export function WeeklyTargetCard({ target, onChange }: WeeklyTargetCardProps) {
  /**
   * Changes the target and reads the new one out, since the button keeps focus. Android
   * reads it through the live region on the headline; iOS needs an announcement.
   */
  const change = (next: number) => {
    onChange(next);
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(describeTarget(next));
  };
  const rest = restDaysForTarget(target);

  return (
    <Card style={styles.card}>
      <View style={styles.text}>
        <ThemedText type="footnote" themeColor="textSecondary">
          Weekly target
        </ThemedText>
        <ThemedText type="headline" accessibilityLiveRegion="polite">
          {describeTarget(target)}
        </ThemedText>
        <View
          style={styles.squares}
          accessible
          accessibilityLabel={`${target} days to show up and ${rest} rest days, which count as done`}>
          {Array.from({ length: target }, (_, index) => (
            <DaySquare key={`d${index}`} state="done" size={14} />
          ))}
          {Array.from({ length: rest }, (_, index) => (
            <DaySquare key={`r${index}`} state="rest" size={14} />
          ))}
        </View>
      </View>
      <View style={styles.controls}>
        <StepButton
          icon={{ ios: 'minus', android: 'remove', web: 'remove' }}
          label="Fewer days"
          disabled={target <= MIN_TARGET}
          onPress={() => change(target - 1)}
        />
        <StepButton
          icon={{ ios: 'plus', android: 'add', web: 'add' }}
          label="More days"
          disabled={target >= MAX_TARGET}
          onPress={() => change(target + 1)}
        />
      </View>
    </Card>
  );
}

type StepButtonProps = {
  icon: IconName;
  label: string;
  disabled: boolean;
  onPress: () => void;
};

function StepButton({ icon, label, disabled, onPress }: StepButtonProps) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.step,
        { backgroundColor: theme.surfaceMuted },
        (pressed || disabled) && styles.dim,
      ]}>
      <Icon name={icon} size={18} color="textSecondary" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  text: {
    flex: 1,
    gap: Spacing.xs,
  },
  squares: {
    flexDirection: 'row',
    gap: Spacing.xs,
    marginTop: Spacing.xs,
  },
  controls: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  step: {
    width: 44,
    height: 44,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dim: {
    opacity: 0.4,
  },
});
