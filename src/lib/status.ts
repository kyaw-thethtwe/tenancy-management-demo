import { DEMO_TODAY, formatDate, formatShortDate } from './format';
import type { Lead, LeadSource, Listing } from './types';

export type Tone = 'success' | 'warn' | 'neutral' | 'brand';

export interface Badge {
  label: string;
  tone: Tone;
}

export function availability(listing: Listing): Badge & { long: string } {
  if (listing.status === 'rented') {
    return { label: 'Rented', long: `Rented · free from ${formatDate(listing.availableFrom)}`, tone: 'neutral' };
  }
  if (listing.availableFrom <= DEMO_TODAY) {
    return { label: 'Available now', long: 'Available now', tone: 'success' };
  }
  return {
    label: `Available ${formatShortDate(listing.availableFrom)}`,
    long: `Available from ${formatDate(listing.availableFrom)}`,
    tone: 'success',
  };
}

export function leadStatus(lead: Lead): Badge {
  if (lead.status === 'found') return { label: 'Found a place', tone: 'neutral' };
  if (lead.status === 'check') return { label: 'Still looking?', tone: 'warn' };
  return { label: 'Looking', tone: 'success' };
}

export const SOURCE_LABELS: Record<LeadSource, string> = {
  whatsapp: 'via WhatsApp',
  phone: 'via phone call',
  'lead-form': 'via lead form',
  agent: 'added by you',
};

export function listedSince(listing: Listing, style: 'short' | 'long'): string {
  if (listing.isNew) return style === 'short' ? 'Added today' : 'Added to your listings today';
  return style === 'short' ? `Since ${listing.listedSince}` : `In your listings since ${listing.listedSince}`;
}
