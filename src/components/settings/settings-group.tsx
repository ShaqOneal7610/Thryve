import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';

/** A small heading and its rows, set like the groups on Home. */
export function SettingsGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View>
      <ThemedText
        type="label"
        themeColor="textSecondary"
        accessibilityRole="header"
        style={styles.title}>
        {title}
      </ThemedText>
      {children}
    </View>
  );
}

/** A quiet line under a group. */
export function GroupNote({ children }: { children: ReactNode }) {
  return (
    <ThemedText type="footnote" themeColor="textSecondary">
      {children}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  title: {
    marginBottom: Spacing.xs,
  },
});
