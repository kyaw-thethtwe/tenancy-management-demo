import type { Metadata } from 'next';
import { ListingsScreen } from '@/components/screens/listings-screen';

export const metadata: Metadata = { title: 'My Listings' };

export default function ListingsPage() {
  return <ListingsScreen />;
}
