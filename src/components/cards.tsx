import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { formatNumber, formatPrice, formatRinggit, monthName, pluralize } from '@/lib/format';
import type { ListingMatch, MatchNote } from '@/lib/matching';
import { availability, leadStatus, listedSince } from '@/lib/status';
import type { Lead, Listing } from '@/lib/types';
import { Icon } from './icon';
import { Avatar, buttonClass, Chip, cn, Photo } from './ui';

export function SinceLine({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-brand">
      <Icon name="clock" size={14} />
      {children}
    </div>
  );
}

const NOTE_META: Record<MatchNote['type'], { icon: string; kind: string }> = {
  'trade-off': { icon: '!', kind: 'Trade-off' },
  'to-confirm': { icon: '?', kind: 'To confirm' },
};

export function noteSummary(note: MatchNote): string {
  return `${NOTE_META[note.type].kind}: ${note.title}`;
}

export function NoteBox({ note }: { note: MatchNote }) {
  const meta = NOTE_META[note.type];
  return (
    <div className="flex items-start gap-2.5 rounded-xl bg-warn-soft px-3 py-2.5">
      <span
        aria-hidden="true"
        className="mt-px flex size-[22px] shrink-0 items-center justify-center rounded-full bg-warn text-[13px] font-extrabold text-white"
      >
        {meta.icon}
      </span>
      <p className="min-w-0 text-[13.5px] leading-[1.45] text-warn-ink">
        <strong>
          {meta.kind}: {note.title}.
        </strong>{' '}
        {note.text}
      </p>
    </div>
  );
}

export function LeadRow({ lead, matchCount, highlighted }: { lead: Lead; matchCount: number; highlighted: boolean }) {
  const status = leadStatus(lead);
  const paused = lead.status === 'found';
  const summary = `${lead.areas.join(', ') || 'Any area'} · up to ${formatRinggit(lead.budget)} · ${monthName(lead.moveIn).slice(0, 3)} move-in`;
  const matchLabel = paused
    ? 'Matching paused'
    : matchCount
      ? pluralize(matchCount, 'potential match', 'potential matches')
      : 'No matches yet';

  return (
    <Link
      href={`/leads/${lead.id}`}
      className={cn(
        'flex h-full items-start gap-3 rounded-[14px] border-[1.5px] bg-white p-3.5',
        highlighted ? 'border-success' : 'border-line hover:border-line-strong',
      )}
    >
      <Avatar name={lead.name} />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex items-baseline justify-between gap-2">
          <span className="text-[15.5px] font-extrabold">{lead.name}</span>
          <span className="whitespace-nowrap text-xs text-muted">{lead.enquiredLabel}</span>
        </span>
        <span className="text-[13.5px] leading-[1.4] text-ink-soft">{summary}</span>
        <span className="mt-1 flex flex-wrap gap-1.5">
          <Chip tone={status.tone}>{status.label}</Chip>
          <Chip tone={paused || !matchCount ? 'neutral' : 'brand'}>{matchLabel}</Chip>
        </span>
      </span>
    </Link>
  );
}

export function ListingRow({ listing, leadCount }: { listing: Listing; leadCount: number }) {
  const avail = availability(listing);
  return (
    <Link
      href={`/listings/${listing.id}`}
      className={cn(
        'flex h-full items-stretch gap-3 rounded-[14px] border-[1.5px] bg-white p-2.5',
        listing.isNew ? 'border-success' : 'border-line hover:border-line-strong',
      )}
    >
      <Photo src={listing.photos[0]} sizes="96px" className="size-24 rounded-[10px]" />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex items-start justify-between gap-2">
          <span className="text-[15px] font-extrabold leading-[1.3]">{listing.name}</span>
          <span className="whitespace-nowrap text-[15px] font-extrabold text-brand">{formatPrice(listing.price)}</span>
        </span>
        <span className="text-[12.5px] text-muted">
          {listing.area} · {listing.beds} bed · {listedSince(listing, 'short')}
        </span>
        <span className="mt-auto flex flex-wrap gap-1.5">
          <Chip tone={avail.tone}>{avail.label}</Chip>
          {leadCount > 0 && <Chip tone="brand">{pluralize(leadCount, 'potential lead')}</Chip>}
        </span>
      </span>
    </Link>
  );
}

