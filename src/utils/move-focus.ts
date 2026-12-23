import type { ComponentRef, RefObject } from 'react';
import { AccessibilityInfo, type Text } from 'react-native';

/**
 * Moves the screen reader to a heading after the control it was on has gone. Does nothing
 * when no screen reader is on, or on web.
 */
export function moveFocusTo(ref: RefObject<ComponentRef<typeof Text> | null>) {
  if (process.env.EXPO_OS === 'web') return;
  // The new heading needs a moment to be drawn.
  setTimeout(() => {
    if (ref.current) AccessibilityInfo.sendAccessibilityEvent(ref.current, 'focus');
  }, 150);
}
