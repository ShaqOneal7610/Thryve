import { type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { Icon, type IconName } from '@/components/ui/icon';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const ICON_SIZE = 22;

/** Inset grouped list: one card with hairline separators between rows. */
export function GroupedList({ children }: { children: ReactNode[] }) {
  const theme = useTheme();

  return (
    <Card style={styles.card}>
      {children.map((child, index) => (
        <View key={index}>
          {index > 0 ? (
            <View style={[styles.separator, { backgroundColor: theme.separator }]} />
          ) : null}
          {child}
        </View>
      ))}
    </Card>
  );
}

type ListRowProps = {
  icon?: IconName;
  title: string;
  detail?: string;
  /** Content on the right edge, e.g. a checkmark. */
  accessory?: ReactNode;
};

/** A static row with an outline icon, title and optional detail line. */
export function ListRow({ icon, title, detail, accessory }: ListRowProps) {
  return (
    <View style={styles.row}>
      {icon ? <Icon name={icon} size={ICON_SIZE} color="textSecondary" /> : null}
      <View style={styles.text}>
        <ThemedText type="callout">{title}</ThemedText>
        {detail ? (
          <ThemedText type="footnote" themeColor="textTertiary">
            {detail}
          </ThemedText>
        ) : null}
      </View>
      {accessory}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 0,
    overflow: 'hidden',
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginLeft: Spacing.lg + ICON_SIZE + Spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    minHeight: 64,
  },
  text: {
    flex: 1,
    gap: Spacing.xxs,
  },
});
