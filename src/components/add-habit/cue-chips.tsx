import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** An everyday moment someone already has. `fill` goes into the "After I" field. */
export type CueChip = {
  label: string;
  fill: string;
  /** The full cue saved with the habit. */
  cue: string;
};

/** Moments written for school and home life. */
export const CUE_CHIPS: CueChip[] = [
  { label: 'After I wake up', fill: 'wake up', cue: 'After I wake up' },
  { label: 'After first class', fill: 'get to my first class', cue: 'After my first class' },
  { label: 'After school', fill: 'get home from school', cue: 'After school' },
  { label: 'After practice', fill: 'finish practice', cue: 'After practice' },
  {
    label: 'Brush teeth at night',
    fill: 'brush my teeth at night',
    cue: 'After I brush my teeth at night',
  },
  { label: 'When I get into bed', fill: 'get into bed', cue: 'When I get into bed' },
  { label: 'After lunch', fill: 'eat lunch', cue: 'After lunch' },
];

type CueChipsProps = {
  selected: CueChip | null;
  onSelect: (chip: CueChip) => void;
};

/** "Pick a moment you already have": one tap fills the cue. */
export function CueChips({ selected, onSelect }: CueChipsProps) {
  const theme = useTheme();

  return (
    <View style={styles.wrap}>
      <ThemedText type="subhead" themeColor="textTertiary">
        Pick a moment you already have
      </ThemedText>
      <View style={styles.chips} accessibilityRole="radiogroup">
        {CUE_CHIPS.map((chip) => {
          const isSelected = selected?.label === chip.label;
          return (
            <Pressable
              key={chip.label}
              accessibilityRole="radio"
              accessibilityState={{ checked: isSelected }}
              onPress={() => onSelect(chip)}
              style={({ pressed }) => [
                styles.chip,
                {
                  backgroundColor: isSelected ? theme.accentSoft : theme.surface,
                  borderColor: isSelected ? theme.accentText : theme.separator,
                },
                pressed && styles.pressed,
              ]}>
              <ThemedText type="subhead" themeColor={isSelected ? 'accentText' : 'text'}>
                {chip.label}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: Spacing.md,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  chip: {
    borderRadius: Radius.full,
    borderWidth: 1,
    paddingHorizontal: Spacing.lg,
    minHeight: 44,
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
});
