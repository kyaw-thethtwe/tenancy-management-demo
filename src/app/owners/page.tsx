import type { Metadata } from 'next';
import { OwnersScreen } from '@/components/screens/owners-screen';

export const metadata: Metadata = { title: 'Owners' };

export default function OwnersPage() {
  return <OwnersScreen />;
}
