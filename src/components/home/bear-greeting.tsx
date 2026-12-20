import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
} from 'react-native-reanimated';

import { Bear } from '@/components/bear/bear';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type BearGreetingProps = {
  done: number;
  total: number;
};

function messageFor(done: number, total: number): string {
  if (total === 0) return 'Nothing planned today. Enjoy the quiet.';
  if (done === 0) return 'One small step is all it takes.';
  if (done === total) return 'All done for today. Time to rest.';
  return `Nice, that's ${done} of ${total} today.`;
}

/**
 * The bear with a short, encouraging note about today's progress. When a habit is done
 * the bear gives one small, soft hop (skipped with reduced motion).
 */
export function BearGreeting({ done, total }: BearGreetingProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const lift = useSharedValue(0);
  const previous = useRef(done);

  useEffect(() => {
    if (done > previous.current && !reduceMotion) {
      lift.set(
        withSequence(
          withSpring(1, { damping: 12, stiffness: 160 }),
          withSpring(0, { damping: 16, stiffness: 120 })
        )
      );
    }
    previous.current = done;
  }, [done, reduceMotion, lift]);

  const hop = useAnimatedStyle(() => ({
    transform: [{ translateY: lift.get() * -8 }, { scale: 1 + lift.get() * 0.05 }],
  }));

  return (
    <View style={styles.container}>
      <View style={[styles.halo, { backgroundColor: theme.accentSoft }]}>
        <Animated.View style={hop}>
          <Bear size={104} />
        </Animated.View>
      </View>
      <View style={styles.text}>
        <ThemedText type="headline">{messageFor(done, total)}</ThemedText>
        {done < total ? (
          <ThemedText type="subhead" themeColor="textSecondary">
            Tap a habit when you&apos;ve done it.
          </ThemedText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xl,
  },
  halo: {
    width: 128,
    height: 128,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    gap: Spacing.xs,
  },
});
