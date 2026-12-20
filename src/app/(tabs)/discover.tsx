import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { Screen } from '@/components/ui/screen';

export default function DiscoverScreen() {
  return (
    <Screen>
      <PageHeader
        eyebrow="DISCOVER"
        title="Find what works."
        description="Personalised ideas to support how you want to feel."
      />
      <EmptyState
        icon={{ ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' }}
        title="Recommendations are on the way"
        description="As you check in, Thryve will learn what helps you feel your best."
      />
    </Screen>
  );
}
