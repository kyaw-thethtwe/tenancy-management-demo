'use client';

import { useState } from 'react';
import { Icon } from '@/components/icon';
import { cn, Field, inputClass, PageHeading, Photo, SectionLabel, SelectField } from '@/components/ui';
import { addListingDefaults, listingFromForm, PET_POLICY_OPTIONS, type ListingFormValues } from '@/lib/forms';
import { NEW_LISTING_PHOTOS } from '@/lib/mock-data';
import { useNavigation } from '@/lib/navigation';
import { AREAS, FURNISHINGS } from '@/lib/types';
import { useWorkspace } from '@/lib/workspace-store';

const cardClass = 'flex flex-col gap-3 rounded-2xl border border-line bg-white p-4';

export function AddListingScreen() {
  const { owners, addListing } = useWorkspace();
  const nav = useNavigation();
  const [values, setValues] = useState<ListingFormValues>(addListingDefaults);
  const set = <K extends keyof ListingFormValues>(key: K, value: ListingFormValues[K]) =>
    setValues((current) => ({ ...current, [key]: value }));

  const save = () => {
    if (!values.confirmed) {
      nav.showToast('Confirm the address at the pin first.');
      return;
    }
    const listing = listingFromForm(values, `listing-${Date.now()}`);
    addListing(listing);
    nav.navigate(`/listings/${listing.id}`, { replace: true, savedBanner: true });
  };

  const numberField = (label: string, key: 'price' | 'beds' | 'baths' | 'parking') => (
    <Field label={label}>
      <input
        type="number"
        inputMode="numeric"
        min={0}
        value={values[key]}
        onChange={(event) => set(key, event.target.value)}
        className={inputClass}
      />
    </Field>
  );

  return (
    <form
      className="mx-auto flex w-full flex-col gap-3.5 wide:max-w-[640px]"
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <PageHeading title="Add listing" subtitle="When you save, Zurely checks your existing leads for this unit." />

      <section aria-labelledby="location-heading" className={cardClass}>
        <SectionLabel as="h2" id="location-heading">
          1 · Location
        </SectionLabel>
        <label className="flex min-h-[46px] items-center gap-2 rounded-[10px] border-[1.5px] border-field px-3 focus-within:border-brand">
          <Icon name="search" size={17} className="shrink-0 text-muted" />
          <input
            type="search"
            value={values.search}
            onChange={(event) => set('search', event.target.value)}
            aria-label="Search address"
            className="min-h-[42px] min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none"
          />
        </label>
        <SimulatedMap />
        <div
          className={cn(
            'flex flex-col gap-2.5 rounded-xl border-[1.5px] p-3',
            values.confirmed ? 'border-success bg-success-tint' : 'border-field bg-white',
          )}
        >
          <div>
            <div className="text-xs font-semibold text-muted">Address at the pin</div>
            <div className="mt-0.5 text-[15px] font-bold leading-[1.4]">{values.address}</div>
          </div>
          {values.confirmed ? (
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-sm font-bold text-success-ink">
                <Icon name="check" size={16} strokeWidth={3} className="text-success" />
                Address confirmed
              </span>
              <button
                type="button"
                onClick={() => set('confirmed', false)}
                className="min-h-9 px-1.5 text-sm font-bold text-brand hover:underline"
              >
                Change
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => set('confirmed', true)}
              className="min-h-11 rounded-[9px] bg-brand text-[14.5px] font-bold text-white hover:bg-brand-strong"
            >
              Confirm this address
            </button>
          )}
        </div>
      </section>

      <section aria-labelledby="rental-heading" className={cardClass}>
        <SectionLabel as="h2" id="rental-heading">
          2 · Rental details
        </SectionLabel>
        <Field label="Property name">
          <input value={values.name} onChange={(event) => set('name', event.target.value)} className={inputClass} />
        </Field>
        <div className="grid grid-cols-2 gap-2.5">
          <SelectField
            label="Area"
            value={values.area}
            options={AREAS.map((area) => ({ value: area, label: area }))}
            onChange={(area) => set('area', area)}
          />
          {numberField('Monthly rent (RM)', 'price')}
          {numberField('Bedrooms', 'beds')}
          {numberField('Bathrooms', 'baths')}
          {numberField('Parking bays', 'parking')}
          <SelectField
            label="Pets allowed"
            value={values.pets}
            options={PET_POLICY_OPTIONS}
            onChange={(pets) => set('pets', pets)}
          />
          <Field label="Available from">
            <input
              type="date"
              value={values.availableFrom}
              onChange={(event) => set('availableFrom', event.target.value)}
              className={inputClass}
            />
          </Field>
          <SelectField
            label="Furnishing"
            value={values.furnishing}
            options={FURNISHINGS.map((furnishing) => ({ value: furnishing, label: furnishing }))}
            onChange={(furnishing) => set('furnishing', furnishing)}
          />
        </div>
        <div className="flex items-center gap-2.5">
          {NEW_LISTING_PHOTOS.map((src) => (
            <Photo key={src} src={src} sizes="64px" className="h-12 w-16 rounded-lg" />
          ))}
          <span className="text-[12.5px] text-muted">{NEW_LISTING_PHOTOS.length} sample photos attached</span>
        </div>
      </section>

      <section aria-labelledby="owner-heading" className={cardClass}>
        <SectionLabel as="h2" id="owner-heading">
          3 · Owner
        </SectionLabel>
        <SelectField
          label="Who owns this unit?"
          value={values.ownerId}
          options={owners.map((owner) => ({ value: owner.id, label: owner.name }))}
          onChange={(ownerId) => set('ownerId', ownerId)}
        />
        <p className="text-[12.5px] text-muted">The owner stays linked to this listing.</p>
      </section>

      <button
        type="submit"
        className={cn(
          'min-h-[50px] rounded-[10px] text-base font-extrabold text-white',
          values.confirmed ? 'bg-brand hover:bg-brand-strong' : 'bg-brand-muted',
        )}
      >
        Save listing &amp; find leads
      </button>
    </form>
  );
}

