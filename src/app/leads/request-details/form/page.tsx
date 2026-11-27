import type { Metadata } from 'next';
import { LeadFormScreen } from '@/components/screens/lead-form-screen';

export const metadata: Metadata = { title: 'Lead form preview' };

export default function LeadLinkFormPage() {
  return <LeadFormScreen mode="link" />;
}
