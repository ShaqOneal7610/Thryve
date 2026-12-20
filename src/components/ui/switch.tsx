import { Switch as NativeSwitch } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

export type SwitchProps = {
  value: boolean;
  onValueChange: (value: boolean) => void;
  accessibilityLabel?: string;
};

/** iOS and web switch, coloured from the active palette. Android uses @expo/ui. */
export function Switch({ value, onValueChange, accessibilityLabel }: SwitchProps) {
  const theme = useTheme();

  return (
    <NativeSwitch
      value={value}
      onValueChange={onValueChange}
      accessibilityLabel={accessibilityLabel}
      trackColor={{ true: theme.accent, false: theme.surfaceMuted }}
    />
  );
}
