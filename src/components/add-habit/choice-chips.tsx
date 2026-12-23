import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ChoiceChipsProps = {
  /** What the chips answer, for screen readers. */
  label: string;
  choices: string[];
  selected: number;
  onSelect: (index: number) => void;
};

/** A few one-tap answers. The chosen one is filled with the text colour. */
export function ChoiceChips({ label, choices, selected, onSelect }: ChoiceChipsProps) {
  const theme = useTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.chips}>
      {choices.map((choice, index) => {
        const on = index === selected;
        return (
          <Pressable
            key={choice}
            accessibilityRole="radio"
            aria-checked={on}
            onPress={() => onSelect(index)}
            style={({ pressed }) => [
              styles.chip,
              { backgroundColor: on ? theme.text : theme.surfaceMuted },
              pressed && styles.pressed,
            ]}>
            <ThemedText type="chip" themeColor={on ? 'background' : 'text'}>
              {choice}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  chip: {
    minHeight: 48,
    borderRadius: Radius.full,
    paddingHorizontal: 18,
    paddingVertical: Spacing.sm,
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
});
