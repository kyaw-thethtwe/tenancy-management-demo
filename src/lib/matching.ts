import {
  addDays,
  firstName,
  formatDate,
  formatRinggit,
  monthEnd,
  monthName,
  pluralize,
} from './format';
import type { Area, Lead, Listing, Owner, Pet } from './types';

/** Areas close enough to offer as a trade-off when a lead didn't name them. */
export const NEARBY_AREAS: Record<Area, readonly Area[]> = {
  'Bukit Jalil': ['Sri Petaling', 'Kinrara'],
  Kinrara: ['Puchong', 'Bukit Jalil'],
  Puchong: ['Kinrara'],
  'Sri Petaling': ['Bukit Jalil', 'Cheras'],
  Cheras: ['Sri Petaling'],
  'Mont Kiara': [],
};

/** A unit up to this share over budget is still offered, flagged as a trade-off. */
const BUDGET_STRETCH = 0.06;
/** A unit free up to this many days after the lead's move-in month is still offered. */
const MOVE_IN_GRACE_DAYS = 31;
/** More caveats than this and the unit isn't worth sending. */
const MAX_NOTES = 2;

export interface MatchNote {
  type: 'trade-off' | 'to-confirm';
  title: string;
  text: string;
}

export interface MatchResult {
  /** Requirements the unit meets, in display order. */
  fits: string[];
  notes: MatchNote[];
  /** Lower is a better fit; used for ranking. */
  penalty: number;
}

export function petWord(pet: Pet): string {
  return pet === 'other' ? 'pet' : pet;
}

/** Returns how well `listing` fits `lead`, or `null` when it shouldn't be offered at all. */
export function matchLeadToListing(lead: Lead, listing: Listing, ownerName: string): MatchResult | null {
  if (listing.status !== 'available') return null;

  const first = firstName(lead.name);
  const fits: string[] = [];
  const notes: MatchNote[] = [];
  let penalty = 0;

  if (lead.areas.includes(listing.area)) {
    fits.push(`In ${listing.area}`);
  } else {
    const near = lead.areas.find((area) => NEARBY_AREAS[area].includes(listing.area));
    if (!near) return null;
    notes.push({
      type: 'trade-off',
      title: 'nearby, not a named area',
      text: `${listing.area} is next to ${near}. Worth offering if ${first} is flexible.`,
    });
    penalty += 3;
  }

  const headroom = lead.budget - listing.price;
  if (headroom >= 100) {
    fits.push(`${formatRinggit(headroom)} under budget`);
  } else if (headroom >= 0) {
    fits.push('Within budget');
  } else if (-headroom <= Math.round(lead.budget * BUDGET_STRETCH)) {
    notes.push({
      type: 'trade-off',
      title: `${formatRinggit(-headroom)} over budget`,
      text: `${first}’s budget is up to ${formatRinggit(lead.budget)}.`,
    });
    penalty += 2;
  } else {
    return null;
  }

  if (lead.beds && listing.beds < lead.beds) return null;

  if (lead.pet) {
    const word = petWord(lead.pet);
    if (listing.pets === 'yes') {
      fits.push(`${word[0].toUpperCase()}${word.slice(1)}s allowed`);
    } else if (listing.pets === 'no') {
      return null;
    } else {
      notes.push({
        type: 'to-confirm',
        title: 'pet policy',
        text: `No pet policy recorded. Ask owner ${ownerName} if a ${word} is OK.`,
      });
      penalty += 1;
    }
  }

  if (lead.parking > 0) {
    if (listing.parking >= lead.parking) {
      fits.push(pluralize(lead.parking, 'parking bay'));
    } else {
      notes.push({
        type: 'trade-off',
        title: `only ${listing.parking} parking bay recorded`,
        text: `${first} needs ${lead.parking}. Ask ${ownerName} about another bay.`,
      });
      penalty += 2;
    }
  }

  const moveInEnd = monthEnd(lead.moveIn);
  if (listing.availableFrom <= moveInEnd) {
    fits.push(`${monthName(lead.moveIn)} move-in`);
  } else if (listing.availableFrom <= addDays(moveInEnd, MOVE_IN_GRACE_DAYS)) {
    notes.push({
      type: 'trade-off',
      title: `available from ${formatDate(listing.availableFrom)}`,
      text: `${first} wants to move in ${monthName(lead.moveIn)}.`,
    });
    penalty += 2;
  } else {
    return null;
  }

  if (notes.length > MAX_NOTES) return null;
  return { fits, notes, penalty };
}

export function findOwner(owners: Owner[], ownerId: string): Owner | undefined {
  return owners.find((owner) => owner.id === ownerId);
}

function ownerNameFor(owners: Owner[], listing: Listing): string {
  return findOwner(owners, listing.ownerId)?.name ?? 'the owner';
}

const byPenalty = (a: { result: MatchResult }, b: { result: MatchResult }) => a.result.penalty - b.result.penalty;

export interface ListingMatch {
  listing: Listing;
  result: MatchResult;
}

/** Listings worth sending to `lead`, best first. Leads who found a place get none. */
export function matchesForLead(lead: Lead, listings: Listing[], owners: Owner[]): ListingMatch[] {
  if (lead.status === 'found') return [];
  return listings
    .map((listing) => ({ listing, result: matchLeadToListing(lead, listing, ownerNameFor(owners, listing)) }))
    .filter((match): match is ListingMatch => match.result !== null)
    .sort(byPenalty);
}

export interface LeadMatch {
  lead: Lead;
  result: MatchResult;
}

/** Leads who may want `listing`, best first. */
export function leadsForListing(listing: Listing, leads: Lead[], owners: Owner[]): LeadMatch[] {
  const ownerName = ownerNameFor(owners, listing);
  return leads
    .filter((lead) => lead.status !== 'found')
    .map((lead) => ({ lead, result: matchLeadToListing(lead, listing, ownerName) }))
    .filter((match): match is LeadMatch => match.result !== null)
    .sort(byPenalty);
}
