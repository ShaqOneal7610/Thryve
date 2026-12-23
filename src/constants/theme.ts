/**
 * Thryve design system — the single source of truth for colors, type, spacing and radii.
 *
 * Three themes: Ink (default), Ink Dark and Sky. Components read the active palette through
 * `useTheme()` and must never hard-code colors.
 */

import '@/global.css';

import { DarkTheme, DefaultTheme, type Theme } from 'expo-router';
import { Platform, type TextStyle } from 'react-native';

export type ThemeName = 'ink' | 'inkDark' | 'sky';

export type Palette = {
  /** Whether the theme is dark (drives status bar and native chrome). */
  isDark: boolean;
  /** Sky draws its header as a sky with a sun or moon; Ink draws one huge face. */
  scene: 'ink' | 'day' | 'night';
  /** Screen background. */
  background: string;
  /** Raised sheets, e.g. the time picker. Same as the background: there are no cards. */
  surface: string;
  /** Soft buttons, chips and quiet fills. */
  surfaceMuted: string;
  /** Selected segment on a soft track. */
  surfaceRaised: string;
  /** Hairline for controls that need an edge. Never between rows. */
  separator: string;

  text: string;
  /** Small text: cues, labels, lines under titles. */
  textSecondary: string;
  textTertiary: string;
  /** The grey words in the big sentence ("After", "I will") and upcoming days. */
  textQuiet: string;
  /** The tab icon that isn't selected. */
  tabIdle: string;
  /** Numbers on a rest day. */
  onRest: string;

  /** Main buttons. */
  accent: string;
  /** Text and icons that act as links. */
  accentText: string;
  /** Tinted background behind accent content. */
  accentSoft: string;
  /** Text and icons on main buttons. */
  onAccent: string;

  /** Checkmark face. */
  face: string;
  /** Eyes and mouth. */
  faceFeature: string;
  /** The big header face: the Ink face, the sun or the moon. */
  bigFace: string;
  /** Soft craters on the moon. */
  crater: string;

  /** Header sky, top to bottom. */
  skyTop: string;
  skyBottom: string;
  /** Text on the sky. */
  onSky: string;
  onSkyMuted: string;
  /** The dotted path the sun climbs. */
  skyPath: string;
  star: string;

  /** Soft glow behind the breathing circle. */
  glow: string;
  /** Habit grid intensity, from no activity (0) to most (4). */
  habitLevels: readonly [string, string, string, string, string];

  /** A done or tiny day. */
  doneFill: string;
  /** A rest day. Rest counts as done. */
  restFill: string;
  /** An open day in the week grid. */
  openFill: string;
  /** A paused day: soft snow. */
  snowFill: string;
  /** Snowflake on a paused day. */
  snowDot: string;
  /** The small dot that marks a tiny day. */
  tinyDot: string;
  /** Week complete border and text. */
  seal: string;
  sealText: string;
  /** Outline of an empty circle: at least 3:1. */
  controlBorder: string;
};

export type ThemeColor = {
  [K in keyof Palette]: Palette[K] extends string ? K : never;
}[keyof Palette];

