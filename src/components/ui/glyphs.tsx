import semiBold from 'expo-symbols/androidWeights/semiBold';
import { StyleSheet, View } from 'react-native';

import { Icon, type IconName } from '@/components/ui/icon';
import type { ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/**
 * The few icons in the design pictures, by what they do. Plus and minus are `<Icon>`s at the
 * pictures' weight. No platform symbol has the shape of the others, so those are drawn here
 * from the pictures' own measurements.
 */

type GlyphProps = { color: ThemeColor; size?: number };

const WEIGHT = { ios: 'semibold', android: semiBold } as const;

/**
 * An SF Symbol fills its box and a Material one has air around it, so on iPhone the box is
 * smaller to draw the same size.
 */
const IOS_FILL = 0.72;
const glyph = (name: IconName, size: number) =>
  function Glyph({ color, size: own = size }: GlyphProps) {
    const box = process.env.EXPO_OS === 'ios' ? own * IOS_FILL : own;
    return <Icon name={name} color={color} size={box} weight={WEIGHT} />;
  };

export const PlusGlyph = glyph({ ios: 'plus', android: 'add', web: 'add' }, 28);
/** Days a week, more and fewer. */
export const MoreGlyph = glyph({ ios: 'plus', android: 'add', web: 'add' }, 24);
export const LessGlyph = glyph({ ios: 'minus', android: 'remove', web: 'remove' }, 24);

type Line = readonly [x1: number, y1: number, x2: number, y2: number];

/** Straight, round-ended strokes in a square box, scaled to `size`. */
function Strokes({
  lines,
  box,
  size = box,
  width,
  color,
}: GlyphProps & { lines: readonly Line[]; box: number; width: number }) {
  const theme = useTheme();
  const k = size / box;
  const height = width * k;
  return (
    <View style={{ width: size, height: size }}>
      {lines.map(([x1, y1, x2, y2], index) => {
        const length = Math.hypot(x2 - x1, y2 - y1) * k + height;
        return (
          <View
            key={index}
            style={[
              styles.stroke,
              {
                width: length,
                height,
                borderRadius: height / 2,
                backgroundColor: theme[color],
                transform: [
                  { translateX: ((x1 + x2) / 2) * k - length / 2 },
                  { translateY: ((y1 + y2) / 2) * k - height / 2 },
                  { rotate: `${Math.atan2(y2 - y1, x2 - x1)}rad` },
                ],
              },
            ]}
          />
        );
      })}
    </View>
  );
}

const CLOSE: Line[] = [[3, 3, 17, 17], [17, 3, 3, 17]];
export const CloseGlyph = (props: GlyphProps) => (
  <Strokes {...props} lines={CLOSE} box={20} width={2.5} />
);

const BACK: Line[] = [[15, 4, 7, 12], [7, 12, 15, 20]];
export const BackGlyph = (props: GlyphProps) => (
  <Strokes {...props} lines={BACK} box={24} width={2.5} />
);

const FORWARD: Line[] = [[9, 4, 17, 12], [17, 12, 9, 20]];
export const ForwardGlyph = (props: GlyphProps) => (
  <Strokes {...props} lines={FORWARD} box={24} width={2.5} />
);

const ROOF: Line[] = [[4, 11.5, 13, 4], [13, 4, 22, 11.5]];

/** The little house: a solid roof and body. */
export function HomeGlyph({ color }: Pick<GlyphProps, 'color'>) {
  const theme = useTheme();
  return (
    <View>
      <View style={[styles.roof, { borderBottomColor: theme[color] }]} />
      <Strokes lines={ROOF} box={26} width={2} color={color} />
      <View style={[styles.walls, { backgroundColor: theme[color] }]} />
    </View>
  );
}

const SLIDERS: Line[] = [[3, 8, 14, 8], [20, 8, 23, 8], [3, 18, 6, 18], [12, 18, 23, 18]];

/** Two sliders. */
export function SettingsGlyph({ color }: Pick<GlyphProps, 'color'>) {
  const borderColor = useTheme()[color];
  return (
    <View>
      <Strokes lines={SLIDERS} box={26} width={2} color={color} />
      <View style={[styles.knob, { left: 13, top: 4, borderColor }]} />
      <View style={[styles.knob, { left: 5, top: 14, borderColor }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  stroke: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  roof: {
    position: 'absolute',
    left: 4,
    top: 4,
    width: 0,
    height: 0,
    borderLeftWidth: 9,
    borderRightWidth: 9,
    borderBottomWidth: 7.6,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
  walls: {
    position: 'absolute',
    left: 3,
    top: 10.6,
    width: 20,
    height: 12.4,
    borderRadius: 1,
  },
  knob: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 2,
  },
});
