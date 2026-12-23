import semiBold from 'expo-symbols/androidWeights/semiBold';
import { StyleSheet, View } from 'react-native';

import { Icon, type IconName } from '@/components/ui/icon';
import type { ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/**
 * The few icons in the design pictures, by what they do. They are `<Icon>`s at the pictures'
 * weight: SF Symbols on iPhone, Material Symbols on Android and web.
 */

type GlyphProps = { color: ThemeColor; size?: number };

const WEIGHT = { ios: 'semibold', android: semiBold } as const;

/**
 * An SF Symbol fills its box and a Material one has air around it, so on iPhone the box is
 * smaller to draw the same size.
 */
const glyph = (name: IconName, size: number, iosFill = 0.72) =>
  function Glyph({ color, size: own = size }: GlyphProps) {
    const box = process.env.EXPO_OS === 'ios' ? own * iosFill : own;
    return <Icon name={name} color={color} size={box} weight={WEIGHT} />;
  };

export const PlusGlyph = glyph({ ios: 'plus', android: 'add', web: 'add' }, 28);
/** Days a week, more and fewer. */
export const MoreGlyph = glyph({ ios: 'plus', android: 'add', web: 'add' }, 24);
export const LessGlyph = glyph({ ios: 'minus', android: 'remove', web: 'remove' }, 24);
export const CloseGlyph = glyph({ ios: 'xmark', android: 'close', web: 'close' }, 24);
export const BackGlyph = glyph(
  { ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' },
  32,
  0.58
);
export const ForwardGlyph = glyph(
  { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  32,
  0.58
);
const Home = glyph({ ios: 'house.fill', android: 'home', web: 'home' }, 26, 0.9);

/** The house is solid in the pictures. The Material one is an outline, so it gets filled in. */
export function HomeGlyph({ color }: GlyphProps) {
  const theme = useTheme();
  if (process.env.EXPO_OS === 'ios') return <Home color={color} />;
  return (
    <View>
      <Home color={color} />
      <View style={[styles.roof, { borderBottomColor: theme[color] }]} />
      <View style={[styles.walls, { backgroundColor: theme[color] }]} />
    </View>
  );
}

export const SettingsGlyph = glyph(
  { ios: 'slider.horizontal.3', android: 'page_info', web: 'page_info' },
  26,
  0.9
);

const styles = StyleSheet.create({
  roof: {
    position: 'absolute',
    left: 4.5,
    top: 4.5,
    width: 0,
    height: 0,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderBottomWidth: 6,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
  walls: {
    position: 'absolute',
    left: 4.5,
    top: 10,
    width: 16,
    height: 13.3,
  },
});
