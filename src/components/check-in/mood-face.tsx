import { View, type ViewStyle } from 'react-native';

import type { Mood } from '@/types/habits';

type MoodFaceProps = {
  mood: Mood;
  size?: number;
  /** Line color for the outline and features. */
  color: string;
  /** Optional fill behind the face (used for the selected state). */
  fill?: string;
};

/**
 * A simple line-drawn face for each mood, built from views so it matches the
 * app's outline icon style on every platform.
 */
export function MoodFace({ mood, size = 48, color, fill = 'transparent' }: MoodFaceProps) {
  const s = (fraction: number) => fraction * size;
  const line = Math.max(1.5, s(0.05));

  const eye = (left: number): ViewStyle => ({
    position: 'absolute',
    width: s(0.09),
    height: s(0.09),
    borderRadius: s(0.045),
    left: s(left),
    top: s(0.34),
    backgroundColor: color,
  });

  /** An arc drawn with one visible border: "smile" curves down, "frown" curves up. */
  const arc = (
    shape: 'smile' | 'frown',
    width: number,
    height: number,
    left: number,
    top: number
  ): ViewStyle => ({
    position: 'absolute',
    width: s(width),
    height: s(height),
    left: s(left),
    top: s(top),
    borderWidth: line,
    borderColor: 'transparent',
    ...(shape === 'smile'
      ? {
          borderBottomColor: color,
          borderBottomLeftRadius: s(height),
          borderBottomRightRadius: s(height),
        }
      : {
          borderTopColor: color,
          borderTopLeftRadius: s(height),
          borderTopRightRadius: s(height),
        }),
  });

  let mouth: ViewStyle[];
  switch (mood) {
    case 'great':
      mouth = [arc('smile', 0.46, 0.22, 0.27, 0.46)];
      break;
    case 'good':
      mouth = [arc('smile', 0.34, 0.13, 0.33, 0.54)];
      break;
    case 'okay':
      mouth = [
        {
          position: 'absolute',
          width: s(0.3),
          height: line,
          borderRadius: line,
          left: s(0.35),
          top: s(0.66),
          backgroundColor: color,
        },
      ];
      break;
    case 'low':
      mouth = [arc('frown', 0.34, 0.13, 0.33, 0.62)];
      break;
    case 'mixed':
      // A gentle squiggle: half smile, half frown.
      mouth = [arc('smile', 0.17, 0.09, 0.33, 0.58), arc('frown', 0.17, 0.09, 0.5 - 0.025, 0.665)];
      break;
  }

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: line,
        borderColor: color,
        backgroundColor: fill,
      }}>
      <View style={{ position: 'absolute', left: -line, top: -line, width: size, height: size }}>
        <View style={eye(0.3)} />
        <View style={eye(0.61)} />
        {mouth.map((style, index) => (
          <View key={index} style={style} />
        ))}
      </View>
    </View>
  );
}
