/**
 * The one daily reminder. Thryve never sends more than one a day, so this is a single
 * setting, not a list. Placeholder only: nothing is scheduled yet (no push setup).
 */

import type { IconName } from '@/components/ui/icon';
import { formatClockTime } from '@/utils/date';

export type AnchorId = 'teeth' | 'bed' | 'dinner' | 'time';

export type Reminder = {
  anchor: AnchorId;
  /** Minutes after midnight: the anchor's usual time, or the chosen time for 'time'. */
  minutes: number;
};

export const anchors: {
  id: AnchorId;
  /** Completes "Remind me after I…". */
  label: string;
  /** Used in summaries, e.g. "After you brush your teeth". */
  summary: string;
  icon: IconName;
  /** Placeholder for when this usually happens; the reminder arrives around then. */
  usualMinutes: number;
}[] = [
  {
    id: 'teeth',
    label: 'brush my teeth',
    summary: 'After you brush your teeth',
    icon: { ios: 'mouth', android: 'dentistry', web: 'dentistry' },
    usualMinutes: 21 * 60 + 30,
  },
  {
    id: 'bed',
    label: 'get into bed',
    summary: 'After you get into bed',
    icon: { ios: 'bed.double', android: 'bed', web: 'bed' },
    usualMinutes: 22 * 60,
  },
  {
    id: 'dinner',
    label: 'finish dinner',
    summary: 'After you finish dinner',
    icon: { ios: 'fork.knife', android: 'restaurant', web: 'restaurant' },
    usualMinutes: 19 * 60 + 30,
  },
];

export const defaultReminder: Reminder = { anchor: 'teeth', minutes: 21 * 60 + 30 };

/** One line describing the reminder, e.g. "After you brush your teeth, around 9:30 pm". */
export function describeReminder(reminder: Reminder): string {
  const anchor = anchors.find((item) => item.id === reminder.anchor);
  return anchor
    ? `${anchor.summary}, around ${formatClockTime(reminder.minutes)}`
    : `At ${formatClockTime(reminder.minutes)}`;
}
