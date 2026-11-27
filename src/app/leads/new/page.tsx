import type { Metadata } from 'next';
import { LeadFormScreen } from '@/components/screens/lead-form-screen';

export const metadata: Metadata = { title: 'Add lead' };

export default function AddLeadPage() {
  return <LeadFormScreen mode="add" />;
}
