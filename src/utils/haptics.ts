import * as Haptics from 'expo-haptics';

/**
 * Soft Signature: one consistent, quiet haptic family. Sound is always off.
 *
 * On Android we use the system haptic constants (no vibrator buzz); iOS uses soft impacts.
 * Failures are ignored: haptics are a nice-to-have. Everything respects the haptics switch
 * in Your rules (set once from preferences).
 */

let enabled = true;

/** Called by the preferences provider when the Your rules switch changes. */
export function setHapticsEnabled(on: boolean) {
  enabled = on;
}

const android = process.env.EXPO_OS === 'android';

function play(feedback: () => Promise<void>) {
  if (!enabled) return;
  feedback().catch(() => {});
}

/** A soft tap: a tick, picking a mood face, choosing a chip. */
export function softTap() {
  play(() =>
    android
      ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Segment_Tick)
      : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft)
  );
}

/**
 * A habit tick. In a habit's first two weeks the tick is a little fuller; after that it
 * settles into the plain soft tap ("celebrate early, then go quiet").
 */
export function tickTap(early: boolean) {
  if (!early) {
    softTap();
    return;
  }
  play(() =>
    android
      ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Confirm)
      : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
  );
}

/** A long-press that logs the tiny version. */
export function tinyTap() {
  play(() =>
    android
      ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Long_Press)
      : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft)
  );
}

/** A gentle confirmation, for when a timer ends. */
export function gentleFinish() {
  play(() =>
    android
      ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Confirm)
      : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft)
  );
}

/** The soft success pattern, for a Week Seal and a Comeback Hug. Never louder than this. */
export function softSuccess() {
  play(() =>
    android
      ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Confirm)
      : Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
  );
}
