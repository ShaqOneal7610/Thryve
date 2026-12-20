import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { Bear } from '@/components/bear/bear';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { GroupedList, ListRow } from '@/components/ui/list-row';
import { Screen } from '@/components/ui/screen';
import { Section } from '@/components/ui/section';
import { TimePickerSheet } from '@/components/ui/time-picker-sheet';
import { Radius, Spacing } from '@/constants/theme';
import { usePreferences } from '@/context/preferences';
import { pickerStartMinutes, windDownMinutes, windDownSteps } from '@/data/sleep';
import { useTheme } from '@/hooks/use-theme';
import { formatClockTime } from '@/utils/date';

/** Index into `windDownSteps` while winding down; null when not started. */
type Progress = number | null;

export default function BedtimeScreen() {
  const theme = useTheme();
  const { bedtime, setBedtime } = usePreferences();
  const [picking, setPicking] = useState(false);
  const [step, setStep] = useState<Progress>(null);

  const current = step === null ? null : windDownSteps[step];
  const sleepy = !!current?.sleepy;
  const isLast = step === windDownSteps.length - 1;

  return (
    <Screen title="Wind down" subtitle="A gentle end to the day.">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={bedtime === null ? 'Choose your bedtime' : `Bedtime ${formatClockTime(bedtime)}. Change`}
        onPress={() => setPicking(true)}>
        <Card style={styles.hero}>
          <View style={styles.heroTop}>
            <View style={styles.heroText}>
              <ThemedText type="subhead" themeColor="textSecondary">
                Your bedtime
              </ThemedText>
              {bedtime === null ? (
                <ThemedText type="title" themeColor="textTertiary">
                  Not set yet
                </ThemedText>
              ) : (
                <ThemedText type="largeTitle">{formatClockTime(bedtime)}</ThemedText>
              )}
            </View>
            <View style={[styles.halo, { backgroundColor: theme.accentSoft }]}>
              {/* The bear turns sleepy at "Phone down", with a slow crossfade. */}
              <Animated.View
                key={sleepy ? 'sleepy' : 'awake'}
                entering={FadeIn.duration(900)}
                exiting={FadeOut.duration(900)}
                style={styles.bear}>
                <Bear size={72} mood={sleepy ? 'sleepy' : 'happy'} breathe={!sleepy} />
              </Animated.View>
            </View>
          </View>
          <View style={styles.heroFoot}>
            <ThemedText type="footnote" themeColor="textSecondary" style={styles.flex}>
              {bedtime === null
                ? 'Pick a time that suits you.'
                : `Wind-down starts at ${formatClockTime(bedtime - windDownMinutes)}.`}
            </ThemedText>
            <ThemedText type="footnote" themeColor="accentText">
              {bedtime === null ? 'Choose' : 'Change'}
            </ThemedText>
          </View>
        </Card>
      </Pressable>

      {current && step !== null ? (
        <Animated.View key={current.id} entering={FadeIn.duration(500)}>
          <Card style={styles.stepCard}>
            <ThemedText type="footnote" themeColor="textTertiary">
              Step {step + 1} of {windDownSteps.length}
            </ThemedText>
            <View style={styles.stepRow}>
              <Icon name={current.icon} size={28} />
              <ThemedText type="title" style={styles.flex}>
                {current.title}
              </ThemedText>
            </View>
            <ThemedText type="subhead" themeColor="textSecondary">
              {current.detail}
            </ThemedText>
          </Card>
        </Animated.View>
      ) : null}

      <View style={styles.action}>
        {bedtime === null ? (
          <Button label="Choose your bedtime" onPress={() => setPicking(true)} />
        ) : step === null ? (
          <Button label="Start winding down" onPress={() => setStep(0)} />
        ) : (
          <>
            <Button
              label={isLast ? 'Goodnight' : 'Next'}
              onPress={() => setStep(isLast ? null : step + 1)}
            />
            <Button label="Stop winding down" variant="plain" onPress={() => setStep(null)} />
          </>
        )}
      </View>

      {step === null ? (
        <Section title="Your wind-down">
          <GroupedList>
            {windDownSteps.map((item) => (
              <ListRow key={item.id} icon={item.icon} title={item.title} detail={item.detail} />
            ))}
          </GroupedList>
        </Section>
      ) : null}

      <TimePickerSheet
        visible={picking}
        title="Your bedtime"
        initialMinutes={bedtime ?? pickerStartMinutes}
        confirmLabel="Set bedtime"
        onConfirm={setBedtime}
        onClose={() => setPicking(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    padding: Spacing.xl,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroText: {
    gap: Spacing.xs,
  },
  halo: {
    width: 92,
    height: 92,
    borderRadius: Radius.full,
  },
  bear: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginTop: Spacing.lg,
  },
  flex: {
    flex: 1,
  },
  action: {
    marginTop: Spacing.xxl,
    gap: Spacing.xs,
  },
  stepCard: {
    marginTop: Spacing.xl,
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
});
