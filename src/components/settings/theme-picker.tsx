import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Icon } from '@/components/ui/icon';
import { GroupedList } from '@/components/ui/list-row';
import { Radius, Spacing, ThemeOptions, Themes, type ThemeName } from '@/constants/theme';
import { usePreferences } from '@/context/preferences';

/** Grouped list of the three themes, each with a small preview of its colours. */
export function ThemePicker() {
  const { themeName, setThemeName, colors } = usePreferences();

  return (
    <View accessibilityRole="radiogroup">
      <GroupedList>
        {ThemeOptions.map((option) => {
          const selected = option.name === themeName;
          return (
            <Pressable
              key={option.name}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              accessibilityLabel={`${option.label}. ${option.description}`}
              onPress={() => setThemeName(option.name)}
              style={({ pressed }) => [
                styles.row,
                pressed && { backgroundColor: colors.surfaceMuted },
              ]}>
              <ThemeSwatch name={option.name} />
              <View style={styles.text}>
                <ThemedText type="callout">{option.label}</ThemedText>
                <ThemedText type="footnote" themeColor="textTertiary">
                  {option.description}
                </ThemedText>
              </View>
              {selected ? (
                <Icon name={{ ios: 'checkmark', android: 'check', web: 'check' }} size={20} />
              ) : null}
            </Pressable>
          );
        })}
      </GroupedList>
    </View>
  );
}

/** A tiny "window" onto a theme: its background, a card, and its accent. */
export function ThemeSwatch({ name }: { name: ThemeName }) {
  const palette = Themes[name];

  return (
    <View
      style={[
        styles.swatch,
        { backgroundColor: palette.background, borderColor: palette.separator },
      ]}>
      <View style={[styles.swatchCard, { backgroundColor: palette.surface }]} />
      <View style={[styles.swatchDot, { backgroundColor: palette.accent }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    minHeight: 64,
  },
  text: {
    flex: 1,
    gap: Spacing.xxs,
  },
  swatch: {
    width: 40,
    height: 40,
    borderRadius: Radius.sm + 2,
    borderWidth: 1,
    padding: 5,
    justifyContent: 'space-between',
  },
  swatchCard: {
    height: 12,
    borderRadius: 3,
  },
  swatchDot: {
    width: 10,
    height: 10,
    borderRadius: Radius.full,
    alignSelf: 'flex-end',
  },
});
