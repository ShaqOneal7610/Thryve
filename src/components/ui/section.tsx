import { type PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';

type SectionProps = PropsWithChildren<{
  title: string;
  /** The first section on a screen sits directly under the screen title. */
  first?: boolean;
}>;

/** A titled block of content with consistent spacing between sections. */
export function Section({ title, first, children }: SectionProps) {
  return (
    <View style={!first && styles.section}>
      <ThemedText type="title" accessibilityRole="header" style={styles.title}>
        {title}
      </ThemedText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: Spacing.xxxl,
  },
  title: {
    marginBottom: Spacing.md,
  },
});
