import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { Icon, type IconName } from '@/components/ui/icon';
import { Colors, Radius, Spacing } from '@/constants/theme';

type EmptyStateProps = {
  icon: IconName;
  title: string;
  description: string;
};

/** Centered card for screens or sections that have no content yet. */
export function EmptyState({ icon, title, description }: EmptyStateProps) {
  return (
    <Card style={styles.card}>
      <View style={styles.iconWrap}>
        <Icon name={icon} size={24} />
      </View>
      <ThemedText type="bodyStrong" style={styles.title}>
        {title}
      </ThemedText>
      <ThemedText type="caption" themeColor="textSecondary" style={styles.description}>
        {description}
      </ThemedText>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    paddingVertical: Spacing.huge,
    paddingHorizontal: Spacing.xxl,
  },
  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: Radius.full,
    backgroundColor: Colors.accentMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.lg,
  },
  title: {
    textAlign: 'center',
  },
  description: {
    textAlign: 'center',
    marginTop: Spacing.xs,
    lineHeight: 18,
  },
});
