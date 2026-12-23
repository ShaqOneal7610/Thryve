import { Pressable, StyleSheet, View } from 'react-native';

import { FaceFeatures } from '@/components/face/face';
import { SUN } from '@/components/face/geometry';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing, ThemeOptions, Themes, type ThemeName } from '@/constants/theme';
import { usePreferences } from '@/context/preferences';
import { useTheme } from '@/hooks/use-theme';
import { softTap } from '@/utils/haptics';

const FACE = 48;

/** The three looks side by side, each shown by its own face. */
export function ThemePicker() {
  const theme = useTheme();
  const { themeName, setThemeName } = usePreferences();

  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Theme" style={styles.options}>
      {ThemeOptions.map((option) => {
        const selected = option.name === themeName;
        return (
          <Pressable
            key={option.name}
            accessibilityRole="radio"
            aria-checked={selected}
            accessibilityLabel={`${option.label}. ${option.description}`}
            onPress={() => {
              if (!selected) softTap();
              setThemeName(option.name);
            }}
            style={({ pressed }) => [styles.option, pressed && styles.pressed]}>
            <View style={[styles.ring, { borderColor: selected ? theme.accent : 'transparent' }]}>
              <ThemeSwatch name={option.name} smile={selected ? 1 : 0.3} />
            </View>
            <ThemedText
              type="label"
              themeColor={selected ? 'text' : 'textSecondary'}
              style={styles.label}>
              {option.label}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

/** A small window onto a theme: its background with its own face. */
export function ThemeSwatch({ name, smile = 0.3 }: { name: ThemeName; smile?: number }) {
  const theme = useTheme();
  const palette = Themes[name];
  const sky = palette.scene !== 'ink';

  return (
    <View
      style={[
        styles.swatch,
        {
          backgroundColor: sky ? palette.skyTop : palette.background,
          borderColor: theme.separator,
        },
      ]}>
      <View style={[styles.face, { backgroundColor: palette.bigFace }]}>
        <FaceFeatures
          geometry={SUN}
          scale={FACE / SUN.box}
          color={sky ? palette.onSky : palette.faceFeature}
          smile={smile}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  options: {
    flexDirection: 'row',
    gap: Spacing.sm,
    // The selection ring hangs outside the text margin so the tiles line up with it.
    marginHorizontal: -5,
    paddingTop: Spacing.sm,
  },
  option: {
    flex: 1,
    gap: Spacing.sm,
  },
  ring: {
    borderWidth: 2,
    borderRadius: Radius.lg + 5,
    padding: 3,
  },
  swatch: {
    height: 92,
    borderRadius: Radius.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  face: {
    width: FACE,
    height: FACE,
    borderRadius: FACE / 2,
  },
  label: {
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
});
