'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ListingRow } from '@/components/cards';
import { Icon } from '@/components/icon';
import { buttonClass, EmptyState, PageHeading } from '@/components/ui';
import { formatNumber } from '@/lib/format';
import { leadsForListing } from '@/lib/matching';
import { PORTFOLIO_SIZE } from '@/lib/mock-data';
import { useWorkspace } from '@/lib/workspace-store';

export function ListingsScreen() {
  const { listings, leads, owners } = useWorkspace();
  const [query, setQuery] = useState('');

  const needle = query.trim().toLowerCase();
  const shown = needle
    ? listings.filter((listing) =>
        `${listing.name} ${listing.area} ${listing.address}`.toLowerCase().includes(needle),
      )
    : listings;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-end justify-between gap-3">
        <PageHeading
          title="My Listings"
          subtitle={`${formatNumber(PORTFOLIO_SIZE)} listings · ${listings.length} shown in this demo`}
        />
        <Link href="/listings/new" className={buttonClass('primary', 'md', 'whitespace-nowrap')}>
          <Icon name="plus" size={16} strokeWidth={2.6} />
          Add listing
        </Link>
      </div>

      <label className="flex min-h-[46px] items-center gap-2 rounded-xl border-[1.5px] border-field bg-white px-3 focus-within:border-brand">
        <Icon name="search" size={18} className="shrink-0 text-muted" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search by name or area, e.g. Kinrara"
          aria-label="Search listings"
          className="min-h-[42px] min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-muted"
        />
      </label>

      {shown.length > 0 ? (
        <ul className="grid grid-cols-1 gap-2.5 wide:grid-cols-2">
          {shown.map((listing) => (
            <li key={listing.id}>
              <ListingRow listing={listing} leadCount={leadsForListing(listing, leads, owners).length} />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState>No sample listings match that search. Try “Kinrara” or “Bukit Jalil”.</EmptyState>
      )}
    </div>
  );
}
