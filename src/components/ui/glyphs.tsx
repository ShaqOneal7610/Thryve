import { StyleSheet, View } from 'react-native';

/**
 * The few icons in the design pictures, drawn from the same measurements: strokes are
 * straight, round-ended bars. Everything else in the app uses `<Icon>`.
 */

type Line = readonly [x1: number, y1: number, x2: number, y2: number];

/** Straight strokes in a square box, scaled to `size`. */
function Strokes({
  lines,
  box,
  size,
  width,
  color,
}: {
  lines: readonly Line[];
  box: number;
  size: number;
  width: number;
  color: string;
}) {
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
                backgroundColor: color,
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

type GlyphProps = { color: string; size?: number };

const PLUS: Line[] = [[12, 4, 12, 20], [4, 12, 20, 12]];
export const PlusGlyph = ({ color, size = 24 }: GlyphProps) => (
  <Strokes lines={PLUS} box={24} size={size} width={2.5} color={color} />
);

/** Days a week, more. */
const MORE: Line[] = [[10, 3, 10, 17], [3, 10, 17, 10]];
export const MoreGlyph = ({ color, size = 20 }: GlyphProps) => (
  <Strokes lines={MORE} box={20} size={size} width={2.5} color={color} />
);

/** Days a week, fewer. */
const LESS: Line[] = [[3, 10, 17, 10]];
export const LessGlyph = ({ color, size = 20 }: GlyphProps) => (
  <Strokes lines={LESS} box={20} size={size} width={2.5} color={color} />
);

const CLOSE: Line[] = [[3, 3, 17, 17], [17, 3, 3, 17]];
export const CloseGlyph = ({ color, size = 20 }: GlyphProps) => (
  <Strokes lines={CLOSE} box={20} size={size} width={2.5} color={color} />
);

const BACK: Line[] = [[15, 4, 7, 12], [7, 12, 15, 20]];
export const BackGlyph = ({ color, size = 24 }: GlyphProps) => (
  <Strokes lines={BACK} box={24} size={size} width={2.5} color={color} />
);

const FORWARD: Line[] = [[9, 4, 17, 12], [17, 12, 9, 20]];
export const ForwardGlyph = ({ color, size = 24 }: GlyphProps) => (
  <Strokes lines={FORWARD} box={24} size={size} width={2.5} color={color} />
);

/** The little house: a solid roof and body. */
export function HomeGlyph({ color }: { color: string; selected: boolean }) {
  return (
    <View style={styles.box}>
      <View style={[styles.roof, { borderBottomColor: color }]} />
      <Strokes lines={ROOF} box={26} size={26} width={2} color={color} />
      <View style={[styles.house, { backgroundColor: color }]} />
    </View>
  );
}
const ROOF: Line[] = [[4, 11.5, 13, 4], [13, 4, 22, 11.5]];

/** Two sliders. */
export function SettingsGlyph({ color }: { color: string; selected: boolean }) {
  return (
    <View style={styles.box}>
      <Strokes lines={SLIDERS} box={26} size={26} width={2} color={color} />
      <View style={[styles.knob, { left: 13, top: 4, borderColor: color }]} />
      <View style={[styles.knob, { left: 5, top: 14, borderColor: color }]} />
    </View>
  );
}
const SLIDERS: Line[] = [[3, 8, 14, 8], [20, 8, 23, 8], [3, 18, 6, 18], [12, 18, 23, 18]];

const styles = StyleSheet.create({
  stroke: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  box: {
    width: 26,
    height: 26,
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
  house: {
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
