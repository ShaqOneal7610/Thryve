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
   * `primary` is the screen's one main action; `secondary` is an outlined choice among
   * equals (e.g. sign-in options); `plain` is a quiet text button.
   */
  variant?: 'primary' | 'secondary' | 'plain';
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
  const isSecondary = variant === 'secondary';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => {
        if (!reduceMotion) scale.set(withSpring(0.97, PRESS_SPRING));
      }}
      onPressOut={() => {
        if (!reduceMotion) scale.set(withSpring(1, PRESS_SPRING));
      }}>
      <Animated.View
        style={[
          isPrimary || isSecondary ? styles.primary : styles.plain,
          isPrimary && { backgroundColor: theme.accent },
          isSecondary && [
            styles.secondary,
            { backgroundColor: theme.surface, borderColor: theme.separator },
          ],
          disabled && styles.disabled,
          animatedStyle,
        ]}>
        {icon ? <Icon name={icon} size={20} color="text" /> : null}
        <ThemedText
          type="headline"
          style={{
            color: isPrimary ? theme.onAccent : isSecondary ? theme.text : theme.accentText,
          }}>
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
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  secondary: {
    borderWidth: StyleSheet.hairlineWidth * 2,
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
