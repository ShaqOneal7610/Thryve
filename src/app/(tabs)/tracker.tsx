import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { Screen } from '@/components/ui/screen';

export default function TrackerScreen() {
  return (
    <Screen>
      <PageHeader
        eyebrow="TRACKER"
        title="Build your rhythm."
        description="Log the habits that matter and watch your consistency grow."
      />
      <EmptyState
        icon={{ ios: 'square.grid.3x3.fill', android: 'grid_view', web: 'grid_view' }}
        title="Nothing tracked yet"
        description="Habit tracking and your full activity history are coming soon."
      />
    </Screen>
  );
}
