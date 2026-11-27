import type { Metadata } from 'next';
import { TenancyConfirmScreen } from '@/components/screens/tenancy-screens';

export const metadata: Metadata = { title: 'Start tenancy agreement' };

export default async function TenancyConfirmPage({
  params,
}: {
  params: Promise<{ listingId: string; leadId: string }>;
}) {
  const { listingId, leadId } = await params;
  return <TenancyConfirmScreen listingId={listingId} leadId={leadId} />;
}
