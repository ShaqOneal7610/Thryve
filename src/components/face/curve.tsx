import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { cubicAt, mixQuad, quadSegment, type Cubic, type Point, type Quad } from './geometry';

/**
 * Curves drawn with plain views: short round-ended pieces that overlap. It needs no SVG
 * package, looks the same on Android, iPhone and web, and can bend on the UI thread.
 */

type CurveProps = {
  quad: Quad;
  stroke: number;
  color: string;
  /** Screen points per design unit. */
  scale: number;
  pieces?: number;
};

/** A still curve with round ends. */
export const Curve = memo(function Curve({ quad, stroke, color, scale, pieces = 6 }: CurveProps) {
  const height = stroke * scale;
  return Array.from({ length: pieces }, (_, index) => {
    const piece = quadSegment(quad, index, pieces);
    const width = piece.length * scale + height;
    return (
      <View
        key={index}
        style={[
          styles.piece,
          {
            width,
            height,
            borderRadius: height / 2,
            backgroundColor: color,
            transform: [
              { translateX: piece.x * scale - width / 2 },
              { translateY: piece.y * scale - height / 2 },
              { rotate: `${piece.angle}rad` },
            ],
          },
        ]}
      />
    );
  });
});

type BendingCurveProps = Omit<CurveProps, 'quad'> & {
  from: Quad;
  to: Quad;
  /** 0 draws `from`, 1 draws `to`. A little over 1 is fine. */
  amount: SharedValue<number>;
};

/** A curve that bends between two shapes, frame by frame on the UI thread. */
export function BendingCurve({ pieces = 14, ...props }: BendingCurveProps) {
  return Array.from({ length: pieces }, (_, index) => (
    <BendingPiece key={index} index={index} pieces={pieces} {...props} />
  ));
}

function BendingPiece({
  from,
  to,
  amount,
  stroke,
  color,
  scale,
  index,
  pieces,
}: BendingCurveProps & { index: number; pieces: number }) {
  const height = stroke * scale;
  const style = useAnimatedStyle(() => {
    const piece = quadSegment(mixQuad(from, to, amount.get()), index, pieces);
    const width = piece.length * scale + height;
    return {
      width,
      transform: [
        { translateX: piece.x * scale - width / 2 },
        { translateY: piece.y * scale - height / 2 },
        { rotate: `${piece.angle}rad` },
      ],
    };
  });
  return (
    <Animated.View
      style={[styles.piece, { height, borderRadius: height / 2, backgroundColor: color }, style]}
    />
  );
}

type HillProps = {
  /** The top edge, left to right, in design units. */
  edge: readonly Cubic[];
  /** Height of the drawing box, in design units. */
  height: number;
  scale: number;
  color: string;
};

const HILL_PIECES = 22;

/** Solid ground with a soft wavy top edge. */
export const Hill = memo(function Hill({ edge, height, scale, color }: HillProps) {
  const points: Point[] = edge.flatMap((curve, index) =>
    Array.from({ length: HILL_PIECES + (index ? 0 : 1) }, (_, step) =>
      cubicAt(curve, (step + (index ? 1 : 0)) / HILL_PIECES)
    )
  );
  // Run the edge a little past both sides, so tilted pieces never leave a notch there.
  const extend = ([x0, y0]: Point, [x1, y1]: Point): Point => {
    const reach = 40 / Math.hypot(x1 - x0, y1 - y0);
    return [x0 + (x0 - x1) * reach, y0 + (y0 - y1) * reach];
  };
  points.unshift(extend(points[0], points[1]));
  points.push(extend(points[points.length - 1], points[points.length - 2]));
  const lowest = Math.max(...points.map((point) => point[1]));
  const highest = Math.min(...points.map((point) => point[1]));
  // Deep enough to reach past the lowest point of the wave, where the solid base starts.
  const depth = (lowest - highest + 6) * scale;
  const overlap = 4 * scale;

  return (
    <View style={[styles.hill, { height: height * scale }]}>
      {points.slice(1).map((point, index) => {
        const [x0, y0] = points[index];
        const [x1, y1] = point;
        const angle = Math.atan2(y1 - y0, x1 - x0);
        const width = Math.hypot(x1 - x0, y1 - y0) * scale + overlap;
        // The rectangle hangs below the edge, so its centre sits half its depth down.
        const cx = ((x0 + x1) / 2) * scale - Math.sin(angle) * (depth / 2);
        const cy = ((y0 + y1) / 2) * scale + Math.cos(angle) * (depth / 2);
        return (
          <View
            key={index}
            style={[
              styles.piece,
              {
                width,
                height: depth,
                backgroundColor: color,
                transform: [
                  { translateX: cx - width / 2 },
                  { translateY: cy - depth / 2 },
                  { rotate: `${angle}rad` },
                ],
              },
            ]}
          />
        );
      })}
      <View style={[styles.base, { top: lowest * scale, backgroundColor: color }]} />
    </View>
  );
});

const styles = StyleSheet.create({
  piece: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  hill: {
    width: '100%',
    overflow: 'hidden',
  },
  base: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
});
