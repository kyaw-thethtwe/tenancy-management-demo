import type { Metadata } from 'next';
import { LeadDetailScreen } from '@/components/screens/lead-detail-screen';

export const metadata: Metadata = { title: 'Lead details' };

export default async function LeadPage({ params }: { params: Promise<{ leadId: string }> }) {
  const { leadId } = await params;
  return <LeadDetailScreen leadId={leadId} />;
}
