import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { Radius, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const PLACEHOLDER = '3 slow breaths';

type TinyVersionCardProps = {
  value: string;
  onChange: (value: string) => void;
};

/** "On rough days, this counts too": the tiny version, which fills the square fully. */
export function TinyVersionCard({ value, onChange }: TinyVersionCardProps) {
  const theme = useTheme();
  const [editing, setEditing] = useState(false);

  return (
    <Card style={styles.card}>
      <View style={styles.text}>
        <ThemedText type="footnote" themeColor="textSecondary">
          On rough days, this counts too
        </ThemedText>
        {editing ? (
          <TextInput
            value={value}
            onChangeText={onChange}
            placeholder={PLACEHOLDER}
            placeholderTextColor={theme.textTertiary}
            autoFocus
            maxLength={40}
            returnKeyType="done"
            onSubmitEditing={() => setEditing(false)}
            onBlur={() => setEditing(false)}
            accessibilityLabel="Tiny version"
            style={[
              styles.input,
              { color: theme.text, backgroundColor: theme.surfaceMuted },
            ]}
          />
        ) : (
          <ThemedText type="headline" themeColor={value.trim() ? 'text' : 'textTertiary'}>
            {value.trim() || `Like ${PLACEHOLDER}`}
          </ThemedText>
        )}
      </View>
      {editing ? null : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Edit the tiny version"
          hitSlop={8}
          onPress={() => setEditing(true)}
          style={({ pressed }) => [styles.edit, pressed && styles.pressed]}>
          <ThemedText type="callout" themeColor="accentText">
            Edit
          </ThemedText>
        </Pressable>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  text: {
    flex: 1,
    gap: Spacing.xs,
  },
  input: {
    ...Typography.headline,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    minHeight: 44,
  },
  edit: {
    minHeight: 44,
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
});
