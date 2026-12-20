import type { IconName } from '@/components/ui/icon';
import type { ActivityLevel } from '@/constants/theme';

export type { ActivityLevel };

export type Recommendation = {
  id: string;
  icon: IconName;
  title: string;
  description: string;
};

export type WellnessScore = {
  label: string;
  value: number;
  max: number;
  description: string;
};