export const Themes: Record<ThemeName, Palette> = {
  ink: {
    isDark: false,
    scene: 'ink',
    background: '#FFFFFF',
    surface: '#FFFFFF',
    surfaceMuted: '#EDEDED',
    surfaceRaised: '#FFFFFF',
    separator: '#EDEDED',
    text: '#111111',
    textSecondary: '#666666',
    textTertiary: '#666666',
    textQuiet: '#767676',
    tabIdle: '#767676',
    onRest: '#5E5E5E',
    accent: '#111111',
    accentText: '#111111',
    accentSoft: '#EDEDED',
    onAccent: '#FFFFFF',
    face: '#111111',
    faceFeature: '#FFFFFF',
    bigFace: '#111111',
    crater: '#2A2A2A',
    skyTop: '#FFFFFF',
    skyBottom: '#FFFFFF',
    onSky: '#111111',
    onSkyMuted: '#666666',
    skyPath: '#8C8C8C',
    star: '#8C8C8C',
    glow: '#C9C9C9',
    habitLevels: ['#F3F3F3', '#D4D4D4', '#A3A3A3', '#5E5E5E', '#111111'],
    doneFill: '#111111',
    restFill: '#EDEDED',
    openFill: '#FFFFFF',
    snowFill: '#F6F6F6',
    snowDot: '#767676',
    tinyDot: '#FFFFFF',
    seal: '#111111',
    sealText: '#111111',
    controlBorder: '#8C8C8C',
  },
  inkDark: {
    isDark: true,
    scene: 'ink',
    background: '#0E0E0E',
    surface: '#0E0E0E',
    surfaceMuted: '#262626',
    surfaceRaised: '#3A3A3A',
    separator: '#262626',
    text: '#F5F5F5',
    textSecondary: '#A3A3A3',
    textTertiary: '#A3A3A3',
    textQuiet: '#949494',
    tabIdle: '#949494',
    onRest: '#B5B5B5',
    accent: '#F5F5F5',
    accentText: '#F5F5F5',
    accentSoft: '#262626',
    onAccent: '#0E0E0E',
    face: '#F5F5F5',
    faceFeature: '#0E0E0E',
    bigFace: '#F5F5F5',
    crater: '#DCDCDC',
    skyTop: '#0E0E0E',
    skyBottom: '#0E0E0E',
    onSky: '#F5F5F5',
    onSkyMuted: '#A3A3A3',
    skyPath: '#8A8A8A',
    star: '#8A8A8A',
    glow: '#5E5E5E',
    habitLevels: ['#1C1C1C', '#3A3A3A', '#6B6B6B', '#A3A3A3', '#F5F5F5'],
    doneFill: '#F5F5F5',
    restFill: '#262626',
    openFill: '#0E0E0E',
    snowFill: '#1C1C1C',
    snowDot: '#A3A3A3',
    tinyDot: '#0E0E0E',
    seal: '#F5F5F5',
    sealText: '#F5F5F5',
    controlBorder: '#8A8A8A',
  },
  sky: {
    isDark: false,
    scene: 'day',
    background: '#FFFFFF',
    surface: '#FFFFFF',
    surfaceMuted: '#E3F1FC',
    surfaceRaised: '#FFFFFF',
    separator: '#EAF1F7',
    text: '#0C2B4B',
    textSecondary: '#56697D',
    textTertiary: '#56697D',
    textQuiet: '#5F7790',
    tabIdle: '#6B7F93',
    onRest: '#0C2B4B',
    accent: '#0C2B4B',
    accentText: '#0C2B4B',
    accentSoft: '#E3F1FC',
    onAccent: '#FFFFFF',
    face: '#FFE27A',
    faceFeature: '#0C2B4B',
    bigFace: '#FFF3B8',
    crater: '#FFE27A',
    skyTop: '#6FBDF3',
    skyBottom: '#D9EFFC',
    onSky: '#0C2B4B',
    onSkyMuted: '#0C2B4B',
    skyPath: '#FFFFFF',
    star: '#FFFFFF',
    glow: '#A9D4F5',
    habitLevels: ['#EAF1F7', '#A9D4F5', '#6FBDF3', '#2F8FE0', '#0C2B4B'],
    doneFill: '#2F8FE0',
    restFill: '#A9D4F5',
    openFill: '#EAF1F7',
    snowFill: '#E3F1FC',
    snowDot: '#5F7790',
    tinyDot: '#FFFFFF',
    seal: '#0C2B4B',
    sealText: '#0C2B4B',
    controlBorder: '#7C90A3',
  },
};

/** Sky from 8 pm to 5 am: the sky is dark and the face is the moon. */
export const SkyNight: Palette = {
  isDark: true,
  scene: 'night',
  background: '#0A1B33',
  surface: '#0A1B33',
  surfaceMuted: '#14305A',
  surfaceRaised: '#2C5590',
  separator: '#14305A',
  text: '#FFFFFF',
  textSecondary: '#C5D8EE',
  textTertiary: '#C5D8EE',
  textQuiet: '#8FA9C7',
  tabIdle: '#8FA9C7',
  onRest: '#FFFFFF',
  accent: '#E8EFFA',
  accentText: '#FFFFFF',
  accentSoft: '#14305A',
  onAccent: '#0A1B33',
  face: '#E8EFFA',
  faceFeature: '#14305A',
  bigFace: '#E8EFFA',
  crater: '#D3DFF0',
  skyTop: '#14305A',
  skyBottom: '#2C5590',
  onSky: '#FFFFFF',
  onSkyMuted: '#C5D8EE',
  skyPath: '#BFD6F2',
  star: '#BFD6F2',
  glow: '#2C5590',
  habitLevels: ['#14305A', '#2C5590', '#6FBDF3', '#A9D4F5', '#E8EFFA'],
  doneFill: '#6FBDF3',
  restFill: '#2C5590',
  openFill: '#14305A',
  snowFill: '#14305A',
  snowDot: '#BFD6F2',
  tinyDot: '#0A1B33',
  seal: '#FFFFFF',
  sealText: '#FFFFFF',
  controlBorder: '#7C90A3',
};

