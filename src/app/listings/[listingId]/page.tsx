import type { Metadata } from 'next';
import { ListingDetailScreen } from '@/components/screens/listing-detail-screen';

export const metadata: Metadata = { title: 'Listing details' };

export default async function ListingPage({ params }: { params: Promise<{ listingId: string }> }) {
  const { listingId } = await params;
  // Keyed so the photo, edit and lead selection reset when moving between listings.
  return <ListingDetailScreen key={listingId} listingId={listingId} />;
}
