/**
 * Check-in options. Mood stays on the phone: never in a notification, widget or share image.
 */

import type { Mood } from '@/types/habits';

export const moods: { id: Mood; label: string }[] = [
  { id: 'great', label: 'Great' },
  { id: 'good', label: 'Good' },
  { id: 'okay', label: 'Okay' },
  { id: 'low', label: 'Low' },
  { id: 'mixed', label: 'Mixed' },
];

export const moodLabel = (mood: Mood) => moods.find((item) => item.id === mood)?.label ?? mood;

export const feelingWords = [
  'Calm',
  'Rested',
  'Grateful',
  'Focused',
  'Hopeful',
  'Tired',
  'Anxious',
  'Stressed',
  'Lonely',
  'Overwhelmed',
];
