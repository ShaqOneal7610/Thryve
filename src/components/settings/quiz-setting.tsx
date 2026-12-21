import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Icon } from '@/components/ui/icon';
import { GroupedList } from '@/components/ui/list-row';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** A quiet way back into the habit quiz. Retaking only adds habits; it never removes any. */
export function QuizSetting() {
  const theme = useTheme();

  return (
    <GroupedList>
      {[
        <Pressable
          key="quiz"
          accessibilityRole="button"
          onPress={() => router.push('/quiz')}
          style={({ pressed }) => [styles.row, pressed && { backgroundColor: theme.surfaceMuted }]}>
          <Icon
            name={{ ios: 'list.bullet.clipboard', android: 'checklist', web: 'checklist' }}
            size={22}
            color="textSecondary"
          />
          <View style={styles.text}>
            <ThemedText type="callout">Retake the habit quiz</ThemedText>
            <ThemedText type="footnote" themeColor="textTertiary">
              Eight quick questions, a few habits to try
            </ThemedText>
          </View>
          <Icon
            name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
            size={16}
            color="textTertiary"
          />
        </Pressable>,
      ]}
    </GroupedList>
  );
}

const styles = StyleSheet.create({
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
