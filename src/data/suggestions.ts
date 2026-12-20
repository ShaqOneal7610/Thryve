/**
 * Placeholder rules for the one small, optional action offered after a check-in.
 * Wording is always an invitation ("Want to try…?"), never an instruction.
 */

import type { CheckIn, Mood } from '@/types/habits';

export type SuggestionId = 'breathing' | 'walk' | 'outside';

export type Suggestion = {
  id: SuggestionId;
  question: string;
  detail: string;
  /** Label for the card's one button. */
  action: string;
};

export const suggestions: Record<SuggestionId, Suggestion> = {
  breathing: {
    id: 'breathing',
    question: 'Want to try 1 minute of breathing?',
    detail: 'A short, slow breathing pattern in Meditate.',
    action: 'Start breathing',
  },
  walk: {
    id: 'walk',
    question: 'Want to try a 10-minute walk?',
    detail: 'Around the block is plenty.',
    action: 'Sounds good',
  },
  outside: {
    id: 'outside',
    question: 'Want to try stepping outside?',
    detail: 'A few minutes of fresh air and daylight.',
    action: 'Sounds good',
  },
};

/** The lowest of the five faces. */
export const LOWEST_MOOD: Mood = 'low';

/** Simple placeholder rules: mood first, then time of day (no walks after dark). */
export function pickSuggestion(mood: Mood, now = new Date()): Suggestion {
  const hour = now.getHours();
  const daylight = hour >= 7 && hour < 19;
  if (mood === 'low' || mood === 'mixed' || !daylight) return suggestions.breathing;
  if (mood === 'okay') return suggestions.walk;
  return suggestions.outside;
}

/** True when this check-in and the one before it both used the lowest face. */
export function isSecondLowInARow(previous: CheckIn | undefined, mood: Mood): boolean {
  return mood === LOWEST_MOOD && previous?.mood === LOWEST_MOOD;
}
