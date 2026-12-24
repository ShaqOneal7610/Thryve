import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { BreathingCircle } from '@/components/meditation/breathing-circle';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Spacing } from '@/constants/theme';
import {
  BREATH_CYCLE_MS,
  breathAt,
  BREATHING_MINUTES,
  breathsFor,
  type BreathingMinutes,
} from '@/data/breathing';
import { useCountdown } from '@/hooks/use-countdown';
import { useHabits } from '@/context/habits';
import { toDayKey } from '@/utils/date';
import { gentleFinish } from '@/utils/haptics';

/** Breathing reset: a guided cyclic-sighing session of 1 or 5 minutes. */
export function BreathingSession({ onDone }: { onDone: () => void }) {
  const [minutes, setMinutes] = useState<BreathingMinutes>(1);
  const breaths = breathsFor(minutes);
  const durationMs = breaths * BREATH_CYCLE_MS;
  const { status, remainingMs, start, reset } = useCountdown(durationMs);
  const running = status === 'running';

  const { markDone, isActive } = useHabits();
  const handled = useRef(false);

  // A finished reset counts as a win for the breathing habit, if it's one of theirs.
  useEffect(() => {
    if (status !== 'done') {
      handled.current = false;
      return;
    }
    if (handled.current) return;
    handled.current = true;
    gentleFinish();
    if (isActive('breathing')) markDone(toDayKey(new Date()), 'breathing');
  }, [status, isActive, markDone]);

  const { breath, phase } = breathAt(durationMs - remainingMs);
  const ticks = isActive('breathing');

  // Android and web read the live region below; iPhone has none.
  const finish = `That’s ${breaths} breaths. Take a moment before you move on.`;
  const spoken = running ? phase.label : status === 'done' ? finish : null;
  useEffect(() => {
    if (spoken && process.env.EXPO_OS === 'ios') AccessibilityInfo.announceForAccessibility(spoken);
  }, [spoken]);

  return (
    <View style={styles.wrap}>
      <SegmentedControl
        options={BREATHING_MINUTES.map((value) => ({
          value,
          label: `${value} min`,
          accessibilityLabel: `${value} minute${value === 1 ? '' : 's'}`,
        }))}
        value={minutes}
        onChange={setMinutes}
        disabled={running}
        label="How long"
      />

      <ThemedText type="body" themeColor="textSecondary">
        Two breaths in through the nose, the second one short, then a long, slow breath out.
      </ThemedText>

      <View style={styles.circleWrap}>
        <BreathingCircle running={running} done={status === 'done'} />
      </View>

      <View style={styles.status}>
        {/* Always here, so a change inside it is read out. The breath count stays outside. */}
        <View accessibilityLiveRegion="polite">
          {running ? (
            <ThemedText type="title" style={styles.center}>
              {phase.label}
            </ThemedText>
          ) : status === 'done' ? (
            <Animated.View entering={FadeIn.duration(600)}>
              <ThemedText type="title" style={styles.center}>
                That’s {breaths} breaths
              </ThemedText>
              <ThemedText type="subhead" themeColor="textSecondary" style={styles.center}>
                {ticks ? 'Ticked for today. Take a moment.' : 'Take a moment before you move on.'}
              </ThemedText>
            </Animated.View>
          ) : null}
        </View>
        {running ? (
          <ThemedText type="subhead" themeColor="textSecondary" style={styles.center}>
            Breath {Math.min(breath + 1, breaths)} of {breaths}
          </ThemedText>
        ) : status === 'done' ? null : (
          <ThemedText type="footnote" themeColor="textTertiary" style={styles.center}>
            Stop if you feel lightheaded.
          </ThemedText>
        )}
      </View>

      {status === 'done' ? (
        <View style={styles.after}>
          <Button label="Done" onPress={onDone} />
          <Button label="Breathe again" variant="plain" onPress={start} />
        </View>
      ) : (
        <Button label={running ? 'Stop' : 'Start'} onPress={running ? reset : start} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    gap: Spacing.lg,
  },
  circleWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: Spacing.lg,
  },
  status: {
    minHeight: 64,
    justifyContent: 'center',
    gap: Spacing.xs,
    marginBottom: Spacing.lg,
  },
  after: {
    gap: Spacing.xs,
  },
  center: {
    textAlign: 'center',
  },
});
