import type { Metadata } from 'next';
import { TenancyStartedScreen } from '@/components/screens/tenancy-screens';

export const metadata: Metadata = { title: 'Tenancy agreement started' };

export default async function TenancyStartedPage({
  params,
}: {
  params: Promise<{ listingId: string; leadId: string }>;
}) {
  const { listingId, leadId } = await params;
  return <TenancyStartedScreen listingId={listingId} leadId={leadId} />;
}
