import type { Metadata } from 'next';
import { OwnerDetailScreen } from '@/components/screens/owner-detail-screen';

export const metadata: Metadata = { title: 'Owner details' };

export default async function OwnerPage({ params }: { params: Promise<{ ownerId: string }> }) {
  const { ownerId } = await params;
  return <OwnerDetailScreen ownerId={ownerId} />;
}
