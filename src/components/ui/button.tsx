import { Pressable, StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ButtonProps = {
  label: string;
  onPress: () => void;
  /** `primary` is the screen's one main action; `plain` is a quiet text button. */
  variant?: 'primary' | 'plain';
  disabled?: boolean;
};

const PRESS_SPRING = { damping: 18, stiffness: 220 };

export function Button({ label, onPress, variant = 'primary', disabled }: ButtonProps) {
  const theme = useTheme();
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const isPrimary = variant === 'primary';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => scale.set(withSpring(0.97, PRESS_SPRING))}
      onPressOut={() => scale.set(withSpring(1, PRESS_SPRING))}>
      <Animated.View
        style={[
          isPrimary ? styles.primary : styles.plain,
          isPrimary && { backgroundColor: theme.accent },
          disabled && styles.disabled,
          animatedStyle,
        ]}>
        <ThemedText
          type="headline"
          style={{ color: isPrimary ? theme.onAccent : theme.accentText }}>
          {label}
        </ThemedText>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  primary: {
    minHeight: 54,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.xxl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plain: {
    minHeight: 44,
    paddingHorizontal: Spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: {
    opacity: 0.4,
  },
});
