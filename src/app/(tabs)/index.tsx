import { StyleSheet, View } from 'react-native';

import { ActivityGraph } from '@/components/dashboard/activity-graph';
import { DashboardHeader } from '@/components/dashboard/dashboard-header';
import { Greeting } from '@/components/dashboard/greeting';
import { RecommendationCard } from '@/components/dashboard/recommendation-card';
import { ScoreCard } from '@/components/dashboard/score-card';
import { Screen } from '@/components/ui/screen';
import { Section } from '@/components/ui/section';
import { Spacing } from '@/constants/theme';
import {
  activityLevels,
  dailyRecommendations,
  dashboardTagline,
  userInitial,
  weeklyScore,
} from '@/data/dashboard';

export default function HomeScreen() {
  return (
    <Screen>
      <DashboardHeader initial={userInitial} />
      <Greeting message={dashboardTagline} />
      <ScoreCard score={weeklyScore} />

      <Section title="Your activity" trailing="THIS YEAR">
        <ActivityGraph levels={activityLevels} subtitle="YOUR WELLNESS CONSISTENCY" />
      </Section>

      <Section title="Daily recommendations">
        <View style={styles.list}>
          {dailyRecommendations.map((recommendation) => (
            <RecommendationCard key={recommendation.id} recommendation={recommendation} />
          ))}
        </View>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: Spacing.md,
  },
});
