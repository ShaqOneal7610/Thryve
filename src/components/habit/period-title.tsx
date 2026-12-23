import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { BackGlyph, ForwardGlyph } from '@/components/ui/glyphs';
import { IconButton } from '@/components/ui/icon-button';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type PeriodTitleProps = {
  title: string;
  /** "17 days, 4 rests" */
  summary?: string;
  period: number;
  first: number;
  last: number;
  onChange: (period: number) => void;
  /** Names the period either side, for screen readers: "November". */
  nameOf: (period: number) => string;
};

/**
 * The month name, with quiet arrows to the months around it. The arrows are only there when
 * there is somewhere to go. Screen readers can also swipe up and down on the name.
 */
export function PeriodTitle({ title, summary, period, first, last, onChange, nameOf }: PeriodTitleProps) {
  const theme = useTheme();
  const { width, fontScale } = useWindowDimensions();
  const stacked = width < 360 || fontScale > 1.3;
  const earlier = period > first;
  const later = period < last;
  const adjustable = earlier || later;

  return (
    <View style={[styles.row, stacked && styles.stacked]}>
      <View style={styles.name}>
        <View
          accessible
          accessibilityRole={adjustable ? 'adjustable' : 'header'}
          accessibilityLabel={adjustable ? 'Showing' : title}
          // iPhone reads only the value after a swipe up or down, so the name is part of it.
          accessibilityValue={adjustable ? { text: summary ? `${title}, ${summary}` : title } : summary ? { text: summary } : undefined}
          accessibilityActions={
            adjustable
              ? [
                  { name: 'increment', label: 'Later' },
                  { name: 'decrement', label: 'Earlier' },
                ]
              : undefined
          }
          onAccessibilityAction={({ nativeEvent }) => {
            if (nativeEvent.actionName === 'increment' && later) onChange(period + 1);
            if (nativeEvent.actionName === 'decrement' && earlier) onChange(period - 1);
          }}
          style={[styles.title, adjustable && { minWidth: NAME_WIDTH * fontScale }]}>
          <ThemedText type="row">{title}</ThemedText>
        </View>
        {earlier ? (
          <IconButton
            label={`Earlier, ${nameOf(period - 1)}`}
            onPress={() => onChange(period - 1)}
            style={styles.arrow}>
            <BackGlyph color={theme.textQuiet} size={16} />
          </IconButton>
        ) : adjustable ? (
          <View style={styles.arrow} />
        ) : null}
        {later ? (
          <IconButton
            label={`Later, ${nameOf(period + 1)}`}
            onPress={() => onChange(period + 1)}
            style={styles.arrow}>
            <ForwardGlyph color={theme.textQuiet} size={16} />
          </IconButton>
        ) : null}
      </View>
      {summary ? (
        <ThemedText type="subhead" themeColor="textSecondary">
          {summary}
        </ThemedText>
      ) : null}
    </View>
  );
}

/** Wide enough for "September", so the arrows stay put while someone taps through months. */
const NAME_WIDTH = 102;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    columnGap: Spacing.sm,
    minHeight: 25,
  },
  stacked: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    rowGap: Spacing.xs,
  },
  name: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
  },
  title: {
    flexShrink: 1,
  },
  // 48 px to touch, without making the row any taller.
  arrow: {
    width: 48,
    marginVertical: -12,
  },
});
