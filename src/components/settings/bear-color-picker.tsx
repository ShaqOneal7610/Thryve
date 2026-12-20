import { Pressable, StyleSheet, View } from 'react-native';

import { Bear } from '@/components/bear/bear';
import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { BearColors, Radius, Spacing, type BearColorName } from '@/constants/theme';
import { usePreferences } from '@/context/preferences';

const COLOR_NAMES = Object.keys(BearColors) as BearColorName[];

/** Live bear preview with a row of fur colour swatches. */
export function BearColorPicker() {
  const { bearColor, setBearColor, colors } = usePreferences();

  return (
    <Card style={styles.card}>
      <View style={[styles.halo, { backgroundColor: colors.accentSoft }]}>
        <Bear size={96} />
      </View>

      <View style={styles.swatches} accessibilityRole="radiogroup">
        {COLOR_NAMES.map((name) => {
          const selected = name === bearColor;
          const { fur, label } = BearColors[name];
          return (
            <Pressable
              key={name}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              accessibilityLabel={label}
              onPress={() => setBearColor(name)}
              style={styles.swatchButton}>
              <View
                style={[
                  styles.ring,
                  { borderColor: selected ? colors.accentText : 'transparent' },
                ]}>
                <View
                  style={[styles.swatch, { backgroundColor: fur, borderColor: colors.separator }]}
                />
              </View>
              <ThemedText type="footnote" themeColor={selected ? 'text' : 'textTertiary'}>
                {label}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    paddingVertical: Spacing.xxl,
  },
  halo: {
    width: 120,
    height: 120,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatches: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignSelf: 'stretch',
    marginTop: Spacing.xxl,
  },
  swatchButton: {
    alignItems: 'center',
    gap: Spacing.xs,
    minWidth: 64,
  },
  ring: {
    width: 48,
    height: 48,
    borderRadius: Radius.full,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatch: {
    width: 36,
    height: 36,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
});
