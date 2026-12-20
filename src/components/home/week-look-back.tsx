import Animated, { FadeIn } from 'react-native-reanimated';
import { StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Icon } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import { useHabits } from '@/context/habits';
import { countWeek, describeWeek } from '@/data/look-back';
import { useTheme } from '@/hooks/use-theme';
import { startOfWeek } from '@/utils/date';

/** Small "This week" summary under the Week view: counts only, no judgement. */
export function WeekLookBack({ today }: { today: Date }) {
  const theme = useTheme();
  const { activityOn } = useHabits();
  const summary = describeWeek(countWeek(activityOn, startOfWeek(today), today));

  return (
    <Animated.View
      entering={FadeIn.duration(400)}
            style={[styles.card, { backgroundColor: theme.surfaceMuted }]}>
      <Icon
        name={{ ios: 'calendar', android: 'calendar_today', web: 'calendar_today' }}
        size={20}
        color="textSecondary"
      />
      <ThemedText type="callout" style={styles.text}>
        {summary}
      </ThemedText>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    borderRadius: Radius.lg,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
  text: {
    flex: 1,
  },
});
