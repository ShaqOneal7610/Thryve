import * as SplashScreen from 'expo-splash-screen';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, Keyframe } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Bear } from '@/components/bear/bear';
import { useTheme } from '@/hooks/use-theme';

const DURATION = 700;

const fadeOut = new Keyframe({
  0: { opacity: 1 },
  25: { opacity: 1 },
  100: { opacity: 0, easing: Easing.out(Easing.quad) },
});

/**
 * Bridges the native splash screen into the app: once the JS tree has laid out, the
 * native splash is hidden and the bear gently fades away.
 */
export function SplashOverlay() {
  const theme = useTheme();
  const [animate, setAnimate] = useState(false);
  const [visible, setVisible] = useState(true);

  if (!visible) return null;

  const content = <Bear size={96} breathe={false} />;
  const overlayStyle = [styles.overlay, { backgroundColor: theme.background }];

  return animate ? (
    <Animated.View
      entering={fadeOut.duration(DURATION).withCallback((finished) => {
        'worklet';
        if (finished) {
          scheduleOnRN(setVisible, false);
        }
      })}
      style={overlayStyle}>
      {content}
    </Animated.View>
  ) : (
    <View
      onLayout={() => {
        SplashScreen.hideAsync().finally(() => {
          setAnimate(true);
        });
      }}
      style={overlayStyle}>
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
});
