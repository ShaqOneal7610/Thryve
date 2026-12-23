import { useWindowDimensions } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { FaceMood } from '@/components/face/face';
import { Layout, Spacing, Typography, type Palette } from '@/constants/theme';

export type HomeHeaderProps = {
  /** How far the list has scrolled. */
  scrollY: SharedValue<number>;
  size: HeaderSize;
  /** 0 to 1: how much of today is done. */
  smile: number;
  mood: FaceMood;
  /** Says what the face shows, for screen readers. */
  label: string;
  /** Days to celebrate, while the week-complete moment is playing. */
  party: number | null;
};

export type HeaderSize = {
  width: number;
  /** Screen points per design unit. */
  k: number;
  inset: number;
  /** Height at rest and once the list has scrolled. */
  full: number;
  small: number;
  /** Sky: how far the sun and its path sit from their place in the picture. */
  shift: number;
  /** Sky: the greeting fits on the sky. With very large text it goes under it instead. */
  wordsOnSky: boolean;
  wordsTop: number;
};

const INK = { full: 262, small: 120 };
const SKY = { full: 382, sunTop: 146 };
/** How big the sun is once the header is small, and how far it sits from the bottom. */
export const SMALL_SUN = { size: 72, bottom: 56 };
/** The widest greeting, at normal text size. */
const GREETING_WIDTH = 256;

/** Works the header out up front, so nothing moves after the first paint. */
export function useHeaderSize(scene: Palette['scene']): HeaderSize {
  const { width, fontScale } = useWindowDimensions();
  const inset = useSafeAreaInsets().top;
  const wordsTop = Math.max(36, inset + Spacing.md);

  if (scene === 'ink') {
    const k = Math.min(width, Layout.maxContentWidth) / Layout.designWidth;
    const full = INK.full * k;
    const small = Math.min(full, Math.max(INK.small * k, inset + 84));
    return { width, k, inset, full, small, shift: 0, wordsOnSky: false, wordsTop };
  }

  const k = width / Layout.designWidth;
  const wordsOnSky = GREETING_WIDTH * fontScale <= width - Layout.screenPadding * 2;
  const lines = fontScale > 1.15 ? 2 : 1;
  const words =
    (Typography.largeTitle.lineHeight + lines * Typography.body.lineHeight) * fontScale + 6;
  const sunTop = SKY.sunTop * k;
  const shift = wordsOnSky
    ? Math.max(0, wordsTop + words + Spacing.md - sunTop)
    : inset + Spacing.xxl - sunTop;
  const full = SKY.full * k + shift;
  const small = Math.min(full, inset + Spacing.sm + (SMALL_SUN.size + SMALL_SUN.bottom) * k);
  return { width, k, inset, full, small, shift, wordsOnSky, wordsTop };
}
