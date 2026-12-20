import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/**
 * One gentle note the morning after a short night (placeholder sleep data).
 * Describes, never warns: no red, no judgement, and it simply links to the wind-down.
 */
export function ShortNightCard() {
  const theme = useTheme();

  return (
    <Animated.View entering={FadeIn.duration(600)} style={styles.wrap}>
      <Pressable
        accessibilityRole="link"
        accessibilityHint="Opens your wind-down"
        onPress={() => router.navigate('/bedtime')}
        style={({ pressed }) => pressed && styles.pressed}>
        <Card style={[styles.card, { backgroundColor: theme.accentSoft, boxShadow: 'none' }]}>
          <Icon name={{ ios: 'moon', android: 'bedtime', web: 'bedtime' }} size={24} />
          <View style={styles.text}>
            <ThemedText type="callout">
              Short night. Your wind-down is here if you want it tonight.
            </ThemedText>
          </View>
          <Icon
            name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
            size={16}
            color="textTertiary"
          />
        </Card>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: Spacing.xxl,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  text: {
    flex: 1,
  },
  pressed: {
    opacity: 0.7,
  },
});
