import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
} from 'react-native-reanimated';

import { Face } from '@/components/face/face';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { usePreferences } from '@/context/preferences';
import { useTheme } from '@/hooks/use-theme';

type FaceGreetingProps = {
  done: number;
  total: number;
};

/** Late evening and night: the face gets sleepy. It reacts to the time, never to misses. */
function isNight(date: Date): boolean {
  const hour = date.getHours();
  return hour >= 22 || hour < 5;
}

function messageFor(done: number, total: number, night: boolean): string {
  if (total === 0) return 'Nothing planned today. Enjoy the quiet.';
  if (done === total) return night ? 'All done for today. Sleep well.' : 'All done for today. Time to rest.';
  if (done === 0) return night ? 'A quiet evening. Tiny counts too.' : 'One small step is plenty.';
  return `${done} done today.`;
}

/**
 * The face with a short, encouraging note about today's progress. When a habit is done
 * the face gives one small, soft hop (skipped with reduced motion).
 */
export function FaceGreeting({ done, total }: FaceGreetingProps) {
  const theme = useTheme();
  const { bearCommentsOn } = usePreferences();
  const night = isNight(new Date());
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
          <Face size={104} mood={night ? 'asleep' : 'awake'} />
        </Animated.View>
      </View>
      {bearCommentsOn ? (
        <View style={styles.text}>
          <ThemedText type="headline">{messageFor(done, total, night)}</ThemedText>
          {done < total ? (
            <ThemedText type="subhead" themeColor="textSecondary">
              Tap when it&apos;s done. Hold for the tiny version.
            </ThemedText>
          ) : null}
        </View>
      ) : null}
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
