import type { ComponentProps } from 'react';
import { Text } from 'react-native';

import { Typography, type ThemeColor, type TypographyVariant } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ThemedTextProps = ComponentProps<typeof Text> & {
  /** Text style from `Typography`. */
  type?: TypographyVariant;
  /** Palette color for the text. Defaults to `text`. */
  themeColor?: ThemeColor;
};

export function ThemedText({ style, type = 'body', themeColor = 'text', ...rest }: ThemedTextProps) {
  const theme = useTheme();

  return <Text style={[{ color: theme[themeColor] }, Typography[type], style]} {...rest} />;
}
