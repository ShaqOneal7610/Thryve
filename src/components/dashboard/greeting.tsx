import { PageHeader } from '@/components/ui/page-header';
import { formatDashboardDate, getGreeting } from '@/utils/date';

type GreetingProps = {
  message: string;
};

/** Today's date and a time-of-day greeting. */
export function Greeting({ message }: GreetingProps) {
  const now = new Date();

  return <PageHeader eyebrow={formatDashboardDate(now)} title={getGreeting(now)} description={message} />;
}
