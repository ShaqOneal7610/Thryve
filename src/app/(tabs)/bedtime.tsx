import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Bear } from '@/components/bear/bear';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { GroupedList, ListRow } from '@/components/ui/list-row';
import { Section } from '@/components/ui/section';
import { Screen } from '@/components/ui/screen';
import { Radius, Spacing } from '@/constants/theme';
import {
  sleepGoalHours,
  sleepTips,
  suggestedBedtimeMinutes,
  wakeTimeMinutes,
  windDownMinutes,
} from '@/data/sleep';
import { useTheme } from '@/hooks/use-theme';
import { formatClockTime } from '@/utils/date';

export default function BedtimeScreen() {
  const theme = useTheme();
  const [windingDown, setWindingDown] = useState(false);
  const bedtime = suggestedBedtimeMinutes();

  return (
    <Screen title="Wind down" subtitle="A gentle end to the day.">
      <Card style={styles.hero}>
        <View style={styles.heroTop}>
          <View style={styles.heroText}>
            <ThemedText type="subhead" themeColor="textSecondary">
              Suggested bedtime
            </ThemedText>
            <ThemedText type="largeTitle">{formatClockTime(bedtime)}</ThemedText>
          </View>
          <View style={[styles.halo, { backgroundColor: theme.accentSoft }]}>
            <Bear size={72} mood="sleepy" />
          </View>
        </View>
        <ThemedText type="footnote" themeColor="textSecondary" style={styles.heroNote}>
          {`For ${sleepGoalHours} hours of sleep before your ${formatClockTime(wakeTimeMinutes)} alarm. Start winding down at ${formatClockTime(bedtime - windDownMinutes)}.`}
        </ThemedText>
      </Card>

      <View style={styles.action}>
        <Button
          label={windingDown ? 'Stop winding down' : 'Start winding down'}
          onPress={() => setWindingDown((value) => !value)}
        />
        {windingDown ? (
          <Animated.View entering={FadeIn.duration(400)}>
            <ThemedText type="footnote" themeColor="textSecondary" style={styles.actionNote}>
              {`Lights low, phone away. Sleep well at ${formatClockTime(bedtime)}.`}
            </ThemedText>
          </Animated.View>
        ) : null}
      </View>

      <Section title="Tonight’s tips">
        <GroupedList>
          {sleepTips.map((tip) => (
            <ListRow key={tip.id} icon={tip.icon} title={tip.title} detail={tip.detail} />
          ))}
        </GroupedList>
      </Section>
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroNote: {
    marginTop: Spacing.lg,
  },
  action: {
    marginTop: Spacing.xxl,
  },
  actionNote: {
    textAlign: 'center',
    marginTop: Spacing.md,
  },
});
