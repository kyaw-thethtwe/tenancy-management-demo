'use client';

import Link from 'next/link';
import { LeadRow } from '@/components/cards';
import { Icon } from '@/components/icon';
import { buttonClass, PageHeading } from '@/components/ui';
import { pluralize } from '@/lib/format';
import { matchesForLead } from '@/lib/matching';
import { useWorkspace } from '@/lib/workspace-store';

export function LeadsScreen() {
  const { leads, listings, owners, newLeadId } = useWorkspace();

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PageHeading title="My Leads" subtitle={`${pluralize(leads.length, 'lead')} · newest first`} />
        <div className="flex flex-wrap gap-2">
          <Link href="/leads/request-details" className={buttonClass('secondary')}>
            <Icon name="chat" size={16} strokeWidth={2.1} />
            Request details via WhatsApp
          </Link>
          <Link href="/leads/new" className={buttonClass('primary')}>
            <Icon name="plus" size={16} strokeWidth={2.6} />
            Add lead
          </Link>
        </div>
      </div>
      <ul className="grid grid-cols-1 gap-2.5 wide:grid-cols-2">
        {leads.map((lead) => (
          <li key={lead.id}>
            <LeadRow
              lead={lead}
              matchCount={matchesForLead(lead, listings, owners).length}
              highlighted={lead.id === newLeadId}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
