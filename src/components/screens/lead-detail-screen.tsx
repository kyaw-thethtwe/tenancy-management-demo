'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { MatchCard } from '@/components/cards';
import { Icon } from '@/components/icon';
import { Avatar, buttonClass, Chip, EmptyState, MissingRecord, SectionLabel, textButtonClass } from '@/components/ui';
import { firstName, formatNumber, formatRinggit, lowerFirst, monthLabel, pluralize } from '@/lib/format';
import { matchesForLead, petWord } from '@/lib/matching';
import { PORTFOLIO_SIZE } from '@/lib/mock-data';
import { useNavigation } from '@/lib/navigation';
import { leadStatus, SOURCE_LABELS } from '@/lib/status';
import { useWorkspace } from '@/lib/workspace-store';

function Requirement({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="rounded-xl border border-line px-3 py-[9px]">
      <dt className="text-[11.5px] font-semibold text-muted">{label}</dt>
      <dd className="mt-px text-sm font-bold">{children}</dd>
    </div>
  );
}

export function LeadDetailScreen({ leadId }: { leadId: string }) {
  const { leads, listings, owners, shortlists, toggleShortlist, clearShortlist } = useWorkspace();
  const nav = useNavigation();
  const lead = leads.find((item) => item.id === leadId);
  if (!lead) return <MissingRecord kind="lead" href="/leads" linkLabel="Back to My Leads" />;

  const first = firstName(lead.name);
  const status = leadStatus(lead);
  const paused = lead.status === 'found';
  const matches = matchesForLead(lead, listings, owners);
  const shortlisted = shortlists[lead.id] ?? [];
  const shortlistCount = matches.filter((match) => shortlisted.includes(match.listing.id)).length;
  const received = `${lead.source === 'lead-form' ? 'Submitted through your lead form' : 'Received'} ${lowerFirst(lead.enquiredLabel)}`;

  const sendShortlist = () => {
    nav.showToast(`Sent ${pluralize(shortlistCount, 'unit')} to ${first} on WhatsApp. (Simulated in this demo.)`);
    clearShortlist(lead.id);
  };

  return (
    <div className="flex flex-col gap-5 wide:flex-row wide:items-start">
      <section
        aria-labelledby="lead-name"
        className="flex flex-col gap-[18px] rounded-2xl border border-line bg-white p-[18px] wide:w-[380px] wide:shrink-0"
      >
        <div className="flex items-center gap-3">
          <Avatar name={lead.name} size="lg" />
          <div className="min-w-0 flex-1">
            <h1 id="lead-name" className="text-xl font-extrabold tracking-[-0.01em]">
              {lead.name}
            </h1>
            <p className="mt-0.5 text-[13px] text-muted">
              {lead.phone} · {SOURCE_LABELS[lead.source]}
            </p>
          </div>
          <Chip tone={status.tone}>{status.label}</Chip>
        </div>

        {lead.status === 'check' && (
          <p className="rounded-xl bg-warn-soft px-3 py-2.5 text-[13.5px] leading-[1.45] text-warn-ink">
            Enquired {lead.enquiredLabel}. Check {first} is still looking before sending units.
          </p>
        )}

        <div className="flex flex-col gap-2">
          <SectionLabel as="h2">{lead.enquiry ? `${first}’s enquiry` : 'How this lead came in'}</SectionLabel>
          {lead.enquiry ? (
            <figure className="rounded-[4px_16px_16px_16px] border border-line bg-canvas px-4 py-3.5">
              <blockquote className="text-base font-medium leading-[1.5]">“{lead.enquiry}”</blockquote>
              <figcaption className="mt-2 text-xs text-muted">{received}</figcaption>
            </figure>
          ) : (
            <p className="rounded-xl border border-line bg-canvas px-3.5 py-3 text-sm text-muted">{received}. Details below.</p>
          )}
        </div>

        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <SectionLabel as="h2">What {first} needs</SectionLabel>
            <Link href={`/leads/${lead.id}/edit`} className={textButtonClass}>
              <Icon name="edit" size={15} />
              Edit requirements
            </Link>
          </div>
          <dl className="grid grid-cols-2 gap-2">
            <Requirement label="Area">{lead.areas.join(', ') || 'Any'}</Requirement>
            <Requirement label="Budget">Up to {formatRinggit(lead.budget)}</Requirement>
            <Requirement label="Household">
              {pluralize(lead.people, 'person', 'people')}
              {lead.pet && ` + ${petWord(lead.pet)}`}
            </Requirement>
            <Requirement label="Parking">{lead.parking ? pluralize(lead.parking, 'bay') : 'Not needed'}</Requirement>
            <Requirement label="Move-in">{monthLabel(lead.moveIn)}</Requirement>
            <Requirement label="Bedrooms">{lead.beds ? `${lead.beds} or more` : 'Any'}</Requirement>
          </dl>
        </div>

        <button
          type="button"
          onClick={() => nav.showToast(`Opens a WhatsApp chat with ${lead.name}. (Simulated in this demo.)`)}
          className={buttonClass('secondary', 'md', 'w-full')}
        >
          <Icon name="chat" size={17} strokeWidth={2.1} />
          Message {first} on WhatsApp
        </button>
      </section>

      <section aria-labelledby="matches-heading" className="flex min-w-0 flex-col gap-3.5 wide:flex-1">
        <div>
          <h2 id="matches-heading" className="text-xl font-extrabold tracking-[-0.01em]">
            {paused
              ? 'Matching paused'
              : matches.length
                ? pluralize(matches.length, 'potential match', 'potential matches')
                : 'No matches yet'}
          </h2>
          <p className="mt-[3px] text-[13.5px] leading-[1.45] text-muted">
            {paused ? `${first} has found a place.` : `Searched all ${formatNumber(PORTFOLIO_SIZE)} of your listings.`}
          </p>
        </div>

        {matches.map((match) => (
          <MatchCard
            key={match.listing.id}
            match={match}
            shortlisted={shortlisted.includes(match.listing.id)}
            onToggleShortlist={() => toggleShortlist(lead.id, match.listing.id)}
          />
        ))}

        {matches.length === 0 && (
          <EmptyState>
            {paused
              ? `${first} is marked as found a place, so Zurely stops matching.`
              : `Nothing in your listings fits ${first} yet. Zurely will flag ${first} when you add a listing that does.`}
          </EmptyState>
        )}

        {shortlistCount > 0 && (
          <div className="sticky bottom-20 z-[4] flex items-center gap-3 rounded-[14px] bg-ink py-2.5 pl-4 pr-2.5 text-white shadow-[0_8px_24px_rgba(16,54,92,0.25)] wide:bottom-5">
            <span className="flex-1 text-sm font-bold">{pluralize(shortlistCount, 'unit')} shortlisted</span>
            <button
              type="button"
              onClick={sendShortlist}
              className="inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-[9px] bg-success px-3.5 text-sm font-extrabold text-ink"
            >
              <Icon name="chat" size={16} />
              Send to {first}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
