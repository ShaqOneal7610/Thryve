import {
  Host,
  SegmentedButton,
  SingleChoiceSegmentedButtonRow,
  Text,
} from '@expo/ui/jetpack-compose';
import { fillMaxWidth } from '@expo/ui/jetpack-compose/modifiers';
import { StyleSheet } from 'react-native';

import { Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type SegmentedControlProps<T extends string | number> = {
  options: { value: T; label: string; accessibilityLabel?: string }[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
};

/**
 * Android segmented control: Material 3 segmented buttons from @expo/ui, coloured from
 * the active Thryve palette. Same props as the iOS/web version.
 */
export function SegmentedControl<T extends string | number>({
  options,
  value,
  onChange,
  disabled,
}: SegmentedControlProps<T>) {
  const theme = useTheme();
  const colors = {
    activeContainerColor: theme.accentSoft,
    activeContentColor: theme.accentText,
    activeBorderColor: theme.separator,
    inactiveContainerColor: theme.background,
    inactiveContentColor: theme.textSecondary,
    inactiveBorderColor: theme.separator,
    disabledActiveContainerColor: theme.surfaceMuted,
    disabledActiveContentColor: theme.textTertiary,
    disabledActiveBorderColor: theme.separator,
    disabledInactiveContainerColor: theme.background,
    disabledInactiveContentColor: theme.textTertiary,
    disabledInactiveBorderColor: theme.separator,
  };

  return (
    <Host matchContents={{ vertical: true }} style={styles.host}>
      <SingleChoiceSegmentedButtonRow modifiers={[fillMaxWidth()]}>
        {options.map((option) => (
          <SegmentedButton
            key={String(option.value)}
            selected={option.value === value}
            enabled={!disabled}
            colors={colors}
            onClick={() => onChange(option.value)}>
            <SegmentedButton.Label>
              <Text style={{ fontSize: Typography.subhead.fontSize }}>{option.label}</Text>
            </SegmentedButton.Label>
          </SegmentedButton>
        ))}
      </SingleChoiceSegmentedButtonRow>
    </Host>
  );
}

const styles = StyleSheet.create({
  host: {
    width: '100%',
  },
});
