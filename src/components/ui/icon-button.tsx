import type { ReactNode } from 'react';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type IconButtonProps = {
  /** What it does, for screen readers. */
  label: string;
  onPress: () => void;
  disabled?: boolean;
  /** Fills the 48 px circle with the soft button colour. */
  soft?: boolean;
  style?: StyleProp<ViewStyle>;
  /** The glyph. */
  children: ReactNode;
};

/** A 48 px round target around one glyph: Back, Close, plus and minus. */
export function IconButton({ label, onPress, disabled, soft, style, children }: IconButtonProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        soft && { backgroundColor: theme.surfaceMuted },
        (pressed || disabled) && styles.dim,
        style,
      ]}>
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 48,
    height: 48,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dim: {
    opacity: 0.45,
  },
});
