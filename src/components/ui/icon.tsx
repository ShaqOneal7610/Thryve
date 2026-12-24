import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { Platform, useWindowDimensions } from 'react-native';

import { type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** A platform symbol: SF Symbol on iOS, Material Symbol on Android and web. */
export type IconName = SymbolViewProps['name'];

type IconProps = Omit<SymbolViewProps, 'name' | 'tintColor'> & {
  name: IconName;
  /** Palette color for the icon. Defaults to `accentText`. */
  color?: ThemeColor;
};

export function Icon({ name, color = 'accentText', size = 22, style, ...rest }: IconProps) {
  const theme = useTheme();
  const { fontScale } = useWindowDimensions();

  // On Android the symbol is a font glyph, so large text sizes grow the glyph but not its
  // box and it gets cut off. Undo the text scaling so it draws at `size` inside its box.
  if (Platform.OS === 'android' && fontScale !== 1) {
    return (
      <SymbolView
        name={name}
        tintColor={theme[color]}
        size={size / fontScale}
        style={[{ width: size, height: size }, style]}
        {...rest}
      />
    );
  }

  return <SymbolView name={name} tintColor={theme[color]} size={size} style={style} {...rest} />;
}
