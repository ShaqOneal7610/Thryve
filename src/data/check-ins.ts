/**
 * Placeholder check-in options and history.
 */

import type { CheckIn, Mood } from '@/types/habits';
import { addDays, startOfDay, toDayKey } from '@/utils/date';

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

export function buildPlaceholderCheckIns(today = new Date()): CheckIn[] {
  const day = startOfDay(today);
  return [
    { id: 'c1', day: toDayKey(addDays(day, -2)), minutes: 21 * 60 + 5, mood: 'okay', words: ['Tired'] },
    { id: 'c2', day: toDayKey(addDays(day, -1)), minutes: 8 * 60 + 20, mood: 'good', words: ['Rested'] },
    { id: 'c3', day: toDayKey(addDays(day, -1)), minutes: 18 * 60 + 45, mood: 'mixed', words: ['Grateful', 'Stressed'] },
    { id: 'c4', day: toDayKey(day), minutes: 8 * 60 + 40, mood: 'good', words: ['Calm'] },
  ];
}
