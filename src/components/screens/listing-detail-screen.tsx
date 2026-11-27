'use client';

import Link from 'next/link';
import { useState } from 'react';
import { noteSummary, SinceLine } from '@/components/cards';
import { Icon } from '@/components/icon';
import {
  Avatar,
  Chip,
  cn,
  emphasisInputClass,
  Fact,
  Field,
  inputClass,
  MissingRecord,
  Photo,
  SectionLabel,
  buttonClass,
  selectClass,
  textButtonClass,
  TONE_TEXT,
} from '@/components/ui';
import { firstName, formatNumber, formatPrice, lowerFirst, pluralize } from '@/lib/format';
import { findOwner, leadsForListing, type LeadMatch } from '@/lib/matching';
import { useNavigation } from '@/lib/navigation';
import { availability, leadStatus, listedSince } from '@/lib/status';
import type { Listing, ListingStatus } from '@/lib/types';
import { useWorkspace } from '@/lib/workspace-store';

interface RentEdit {
  price: string;
  status: ListingStatus;
  availableFrom: string;
}

const cardClass = 'flex flex-col gap-3 rounded-2xl border border-line bg-white p-4';

export function ListingDetailScreen({ listingId }: { listingId: string }) {
  const { listings, leads, owners, updateListing } = useWorkspace();
  const nav = useNavigation();
  const [photoIndex, setPhotoIndex] = useState(0);
  const [edit, setEdit] = useState<RentEdit | null>(null);
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);

  const listing = listings.find((item) => item.id === listingId);
  if (!listing) return <MissingRecord kind="listing" href="/listings" linkLabel="Back to My Listings" />;

  const owner = findOwner(owners, listing.ownerId);
  const avail = availability(listing);
  const potential = leadsForListing(listing, leads, owners);
  const selected = potential.find((match) => match.lead.id === selectedLeadId) ?? null;
  const justSaved = nav.savedBanner && !!listing.isNew;
  const photo = listing.photos[Math.min(photoIndex, listing.photos.length - 1)];

  const saveEdit = (values: RentEdit) => {
    const price = Number.parseInt(values.price.replace(/[^0-9]/g, ''), 10);
    updateListing(listing.id, {
      price: Number.isNaN(price) ? listing.price : price,
      status: values.status,
      availableFrom: values.availableFrom || listing.availableFrom,
    });
    setEdit(null);
    setSelectedLeadId(null);
    nav.showToast(`Saved. ${listing.name} is updated everywhere it appears, and its matches were re-checked.`);
  };

  const startTenancy = () => {
    if (selected) nav.navigate(`/listings/${listing.id}/tenancy/${selected.lead.id}`);
  };

  return (
    <div className="flex flex-col gap-4">
      {justSaved && (
        <div className="flex items-start gap-3 rounded-[14px] bg-ink px-4 py-3.5 text-white">
          <Icon name="check" size={22} strokeWidth={2.8} className="mt-px shrink-0 text-success" />
          <p className="text-[14.5px] leading-[1.45]">
            <strong>Listing saved.</strong> Zurely checked your existing leads and found {potential.length} who may
            want this unit.
          </p>
        </div>
      )}

      <div className="flex flex-col gap-5 wide:flex-row wide:items-start">
        <section aria-labelledby="listing-name" className="flex min-w-0 flex-col gap-3 wide:flex-1">
          <Photo
            src={photo}
            alt={listing.name}
            sizes="(min-width: 1200px) 700px, (min-width: 860px) 60vw, 100vw"
            className="h-[240px] w-full rounded-2xl wide:h-[380px]"
            preload
          />
          {listing.photos.length > 1 && (
            <div className="flex gap-2">
              {listing.photos.map((src, index) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setPhotoIndex(index)}
                  aria-label={`Show photo ${index + 1}`}
                  aria-pressed={src === photo}
                  className={cn(
                    'overflow-hidden rounded-[10px] border-[2.5px]',
                    src === photo ? 'border-brand' : 'border-transparent',
                  )}
                >
                  <Photo src={src} sizes="76px" className="h-[58px] w-[76px]" />
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-col gap-1.5 rounded-2xl border border-line bg-white p-4">
            <h1 id="listing-name" className="text-[22px] font-extrabold tracking-[-0.01em]">
              {listing.name}
            </h1>
            <p className="text-sm text-muted">{listing.address}</p>
            <div className="mt-0.5">
              <SinceLine>{listedSince(listing, 'long')}</SinceLine>
            </div>
          </div>

          <div className={cardClass}>
            <SectionLabel as="h2">Property details</SectionLabel>
            <div className="grid grid-cols-2 gap-x-4 gap-y-3">
              <Fact label="Bedrooms">{listing.beds}</Fact>
              <Fact label="Bathrooms">{listing.baths}</Fact>
              <Fact label="Size">{formatNumber(listing.sqft)} sq ft</Fact>
              <Fact label="Furnishing">{listing.furnishing}</Fact>
              <Fact label="Parking">{pluralize(listing.parking, 'bay')}</Fact>
              <Fact label="Pets" valueClassName={listing.pets ? undefined : 'text-warn-ink-strong'}>
                {listing.pets === 'yes' ? 'Allowed' : listing.pets === 'no' ? 'Not allowed' : 'Not recorded'}
              </Fact>
            </div>
          </div>
        </section>

        <div className="flex flex-col gap-3 wide:w-[400px] wide:shrink-0">
          <section aria-labelledby="rent-heading" className={cardClass}>
            <div className="flex items-center justify-between">
              <SectionLabel as="h2" id="rent-heading">
                Rent &amp; availability
              </SectionLabel>
              {!edit && (
                <button
                  type="button"
                  onClick={() =>
                    setEdit({ price: String(listing.price), status: listing.status, availableFrom: listing.availableFrom })
                  }
                  className={textButtonClass}
                >
                  <Icon name="edit" size={15} />
                  Edit
                </button>
              )}
            </div>
            {edit ? (
              <RentEditForm
                values={edit}
                onChange={setEdit}
                onCancel={() => setEdit(null)}
                onSave={() => saveEdit(edit)}
              />
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="text-xs font-semibold text-muted">Monthly rent</div>
                  <div className="text-[22px] font-extrabold text-brand">{formatPrice(listing.price)}</div>
                </div>
                <div>
                  <div className="mb-[5px] text-xs font-semibold text-muted">Availability</div>
                  <Chip tone={avail.tone} size="md">
                    {avail.long}
                  </Chip>
                </div>
              </div>
            )}
          </section>

          {owner && (
            <section aria-labelledby="owner-heading" className={cardClass}>
              <SectionLabel as="h2" id="owner-heading">
                Owner
              </SectionLabel>
              <div className="flex items-center gap-3">
                <Avatar name={owner.name} tone="owner" />
                <div className="min-w-0 flex-1">
                  <div className="text-[15.5px] font-extrabold">{owner.name}</div>
                  <div className="text-[13px] text-muted">{owner.phone}</div>
                </div>
                <button
                  type="button"
                  aria-label="Message owner on WhatsApp"
                  onClick={() => nav.showToast(`Opens a WhatsApp chat with ${owner.name}. (Simulated in this demo.)`)}
                  className="flex size-11 items-center justify-center rounded-[9px] border-[1.5px] border-line-strong bg-white hover:bg-canvas"
                >
                  <Icon name="chat" size={18} strokeWidth={2.1} />
                </button>
              </div>
              <Link href={`/owners/${owner.id}`} className={buttonClass('secondary', 'sm')}>
                Open owner
              </Link>
            </section>
          )}

          <section
            aria-labelledby="potential-leads-heading"
            className={cn(
              'flex flex-col gap-2.5 rounded-2xl border-[1.5px] bg-white p-4',
              justSaved ? 'border-success' : 'border-line',
            )}
          >
            <div className="flex items-baseline justify-between gap-2">
              <h2 id="potential-leads-heading" className="text-[17px] font-extrabold">
                {potential.length ? pluralize(potential.length, 'potential lead') : 'Potential leads'}
              </h2>
              <span className="text-[12.5px] text-muted">From your leads</span>
            </div>
            <p className="text-[13px] leading-[1.5] text-muted">
              {potential.length
                ? 'Select the lead who agreed, then start the tenancy agreement.'
                : noLeadsText(listing)}
            </p>
            {potential.length > 0 && (
              <ul className="flex flex-col gap-2.5">
                {potential.map((match) => (
                  <PotentialLeadRow
                    key={match.lead.id}
                    match={match}
                    selected={match.lead.id === selectedLeadId}
                    onSelect={() => setSelectedLeadId(match.lead.id === selectedLeadId ? null : match.lead.id)}
                  />
                ))}
              </ul>
            )}
            <button
              type="button"
              onClick={startTenancy}
              disabled={!selected}
              className={cn(
                'mt-1 inline-flex min-h-12 items-center justify-center gap-2 rounded-[9px] px-4 text-[15px] font-extrabold',
                selected ? 'bg-brand text-white hover:bg-brand-strong' : 'bg-disabled text-muted',
              )}
            >
              <Icon name="document" size={18} strokeWidth={2.1} />
              {selected
                ? `Start Tenancy Agreement with ${firstName(selected.lead.name)}`
                : potential.length
                  ? 'Select a lead to start a TA'
                  : 'Start Tenancy Agreement'}
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}

function noLeadsText(listing: Listing): string {
  return listing.status === 'rented'
    ? 'Marked as rented. Set it to available to match it with your leads.'
    : 'None of your current leads fit this unit yet. New leads are checked against it automatically.';
}

function RentEditForm({
  values,
  onChange,
  onCancel,
  onSave,
}: {
  values: RentEdit;
  onChange: (values: RentEdit) => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        onSave();
      }}
    >
      <Field label="Monthly rent (RM)">
        <input
          type="number"
          inputMode="numeric"
          min={0}
          value={values.price}
          onChange={(event) => onChange({ ...values, price: event.target.value })}
          className={emphasisInputClass}
          autoFocus
        />
      </Field>
      <div className="grid grid-cols-2 gap-2.5">
        <Field label="Status">
          <select
            value={values.status}
            onChange={(event) => onChange({ ...values, status: event.target.value as ListingStatus })}
            className={selectClass}
          >
            <option value="available">Available</option>
            <option value="rented">Rented</option>
          </select>
        </Field>
        <Field label="Available from">
          <input
            type="date"
            value={values.availableFrom}
            onChange={(event) => onChange({ ...values, availableFrom: event.target.value })}
            className={inputClass}
          />
        </Field>
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={onCancel} className={buttonClass('secondary', 'md', 'flex-1')}>
          Cancel
        </button>
        <button type="submit" className={buttonClass('primary', 'md', 'flex-1')}>
          Save
        </button>
      </div>
    </form>
  );
}

function PotentialLeadRow({ match, selected, onSelect }: { match: LeadMatch; selected: boolean; onSelect: () => void }) {
  const { lead, result } = match;
  const status = leadStatus(lead);
  return (
    <li
      className={cn(
        'flex items-stretch overflow-hidden rounded-xl border-[1.5px]',
        selected ? 'border-brand bg-brand-tint' : 'border-line bg-white',
      )}
    >
      <button
        type="button"
        aria-pressed={selected}
        onClick={onSelect}
        className="flex min-w-0 flex-1 items-start gap-2.5 px-3 py-[11px] text-left"
      >
        <span
          aria-hidden="true"
          className={cn(
            'mt-px flex size-5 shrink-0 items-center justify-center rounded-full border-2',
            selected ? 'border-brand' : 'border-line-strong',
          )}
        >
          {selected && <span className="size-2.5 rounded-full bg-brand" />}
        </span>
        <span className="flex min-w-0 flex-col gap-[3px]">
          <span className="text-[15px] font-extrabold">{lead.name}</span>
          <span className="text-[12.5px] text-muted">
            Enquired {lowerFirst(lead.enquiredLabel)} ·{' '}
            <span className={cn('font-bold', TONE_TEXT[status.tone])}>{status.label}</span>
          </span>
          <span className={cn('text-[13px] leading-[1.4]', result.notes.length ? 'text-warn-ink' : 'text-success-ink')}>
            {result.notes.length
              ? result.notes.map(noteSummary).join(' · ')
              : `Fits everything ${firstName(lead.name)} asked for`}
          </span>
        </span>
      </button>
      <Link
        href={`/leads/${lead.id}`}
        aria-label={`Open ${lead.name}`}
        className="flex w-[46px] shrink-0 items-center justify-center border-l border-line text-brand"
      >
        <Icon name="chevron" size={18} strokeWidth={2.4} />
      </Link>
    </li>
  );
}
