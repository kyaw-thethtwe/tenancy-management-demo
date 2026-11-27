'use client';

import Link from 'next/link';
import { OwnerPropertyRow } from '@/components/cards';
import { Icon } from '@/components/icon';
import { Avatar, PageHeading, SectionLabel } from '@/components/ui';
import { pluralize } from '@/lib/format';
import { leadsForListing } from '@/lib/matching';
import { useWorkspace } from '@/lib/workspace-store';

export function OwnersScreen() {
  const { owners, listings, leads } = useWorkspace();

  return (
    <div className="flex flex-col gap-4">
      <PageHeading title="Owners" subtitle="Each owner stays linked to their listings." />
      <ul className="grid grid-cols-1 items-start gap-3 wide:grid-cols-2">
        {owners.map((owner) => {
          const properties = listings.filter((listing) => listing.ownerId === owner.id);
          return (
            <li key={owner.id} className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-3.5">
              <Link href={`/owners/${owner.id}`} className="flex min-h-11 items-center gap-3 rounded-lg text-left">
                <Avatar name={owner.name} tone="owner" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-[15.5px] font-extrabold">{owner.name}</span>
                  <span className="text-[13px] text-muted [overflow-wrap:anywhere]">
                    {owner.phone} · {owner.email}
                  </span>
                </span>
                <Icon name="chevron" size={18} strokeWidth={2.4} className="shrink-0 text-brand" />
              </Link>
              <SectionLabel as="h2">{pluralize(properties.length, 'linked property', 'linked properties')}</SectionLabel>
              <ul className="flex flex-col gap-3">
                {properties.map((listing) => (
                  <li key={listing.id}>
                    <OwnerPropertyRow listing={listing} leadCount={leadsForListing(listing, leads, owners).length} />
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
