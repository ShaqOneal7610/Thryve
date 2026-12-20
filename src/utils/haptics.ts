import * as Haptics from 'expo-haptics';

/**
 * Quiet haptics. On Android we use the system haptic constants (no vibrator buzz);
 * iOS uses the soft impact style. Failures are ignored: haptics are a nice-to-have.
 */

/** A soft tap, for picking a mood face. */
export function softTap() {
  const feedback =
    process.env.EXPO_OS === 'android'
      ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Segment_Tick)
      : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
  feedback.catch(() => {});
}

/** A gentle confirmation, for when a timer ends. */
export function gentleFinish() {
  const feedback =
    process.env.EXPO_OS === 'android'
      ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Confirm)
      : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
  feedback.catch(() => {});
}
