import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { BreathingSession } from '@/components/meditation/breathing-session';
import { CountdownRing } from '@/components/meditation/countdown-ring';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Spacing } from '@/constants/theme';
import { usePreferences } from '@/context/preferences';
import { meditateDefaults } from '@/data/quiz';
import { useCountdown } from '@/hooks/use-countdown';
import { closeScreen } from '@/utils/close-screen';
import { formatCountdown } from '@/utils/date';
import { gentleFinish } from '@/utils/haptics';

type Mode = 'timer' | 'breathing';

const DURATIONS = [1, 3, 5, 10] as const;
type Minutes = (typeof DURATIONS)[number];

const STATUS_LINE = {
  idle: 'Ready when you are',
  running: 'Breathe in, breathe out',
  paused: 'Paused',
  done: 'Session complete',
} as const;

export default function MeditateScreen() {
  const params = useLocalSearchParams<{ mode?: string; request?: string }>();
  const { quizAnswers } = usePreferences();
  // Without a request, open on what suits the person's goals (breathing for "Feeling calmer").
  const defaults = meditateDefaults(quizAnswers);
  const requested: Mode = params.mode === 'breathing' ? 'breathing' : params.mode ? 'timer' : defaults.mode;
  const [mode, setMode] = useState<Mode>(requested);

  // Opening Meditate with ?mode=breathing (e.g. from a check-in suggestion) switches mode,
  // adjusting state during render rather than in an effect.
  // `request` changes on every visit, so asking twice still switches.
  const [trackedRequest, setTrackedRequest] = useState(params.request);
  if (trackedRequest !== params.request) {
    setTrackedRequest(params.request);
    if (params.mode) setMode(requested);
  }

  return (
    <Screen title="Meditate">
      <SegmentedControl
        options={[
          { value: 'timer', label: 'Timer' },
          { value: 'breathing', label: 'Breathing reset' },
        ]}
        value={mode}
        onChange={setMode}
      />
      {mode === 'timer' ? <TimerSession initial={defaults.minutes} /> : <BreathingSession onDone={closeScreen} />}
    </Screen>
  );
}

/** The timer starts at the time the person said they have each day. */
function TimerSession({ initial }: { initial: Minutes }) {
  const [minutes, setMinutes] = useState<Minutes>(initial);
  const durationMs = minutes * 60_000;
  const { status, remainingMs, start, pause, reset } = useCountdown(durationMs);

  useEffect(() => {
    if (status === 'done') gentleFinish();
  }, [status]);

  const primary =
    status === 'running'
      ? { label: 'Pause', onPress: pause }
      : status === 'paused'
        ? { label: 'Resume', onPress: start }
        : status === 'done'
          ? { label: 'Start again', onPress: start }
          : { label: 'Start', onPress: start };

  return (
    // The ring leads; how long sits right above Start, where the thumb already is.
    <View style={styles.session}>
      <View style={styles.ringWrap}>
        <CountdownRing progress={remainingMs / durationMs}>
          <ThemedText
            type="timer"
            accessibilityRole="timer"
            accessibilityLabel={`${formatCountdown(remainingMs / 1000)} remaining`}>
            {formatCountdown(remainingMs / 1000)}
          </ThemedText>
          <ThemedText type="subhead" themeColor="textSecondary">
            {STATUS_LINE[status]}
          </ThemedText>
        </CountdownRing>
      </View>

      <SegmentedControl
        options={DURATIONS.map((value) => ({
          value,
          label: `${value} min`,
          accessibilityLabel: `${value} minute${value === 1 ? '' : 's'}`,
        }))}
        value={minutes}
        onChange={setMinutes}
        disabled={status === 'running' || status === 'paused'}
      />

      <View style={styles.actions}>
        <Button label={primary.label} onPress={primary.onPress} />
        {status === 'paused' ? <Button label="Reset" variant="plain" onPress={reset} /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  session: {
    gap: Spacing.lg,
  },
  ringWrap: {
    alignItems: 'center',
    marginTop: Spacing.xxxl,
    marginBottom: Spacing.xxl,
  },
  actions: {
    gap: Spacing.xs,
  },
});
