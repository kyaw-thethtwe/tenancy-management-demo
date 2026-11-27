import type { Metadata } from 'next';
import { RequestDetailsScreen } from '@/components/screens/request-details-screen';

export const metadata: Metadata = { title: 'Request details via WhatsApp' };

export default function RequestDetailsPage() {
  return <RequestDetailsScreen />;
}
