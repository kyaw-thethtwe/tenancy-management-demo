import type { Metadata } from 'next';
import { LeadLinkSubmittedScreen } from '@/components/screens/lead-link-submitted-screen';

export const metadata: Metadata = { title: 'Lead form submitted' };

export default function LeadLinkSubmittedPage() {
  return <LeadLinkSubmittedScreen />;
}
