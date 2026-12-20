import { Host, Switch as ComposeSwitch } from '@expo/ui/jetpack-compose';

import { useTheme } from '@/hooks/use-theme';

import type { SwitchProps } from './switch';

/**
 * Android: a Material 3 switch from @expo/ui, coloured from the active palette.
 * The Compose switch is announced by TalkBack itself; label it with nearby row text.
 */
export function Switch({ value, onValueChange }: SwitchProps) {
  const theme = useTheme();

  return (
    <Host matchContents>
      <ComposeSwitch
        value={value}
        onCheckedChange={onValueChange}
        colors={{
          checkedThumbColor: theme.onAccent,
          checkedTrackColor: theme.accent,
          checkedBorderColor: theme.accent,
          uncheckedThumbColor: theme.textTertiary,
          uncheckedTrackColor: theme.surfaceMuted,
          uncheckedBorderColor: theme.textTertiary,
        }}
      />
    </Host>
  );
}
