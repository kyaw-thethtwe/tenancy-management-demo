'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { buttonClass, MissingRecord, PageHeading, Photo } from '@/components/ui';
import { formatDate, formatPrice } from '@/lib/format';
import { findOwner } from '@/lib/matching';
import { useNavigation } from '@/lib/navigation';
import type { Lead, Listing, Owner } from '@/lib/types';
import { useResetDemo } from '@/lib/use-reset-demo';
import { useWorkspace } from '@/lib/workspace-store';

interface Parties {
  listing: Listing;
  lead: Lead;
  owner: Owner;
}

function useParties(listingId: string, leadId: string): Parties | null {
  const { listings, leads, owners } = useWorkspace();
  const listing = listings.find((item) => item.id === listingId);
  const lead = leads.find((item) => item.id === leadId);
  const owner = listing && findOwner(owners, listing.ownerId);
  return listing && lead && owner ? { listing, lead, owner } : null;
}

/** The tenancy starts when the unit is free or the lead wants to move in, whichever is later. */
function tenancyStart({ listing, lead }: Parties): string {
  const moveIn = `${lead.moveIn}-01`;
  return listing.availableFrom > moveIn ? listing.availableFrom : moveIn;
}

function Row({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <dt className="text-xs font-semibold text-muted">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

const missing = (listingId: string) => (
  <MissingRecord kind="listing or lead" href={`/listings/${listingId}`} linkLabel="Back to the listing" />
);

export function TenancyConfirmScreen({ listingId, leadId }: { listingId: string; leadId: string }) {
  const nav = useNavigation();
  const parties = useParties(listingId, leadId);
  if (!parties) return missing(listingId);
  const { listing, lead, owner } = parties;

  return (
    <div className="mx-auto flex w-full flex-col gap-3.5 wide:max-w-[640px]">
      <PageHeading
        title="Start tenancy agreement"
        subtitle="Zurely filled this in from the listing and the lead. Check it, then continue."
      />
      <dl className="overflow-hidden rounded-2xl border border-line bg-white">
        <div className="flex items-center gap-3 border-b border-line p-3.5">
          <Photo src={listing.photos[0]} sizes="64px" className="h-14 w-16 rounded-[10px]" />
          <Row label="Property" className="min-w-0">
            <div className="text-base font-extrabold">{listing.name}</div>
            <div className="text-[13px] text-muted">{listing.address}</div>
          </Row>
        </div>
        <Row label="Landlord" className="border-b border-line p-3.5">
          <div className="text-base font-extrabold">{owner.name}</div>
          <div className="text-[13px] text-muted">{owner.phone}</div>
        </Row>
        <Row label="Tenant" className="border-b border-line p-3.5">
          <div className="text-base font-extrabold">{lead.name}</div>
          <div className="text-[13px] text-muted">{lead.phone}</div>
        </Row>
        <div className="grid grid-cols-2">
          <Row label="Monthly rent" className="border-r border-line p-3.5">
            <div className="text-lg font-extrabold text-brand">{formatPrice(listing.price)}</div>
          </Row>
          <Row label="Tenancy starts" className="p-3.5">
            <div className="text-base font-extrabold">{formatDate(tenancyStart(parties))}</div>
          </Row>
        </div>
      </dl>
      <Link href={`/listings/${listing.id}/tenancy/${lead.id}/started`} className={buttonClass('primary', 'lg')}>
        Continue to tenancy agreement
      </Link>
      <button type="button" onClick={() => nav.goBack()} className={buttonClass('secondary')}>
        Back to listing
      </button>
    </div>
  );
}

export function TenancyStartedScreen({ listingId, leadId }: { listingId: string; leadId: string }) {
  const resetDemo = useResetDemo();
  const parties = useParties(listingId, leadId);
  if (!parties) return missing(listingId);
  const { listing, lead, owner } = parties;

  return (
    <div className="mx-auto flex w-full flex-col gap-3.5 wide:max-w-[640px]">
      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-white px-5 py-[26px]">
        <div className="text-xs font-bold uppercase tracking-[0.06em] text-muted">End of concept demo</div>
        <h1 className="text-[22px] font-extrabold leading-[1.3]">
          From here, the agent continues in Zurely’s tenancy agreement workflow.
        </h1>
        <p className="text-[14.5px] leading-[1.55] text-muted">
          Prepare, verify, sign, stamp: with {lead.name}, {owner.name} and {listing.name} already filled in. No agreement
          is generated in this demo.
        </p>
      </div>
      <button type="button" onClick={resetDemo} className={buttonClass('dark', 'lg')}>
        Reset demo for the next agent
      </button>
    </div>
  );
}
