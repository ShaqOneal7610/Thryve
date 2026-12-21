import { type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Icon, type IconName } from '@/components/ui/icon';
import { Switch } from '@/components/ui/switch';
import { Spacing, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type SettingsRowProps = {
  icon: IconName;
  title: string;
  detail?: string;
  titleColor?: ThemeColor;
  /** Makes the row a button with a chevron. */
  onPress?: () => void;
  accessibilityHint?: string;
  /** Content on the right edge instead of the chevron, e.g. a switch. */
  accessory?: ReactNode;
};

/** One row in a grouped settings list: outline icon, title, quiet detail. */
export function SettingsRow({
  icon,
  title,
  detail,
  titleColor = 'text',
  onPress,
  accessibilityHint,
  accessory,
}: SettingsRowProps) {
  const theme = useTheme();
  const content = (
    <>
      <Icon name={icon} size={22} color="textSecondary" />
      <View style={styles.text}>
        <ThemedText type="callout" themeColor={titleColor}>
          {title}
        </ThemedText>
        {detail ? (
          <ThemedText type="footnote" themeColor="textTertiary">
            {detail}
          </ThemedText>
        ) : null}
      </View>
      {accessory ??
        (onPress ? (
          <Icon
            name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
            size={16}
            color="textTertiary"
          />
        ) : null)}
    </>
  );

  if (!onPress) return <View style={styles.row}>{content}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={detail ? `${title}. ${detail}` : title}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: theme.surfaceMuted }]}>
      {content}
    </Pressable>
  );
}

type SwitchRowProps = {
  icon: IconName;
  title: string;
  detail?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
};

/**
 * A settings row with a switch on the right. The whole row is the switch for touch and
 * screen readers (TalkBack can't read a label off the Android Compose switch), so the
 * switch itself is drawn only.
 */
export function SwitchRow({ icon, title, detail, value, onValueChange }: SwitchRowProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={title}
      accessibilityHint={detail}
      accessibilityState={{ checked: value }}
      onPress={() => onValueChange(!value)}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: theme.surfaceMuted }]}>
      <Icon name={icon} size={22} color="textSecondary" />
      <View style={styles.text}>
        <ThemedText type="callout">{title}</ThemedText>
        {detail ? (
          <ThemedText type="footnote" themeColor="textTertiary">
            {detail}
          </ThemedText>
        ) : null}
      </View>
      <View pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <Switch value={value} onValueChange={onValueChange} />
      </View>
    </Pressable>
  );
}

/** A quiet note under a group. */
export function GroupNote({ children }: { children: ReactNode }) {
  return (
    <ThemedText type="footnote" themeColor="textTertiary" style={styles.note}>
      {children}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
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
  note: {
    paddingHorizontal: Spacing.lg,
  },
});
