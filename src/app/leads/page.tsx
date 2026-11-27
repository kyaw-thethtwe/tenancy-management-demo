import type { Metadata } from 'next';
import { LeadsScreen } from '@/components/screens/leads-screen';

export const metadata: Metadata = { title: 'My Leads' };

export default function LeadsPage() {
  return <LeadsScreen />;
}
