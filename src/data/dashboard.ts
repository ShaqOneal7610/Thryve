/**
 * Placeholder dashboard content. Replace with real user data once tracking and
 * recommendations are implemented.
 */

import type { ActivityLevel, Recommendation, WellnessScore } from '@/types/wellness';

export const userInitial = 'T';

export const dashboardTagline = 'Small steps. Better days.';

export const weeklyScore: WellnessScore = {
  label: 'YOUR WELLNESS JOURNEY',
  value: 72,
  max: 100,
  description: 'Your consistency score this week',
};

export const activityLevels: ActivityLevel[] = [
  0, 1, 2, 3, 2, 1, 0,
  1, 2, 3, 4, 3, 2, 1,
  0, 1, 2, 3, 4, 3, 2,
  1, 2, 3, 4, 3, 2, 1,
  0, 1, 2, 3, 2, 1, 0,
  1, 2, 3, 4, 3, 2, 1,
  0, 1, 2, 3, 4, 3, 2,
  1, 2, 3, 4, 3, 2, 1,
];

export const dailyRecommendations: Recommendation[] = [
  {
    id: 'mindful-break',
    icon: { ios: 'brain.head.profile', android: 'self_improvement', web: 'self_improvement' },
    title: 'Take a mindful break',
    description: 'Take five minutes away from your screen.',
  },
  {
    id: 'fresh-air',
    icon: { ios: 'leaf', android: 'eco', web: 'eco' },
    title: 'Get some fresh air',
    description: 'Spend a little time outside today.',
  },
];