export function MatchCard({
  match,
  shortlisted,
  onToggleShortlist,
}: {
  match: ListingMatch;
  shortlisted: boolean;
  onToggleShortlist: () => void;
}) {
  const { listing, result } = match;
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white wide:flex-row">
      <div className="relative h-[150px] w-full shrink-0 wide:h-auto wide:min-h-[240px] wide:w-[250px]">
        <Image
          src={listing.photos[0]}
          alt=""
          fill
          sizes="(min-width: 860px) 250px, 100vw"
          className="object-cover"
        />
        <span className="absolute left-3 top-3 rounded-lg bg-white/95 px-[9px] py-[5px] text-xs font-bold">
          {availability(listing).label}
        </span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-[11px] px-4 pb-4 pt-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-[16.5px] font-extrabold">{listing.name}</h3>
            <p className="mt-[3px] text-[13px] text-muted">
              {listing.area} · {listing.beds} bed · {listing.baths} bath · {formatNumber(listing.sqft)} sq ft
            </p>
          </div>
          <div className="shrink-0 text-right">
            <div className="text-[17px] font-extrabold text-brand">{formatPrice(listing.price)}</div>
            <div className="text-[11.5px] text-muted">per month</div>
          </div>
        </div>
        <SinceLine>{listedSince(listing, 'long')}</SinceLine>
        <ul aria-label="What fits" className="flex flex-wrap gap-1.5">
          {result.fits.map((fit) => (
            <li
              key={fit}
              className="inline-flex items-center gap-1 rounded-full bg-success-soft py-[5px] pl-[7px] pr-[9px] text-[12.5px] font-bold text-success-ink"
            >
              <Icon name="check" size={13} strokeWidth={3} className="text-success" />
              {fit}
            </li>
          ))}
        </ul>
        {result.notes.map((note) => (
          <NoteBox key={note.title} note={note} />
        ))}
        <div className="mt-auto flex gap-2">
          <button
            type="button"
            aria-pressed={shortlisted}
            onClick={onToggleShortlist}
            className={
              shortlisted
                ? 'inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-[9px] border-[1.5px] border-success-ink bg-success-soft text-[14.5px] font-bold text-success-ink'
                : buttonClass('secondary', 'md', 'flex-1')
            }
          >
            <Icon name={shortlisted ? 'check' : 'plus'} size={16} strokeWidth={shortlisted ? 2.6 : 2.2} />
            {shortlisted ? 'Shortlisted' : 'Shortlist'}
          </button>
          <Link href={`/listings/${listing.id}`} className={buttonClass('primary', 'md', 'flex-1')}>
            View listing
            <Icon name="arrow" size={16} strokeWidth={2.4} />
          </Link>
        </div>
      </div>
    </article>
  );
}

/** One of an owner's properties. `detailed` adds the potential-lead count. */
export function OwnerPropertyRow({
  listing,
  leadCount,
  detailed = false,
}: {
  listing: Listing;
  leadCount: number;
  detailed?: boolean;
}) {
  return (
    <Link
      href={`/listings/${listing.id}`}
      className={cn(
        'flex w-full items-center border border-line text-left',
        detailed ? 'gap-3 rounded-[14px] bg-white p-2.5' : 'gap-2.5 rounded-xl bg-surface-alt p-2',
      )}
    >
      <Photo
        src={listing.photos[0]}
        sizes={detailed ? '84px' : '54px'}
        className={detailed ? 'h-[72px] w-[84px] rounded-[10px]' : 'size-[54px] rounded-lg'}
      />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className={cn('font-extrabold', detailed ? 'text-[15px]' : 'text-sm')}>{listing.name}</span>
        <span className={cn('text-muted', detailed ? 'text-[13px]' : 'text-[12.5px]')}>
          {formatPrice(listing.price)} · {availability(listing).label}
        </span>
        {detailed && (
          <span className="text-[12.5px] font-bold text-brand">
            {leadCount ? pluralize(leadCount, 'potential lead') : 'No matching leads yet'}
          </span>
        )}
      </span>
      <Icon name="chevron" size={detailed ? 18 : 16} strokeWidth={2.4} className="shrink-0 text-brand" />
    </Link>
  );
}
