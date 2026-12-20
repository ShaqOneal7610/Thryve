import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { CountdownRing } from '@/components/meditation/countdown-ring';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Spacing } from '@/constants/theme';
import { useCountdown } from '@/hooks/use-countdown';
import { formatCountdown } from '@/utils/date';

const DURATIONS = [1, 3, 5, 10] as const;
type Minutes = (typeof DURATIONS)[number];

const STATUS_LINE = {
  idle: 'Ready when you are',
  running: 'Breathe in, breathe out',
  paused: 'Paused',
  done: 'Session complete',
} as const;

export default function MeditateScreen() {
  const [minutes, setMinutes] = useState<Minutes>(3);
  const durationMs = minutes * 60_000;
  const { status, remainingMs, start, pause, reset } = useCountdown(durationMs);

  const primary =
    status === 'running'
      ? { label: 'Pause', onPress: pause }
      : status === 'paused'
        ? { label: 'Resume', onPress: start }
        : status === 'done'
          ? { label: 'Start again', onPress: start }
          : { label: 'Start', onPress: start };

  return (
    <Screen title="Meditate" subtitle="Find a quiet moment, just for you.">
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

      <View style={styles.actions}>
        <Button label={primary.label} onPress={primary.onPress} />
        {status === 'paused' ? <Button label="Reset" variant="plain" onPress={reset} /> : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  ringWrap: {
    alignItems: 'center',
    marginTop: Spacing.huge,
    marginBottom: Spacing.huge,
  },
  actions: {
    gap: Spacing.xs,
  },
});
