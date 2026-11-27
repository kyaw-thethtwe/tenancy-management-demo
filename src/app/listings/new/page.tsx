import type { Metadata } from 'next';
import { AddListingScreen } from '@/components/screens/add-listing-screen';

export const metadata: Metadata = { title: 'Add listing' };

export default function AddListingPage() {
  return <AddListingScreen />;
}
