import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';

type PageHeaderProps = {
  /** Small spaced-caps line above the title (e.g. a date). */
  eyebrow?: string;
  title: string;
  description?: string;
};

export function PageHeader({ eyebrow, title, description }: PageHeaderProps) {
  return (
    <View style={styles.container}>
      {eyebrow ? (
        <ThemedText type="eyebrow" themeColor="accent" style={styles.eyebrow}>
          {eyebrow}
        </ThemedText>
      ) : null}
      <ThemedText type="display" accessibilityRole="header">
        {title}
      </ThemedText>
      {description ? (
        <ThemedText themeColor="textSecondary" style={styles.description}>
          {description}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: Spacing.huge,
    marginBottom: Spacing.xxl,
  },
  eyebrow: {
    marginBottom: Spacing.sm,
  },
  description: {
    marginTop: Spacing.xs,
  },
});
