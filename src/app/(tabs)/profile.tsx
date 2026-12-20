import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { Screen } from '@/components/ui/screen';

export default function ProfileScreen() {
  return (
    <Screen>
      <PageHeader
        eyebrow="PROFILE"
        title="Your space."
        description="Goals, preferences and settings, all in one place."
      />
      <EmptyState
        icon={{ ios: 'person.crop.circle', android: 'person', web: 'person' }}
        title="Profile coming soon"
        description="You'll be able to personalise Thryve around your goals here."
      />
    </Screen>
  );
}