export const NIGHT_STARTS = 20;
export const NIGHT_ENDS = 5;

export function isNightHour(hour: number): boolean {
  return hour >= NIGHT_STARTS || hour < NIGHT_ENDS;
}

/** The palette to draw with right now. Only Sky changes at night. */
export function paletteFor(name: ThemeName, night: boolean): Palette {
  return name === 'sky' && night ? SkyNight : Themes[name];
}

/** A saved theme name, or Ink for anything older (cozy, dark, warm) or unknown. */
export function resolveThemeName(saved: unknown): ThemeName {
  return saved === 'ink' || saved === 'inkDark' || saved === 'sky' ? saved : 'ink';
}

export const ThemeOptions: { name: ThemeName; label: string; description: string }[] = [
  { name: 'ink', label: 'Ink', description: 'Black on white' },
  { name: 'inkDark', label: 'Ink dark', description: 'White on black' },
  { name: 'sky', label: 'Sky', description: 'The sun by day, the moon at night' },
];

export const Fonts = Platform.select({
  ios: { sans: 'system-ui', rounded: 'ui-rounded', mono: 'ui-monospace' },
  default: { sans: 'normal', rounded: 'normal', mono: 'monospace' },
  web: { sans: 'var(--font-display)', rounded: 'var(--font-rounded)', mono: 'var(--font-mono)' },
});

/** Type scale. Always the system font. */
export const Typography = {
  /** The day count on the habit page. */
  count: { fontSize: 60, lineHeight: 60, fontWeight: '700', letterSpacing: -3 },
  /** The if-then sentence on Add habit. */
  sentence: { fontSize: 38, lineHeight: 44, fontWeight: '700', letterSpacing: -1.52 },
  largeTitle: { fontSize: 34, lineHeight: 37.4, fontWeight: '700', letterSpacing: -1.19 },
  title: { fontSize: 24, lineHeight: 30, fontWeight: '700', letterSpacing: -0.6 },
  /** Habit names, section titles and settings rows. */
  row: { fontSize: 20, lineHeight: 25, fontWeight: '600', letterSpacing: -0.3 },
  /** The sentence at the foot of the habit page. */
  plan: { fontSize: 20, lineHeight: 27, fontWeight: '500', letterSpacing: -0.3 },
  /** The line under the day count. */
  lead: { fontSize: 20, lineHeight: 27, fontWeight: '400' },
  button: { fontSize: 18, lineHeight: 22, fontWeight: '600' },
  pill: { fontSize: 16, lineHeight: 20, fontWeight: '600' },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  body: { fontSize: 17, lineHeight: 21, fontWeight: '400' },
  callout: { fontSize: 16, lineHeight: 21, fontWeight: '400' },
  chip: { fontSize: 16, lineHeight: 20, fontWeight: '500' },
  subhead: { fontSize: 15, lineHeight: 18, fontWeight: '400' },
  label: { fontSize: 15, lineHeight: 18, fontWeight: '500' },
  footnote: { fontSize: 15, lineHeight: 20, fontWeight: '400' },
  caption: { fontSize: 13, lineHeight: 17, fontWeight: '400' },
  /** Countdown digits. */
  timer: { fontSize: 56, lineHeight: 64, fontWeight: '300', fontVariant: ['tabular-nums'] },
} as const satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof Typography;

export const Spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 44,
} as const;

export const Radius = {
  sm: 8,
  /** Controls and small tiles. */
  md: 14,
  /** Sheets. */
  lg: 18,
  full: 999,
} as const;

export const Layout = {
  /** Horizontal padding for every screen. */
  screenPadding: 24,
  /** Every habit and settings row. */
  rowHeight: 66,
  /** The width the pictures were drawn at. Scenes scale from it. */
  designWidth: 390,
  /** Content width cap for large screens / web. */
  maxContentWidth: 560,
} as const;

/** React Navigation theme so native chrome matches the active palette. */
export function getNavigationTheme(palette: Palette): Theme {
  const base = palette.isDark ? DarkTheme : DefaultTheme;
  return {
    ...base,
    dark: palette.isDark,
    colors: {
      ...base.colors,
      primary: palette.accent,
      background: palette.background,
      card: palette.background,
      text: palette.text,
      border: palette.separator,
      notification: palette.accent,
    },
  };
}
