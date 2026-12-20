import { SymbolView, type SymbolViewProps } from 'expo-symbols';

import { type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** A platform symbol: SF Symbol on iOS, Material Symbol on Android and web. */
export type IconName = SymbolViewProps['name'];

type IconProps = Omit<SymbolViewProps, 'name' | 'tintColor'> & {
  name: IconName;
  /** Palette color for the icon. Defaults to `accentText`. */
  color?: ThemeColor;
};

export function Icon({ name, color = 'accentText', size = 22, ...rest }: IconProps) {
  const theme = useTheme();

  return <SymbolView name={name} tintColor={theme[color]} size={size} {...rest} />;
}
