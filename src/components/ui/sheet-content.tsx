import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Layout, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type SheetContentProps = {
  title: string;
  subtitle?: string;
  /** The one main action, last. */
  footer?: ReactNode;
  children?: ReactNode;
};

/** The inside of every sheet: a title, one line, the content, and its action. */
export function SheetContent({ title, subtitle, footer, children }: SheetContentProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: Math.max(Spacing.xxxl, insets.bottom + Spacing.lg) },
      ]}
      keyboardShouldPersistTaps="handled"
      nestedScrollEnabled>
      <View style={styles.header}>
        <ThemedText type="largeTitle" accessibilityRole="header" maxFontSizeMultiplier={1.4}>
          {title}
        </ThemedText>
        {subtitle ? (
          <ThemedText type="body" themeColor="textSecondary" style={styles.subtitle}>
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
      {children}
      {footer}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    width: '100%',
    maxWidth: Layout.maxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Layout.screenPadding,
    paddingTop: Spacing.huge,
    gap: Spacing.xxxl,
  },
  header: {
    gap: Spacing.sm,
  },
  subtitle: {
    lineHeight: 24,
  },
});
