import Link from 'next/link';
import { EmptyState, textButtonClass } from '@/components/ui';

export default function NotFound() {
  return (
    <EmptyState>
      <p>There’s no screen at this address.</p>
      <Link href="/leads" className={`${textButtonClass} mt-2`}>
        Go to My Leads
      </Link>
    </EmptyState>
  );
}
