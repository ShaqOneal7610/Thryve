import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { CloseGlyph } from '@/components/ui/glyphs';
import { IconButton } from '@/components/ui/icon-button';
import { Layout, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type SheetContentProps = {
  title: string;
  subtitle?: string;
  /** Shows an X at the top. Leave it out when another button already closes the sheet. */
  onClose?: () => void;
  /** The one main action, last. */
  footer?: ReactNode;
  children?: ReactNode;
};

/** The inside of every sheet: a title, one line, the content, and its action. */
export function SheetContent({ title, subtitle, onClose, footer, children }: SheetContentProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      onAccessibilityEscape={onClose}
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[
        styles.content,
        onClose && styles.withClose,
        { paddingBottom: Math.max(Spacing.xxxl, insets.bottom + Spacing.lg) },
      ]}
      keyboardShouldPersistTaps="handled"
      nestedScrollEnabled>
      <View style={styles.header}>
        {onClose ? (
          <IconButton label="Close" onPress={onClose} style={styles.close}>
            <CloseGlyph color={theme.text} />
          </IconButton>
        ) : null}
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
  withClose: {
    paddingTop: Spacing.xl,
  },
  // The X itself lines up with the text; the target around it is 48 px.
  close: {
    marginLeft: -14,
  },
  header: {
    gap: Spacing.sm,
  },
  subtitle: {
    lineHeight: 24,
  },
});
