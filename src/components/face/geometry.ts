/**
 * The shapes behind every face, in the units of the design files (`new-look/*.dc.html`).
 * Pure numbers, so they can be worked out on the UI thread.
 */

/** A quadratic curve: start, control point, end. */
export type Quad = readonly [number, number, number, number, number, number];

export type FaceGeometry = {
  /** Width and height of the drawing box. */
  box: number;
  eyes: { left: number; right: number; y: number; rx: number; ry: number };
  /** Mouth at rest (smile 0) and at its widest (smile 1). Never turns down. */
  calm: Quad;
  wide: Quad;
  stroke: number;
  /** Closed eyes and a small mouth, for sleep. */
  sleep: { left: Quad; right: Quad; mouth: Quad; stroke: number };
};

/** The huge Ink face. The circle's centre sits at x 195, y 6, with a radius of 250. */
export const GIANT: FaceGeometry = {
  box: 390,
  eyes: { left: 148, right: 242, y: 106, rx: 11, ry: 17 },
  calm: [165, 166, 195, 166, 225, 166],
  wide: [143, 160, 195, 228, 247, 160],
  stroke: 10,
  sleep: {
    left: [130, 104, 148, 120, 166, 104],
    right: [224, 104, 242, 120, 260, 104],
    mouth: [177, 160, 195, 176, 213, 160],
    stroke: 10,
  },
};

/** The sun on Home, and any standalone round face. */
export const SUN: FaceGeometry = {
  box: 150,
  eyes: { left: 54, right: 96, y: 62, rx: 6.5, ry: 9.5 },
  calm: [62, 92, 75, 94, 88, 92],
  wide: [52, 89, 75, 120, 98, 89],
  stroke: 7,
  sleep: {
    left: [43, 66, 54, 76, 65, 66],
    right: [85, 66, 96, 76, 107, 66],
    mouth: [65, 90, 75, 99, 85, 90],
    stroke: 6,
  },
};

/** The sun peeking in from the right on the Sky habit page. */
export const PEEK: FaceGeometry = {
  ...SUN,
  eyes: { left: 44, right: 80, y: 62, rx: 5, ry: 8 },
  calm: [44, 86, 62, 106, 80, 86],
  wide: [44, 86, 62, 106, 80, 86],
  stroke: 6,
};

/** The small face used for every tick and every finished day. */
export const SMALL = {
  box: 44,
  eyes: { left: 15.5, right: 28.5, y: 18, rx: 2.2, ry: 3 },
  mouth: [13, 26, 22, 35, 31, 26] as Quad,
  stroke: 2.8,
};

export type Segment = { x: number; y: number; length: number; angle: number };

/** Straight piece number `index` of `count` along a quadratic curve. */
export function quadSegment(q: Quad, index: number, count: number): Segment {
  'worklet';
  const at = (t: number, a: number, b: number, c: number) =>
    (1 - t) * (1 - t) * a + 2 * (1 - t) * t * b + t * t * c;
  const t0 = index / count;
  const t1 = (index + 1) / count;
  const x0 = at(t0, q[0], q[2], q[4]);
  const y0 = at(t0, q[1], q[3], q[5]);
  const x1 = at(t1, q[0], q[2], q[4]);
  const y1 = at(t1, q[1], q[3], q[5]);
  return {
    x: (x0 + x1) / 2,
    y: (y0 + y1) / 2,
    length: Math.hypot(x1 - x0, y1 - y0),
    angle: Math.atan2(y1 - y0, x1 - x0),
  };
}

export function mixQuad(a: Quad, b: Quad, t: number): Quad {
  'worklet';
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
    a[3] + (b[3] - a[3]) * t,
    a[4] + (b[4] - a[4]) * t,
    a[5] + (b[5] - a[5]) * t,
  ];
}

export type Point = readonly [number, number];
/** A cubic curve: start, two control points, end. */
export type Cubic = readonly [Point, Point, Point, Point];

export function cubicAt([a, b, c, d]: Cubic, t: number): Point {
  const u = 1 - t;
  const at = (i: 0 | 1) =>
    u * u * u * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t * t * t * d[i];
  return [at(0), at(1)];
}

/** Points spaced evenly along a curve, every `gap` units (a dotted line). */
export function dotsAlong(curve: Cubic, gap: number): Point[] {
  const points: Point[] = [];
  let previous = cubicAt(curve, 0);
  let travelled = 0;
  let next = 0;
  for (let i = 1; i <= 600; i++) {
    const point = cubicAt(curve, i / 600);
    travelled += Math.hypot(point[0] - previous[0], point[1] - previous[1]);
    if (travelled >= next) {
      points.push(point);
      next += gap;
    }
    previous = point;
  }
  return points;
}
