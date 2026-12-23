import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ForwardGlyph } from '@/components/ui/glyphs';
import { Toggle } from '@/components/ui/toggle';
import { Layout, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type PlainRowProps = {
  title: string;
  detail?: string;
  /** Opens something: shows a quiet arrow. */
  onPress?: () => void;
  hint?: string;
  /** Replaces the arrow. */
  trailing?: ReactNode;
  /** At large text, drops what's trailing under the words instead of squeezing them. */
  wraps?: boolean;
};

/** One row on the plain background: a name, a small line, and space. No icon, card or line. */
export function PlainRow({ title, detail, onPress, hint, trailing, wraps }: PlainRowProps) {
  const theme = useTheme();
  const content = (
    <>
      <View style={[styles.text, wraps && styles.wideText]}>
        <ThemedText type="row">{title}</ThemedText>
        {detail ? (
          <ThemedText type="subhead" themeColor="textSecondary">
            {detail}
          </ThemedText>
        ) : null}
      </View>
      {trailing ?? (onPress ? <ForwardGlyph color={theme.textSecondary} size={18} /> : null)}
    </>
  );
  if (!onPress) return <View style={[styles.row, wraps && styles.wrap]}>{content}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={detail ? `${title}. ${detail}` : title}
      accessibilityHint={hint}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      {content}
    </Pressable>
  );
}

type PlainSwitchRowProps = {
  title: string;
  detail?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
};

/** A row with a switch. The whole row is the target. */
export function PlainSwitchRow({ title, detail, value, onValueChange }: PlainSwitchRowProps) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={detail ? `${title}. ${detail}` : title}
      aria-checked={value}
      onPress={() => onValueChange(!value)}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <View style={styles.text}>
        <ThemedText type="row">{title}</ThemedText>
        {detail ? (
          <ThemedText type="subhead" themeColor="textSecondary">
            {detail}
          </ThemedText>
        ) : null}
      </View>
      <Toggle on={value} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.lg,
    minHeight: Layout.rowHeight,
    paddingVertical: Spacing.sm,
  },
  text: {
    flex: 1,
    gap: 3,
  },
  wideText: {
    flexBasis: 190,
  },
  wrap: {
    flexWrap: 'wrap',
  },
  pressed: {
    opacity: 0.6,
  },
});
