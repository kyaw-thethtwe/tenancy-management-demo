import type { Metadata } from 'next';
import { LeadFormScreen } from '@/components/screens/lead-form-screen';

export const metadata: Metadata = { title: 'Edit requirements' };

export default async function EditLeadPage({ params }: { params: Promise<{ leadId: string }> }) {
  const { leadId } = await params;
  return <LeadFormScreen key={leadId} mode="edit" leadId={leadId} />;
}
