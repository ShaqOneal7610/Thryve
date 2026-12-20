import { type PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Layout, Spacing } from '@/constants/theme';

type SectionProps = PropsWithChildren<{
  title: string;
  /** Optional spaced-caps label aligned to the right of the title. */
  trailing?: string;
}>;

/** A titled block of content with consistent spacing between sections. */
export function Section({ title, trailing, children }: SectionProps) {
  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <ThemedText type="heading" accessibilityRole="header">
          {title}
        </ThemedText>
        {trailing ? (
          <ThemedText type="eyebrow" themeColor="accent">
            {trailing}
          </ThemedText>
        ) : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: Layout.sectionGap,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
});