/** A static drawing standing in for the map picker; there's no maps API in the demo. */
function SimulatedMap() {
  return (
    <div className="relative h-[210px] overflow-hidden rounded-xl border border-line bg-[#eef2ee]">
      <svg
        viewBox="0 0 360 210"
        preserveAspectRatio="xMidYMid slice"
        width="100%"
        height="100%"
        aria-hidden="true"
        className="block"
      >
        <rect width="360" height="210" fill="#EEF2EE" />
        <rect x="214" y="16" width="120" height="66" rx="10" fill="#D3EAD6" />
        <rect x="20" y="16" width="70" height="40" rx="4" fill="#E2E7E3" />
        <rect x="100" y="120" width="56" height="60" rx="4" fill="#E2E7E3" />
        <rect x="196" y="122" width="60" height="70" rx="4" fill="#E2E7E3" />
        <path d="M0 158 L130 132 L360 150" stroke="#F1D79B" strokeWidth="15" fill="none" />
        <path d="M44 0 L74 210" stroke="#FFFFFF" strokeWidth="9" fill="none" />
        <path d="M0 64 L360 80" stroke="#FFFFFF" strokeWidth="8" fill="none" />
        <path d="M186 0 L176 210" stroke="#FFFFFF" strokeWidth="7" fill="none" />
        <path d="M84 104 L300 112" stroke="#FFFFFF" strokeWidth="4" fill="none" />
        <path d="M128 20 L140 200" stroke="#FFFFFF" strokeWidth="4" fill="none" />
        <path d="M262 112 L272 210" stroke="#FFFFFF" strokeWidth="4" fill="none" />
        <text x="306" y="146" fontSize="11" fontWeight="700" fill="#7A5F22">
          LDP
        </text>
        <text x="192" y="60" fontSize="9.5" fill="#55677A">
          Jalan BK 5
        </text>
        <text x="232" y="52" fontSize="9.5" fontWeight="600" fill="#2F6B40">
          Taman Kinrara
        </text>
        <text x="14" y="198" fontSize="10" fontWeight="700" fill="#55677A">
          BANDAR KINRARA
        </text>
      </svg>
      <svg
        width="34"
        height="44"
        viewBox="0 0 34 44"
        aria-hidden="true"
        className="absolute left-1/2 top-1/2 -ml-[17px] -mt-[42px]"
      >
        <path d="M17 43C17 43 32 27 32 16A15 15 0 002 16C2 27 17 43 17 43Z" fill="#1548AA" stroke="#FFFFFF" strokeWidth="2" />
        <circle cx="17" cy="16" r="5.5" fill="#FFFFFF" />
      </svg>
      <span className="absolute bottom-2 right-2 rounded-md bg-white/92 px-[7px] py-[3px] text-[11px] font-semibold text-muted">
        Simulated map
      </span>
    </div>
  );
}
