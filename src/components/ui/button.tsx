import { Pressable, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { Icon, type IconName } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ButtonProps = {
  label: string;
  onPress: () => void;
  /**
   * `primary` is the screen's one main action; `secondary` is a soft choice among equals;
   * `soft` is a small pill beside something ("Edit"); `plain` is a quiet text button.
   */
  variant?: 'primary' | 'secondary' | 'soft' | 'plain';
  disabled?: boolean;
  /** Optional leading icon, used by `secondary` buttons. */
  icon?: IconName;
  /** Screen-reader label when the visible label needs more context. */
  accessibilityLabel?: string;
  accessibilityHint?: string;
};

const PRESS_SPRING = { damping: 18, stiffness: 220 };

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled,
  icon,
  accessibilityLabel,
  accessibilityHint,
}: ButtonProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const isPrimary = variant === 'primary';
  const isSoft = variant === 'secondary' || variant === 'soft';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      // With reduced motion a press dims instead of shrinking.
      style={({ pressed }) => pressed && reduceMotion && styles.pressed}
      onPressIn={() => {
        if (!reduceMotion) scale.set(withSpring(0.97, PRESS_SPRING));
      }}
      onPressOut={() => {
        if (!reduceMotion) scale.set(withSpring(1, PRESS_SPRING));
      }}>
      <Animated.View
        style={[
          variant === 'plain' ? styles.plain : variant === 'soft' ? styles.soft : styles.primary,
          isPrimary && { backgroundColor: theme.accent },
          isSoft && { backgroundColor: theme.surfaceMuted },
          disabled && styles.disabled,
          animatedStyle,
        ]}>
        {icon ? <Icon name={icon} size={20} color="text" /> : null}
        <ThemedText
          type={variant === 'soft' ? 'pill' : variant === 'plain' ? 'headline' : 'button'}
          style={[styles.label, { color: isPrimary ? theme.onAccent : theme.text }]}>
          {label}
        </ThemedText>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  primary: {
    minHeight: 58,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.xxl,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  soft: {
    minHeight: 48,
    borderRadius: Radius.full,
    paddingHorizontal: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    textAlign: 'center',
  },
  plain: {
    minHeight: 48,
    paddingHorizontal: Spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
  disabled: {
    opacity: 0.4,
  },
});
