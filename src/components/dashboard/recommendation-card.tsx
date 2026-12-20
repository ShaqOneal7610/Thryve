import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Spacing } from '@/constants/theme';
import type { Recommendation } from '@/types/wellness';

type RecommendationCardProps = {
  recommendation: Recommendation;
  onPress?: () => void;
};

export function RecommendationCard({ recommendation, onPress }: RecommendationCardProps) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${recommendation.title}. ${recommendation.description}`}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => pressed && styles.pressed}>
      <Card style={styles.card}>
        <Icon name={recommendation.icon} size={24} style={styles.icon} />
        <View style={styles.content}>
          <ThemedText type="bodyStrong">{recommendation.title}</ThemedText>
          <ThemedText type="footnote" themeColor="textSecondary" style={styles.description}>
            {recommendation.description}
          </ThemedText>
        </View>
        <Icon
          name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
          size={16}
          weight="semibold"
        />
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
  icon: {
    marginRight: Spacing.md,
  },
  content: {
    flex: 1,
  },
  description: {
    marginTop: Spacing.xs,
  },
});
