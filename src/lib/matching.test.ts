import assert from 'node:assert/strict';
import test from 'node:test';
import { formatShortDate } from './format';
import { addListingDefaults, listingFromForm } from './forms';
import { leadsForListing, matchesForLead, matchLeadToListing } from './matching';
import { SEED_LEADS, SEED_LISTINGS, SEED_OWNERS } from './mock-data';
import type { Lead, Listing } from './types';

const lead = (id: string): Lead => {
  const found = SEED_LEADS.find((item) => item.id === id);
  assert.ok(found, `missing lead ${id}`);
  return found;
};
const listing = (id: string): Listing => {
  const found = SEED_LISTINGS.find((item) => item.id === id);
  assert.ok(found, `missing listing ${id}`);
  return found;
};

test('Aisyah gets the three matches from the demo script, best first', () => {
  const matches = matchesForLead(lead('a1'), SEED_LISTINGS, SEED_OWNERS);
  assert.deepEqual(
    matches.map((match) => match.listing.name),
    ['Kinrara Residence', 'Bukit Jalil Condo', 'Petaling Heights Residence'],
  );

  const [kinrara] = matches;
  assert.deepEqual(kinrara.result.fits, ['In Kinrara', 'RM200 under budget', '2 parking bays', 'January move-in']);
  assert.deepEqual(kinrara.result.notes, [
    {
      type: 'to-confirm',
      title: 'pet policy',
      text: 'No pet policy recorded. Ask owner Lim Mei Ling if a cat is OK.',
    },
  ]);
});

test('a nearby area is offered as a trade-off, not a fit', () => {
  const result = matchLeadToListing(lead('a1'), listing('l3'), 'Tan Sook Yee');
  assert.ok(result);
  assert.equal(result.notes[0].title, 'nearby, not a named area');
  assert.equal(result.notes[0].text, 'Sri Petaling is next to Bukit Jalil. Worth offering if Aisyah is flexible.');
});

test('Kinrara Residence lists its potential leads, best first', () => {
  const leads = leadsForListing(listing('l1'), SEED_LEADS, SEED_OWNERS);
  assert.deepEqual(
    leads.map((match) => match.lead.name),
    ['Daniel Wong', 'Aisyah Rahman', 'Nurul Huda', 'Siti Aminah'],
  );
});

test('rented listings and leads who found a place never match', () => {
  assert.equal(matchLeadToListing(lead('a7'), listing('l7'), 'Tan Sook Yee'), null);
  assert.deepEqual(matchesForLead(lead('a6'), SEED_LISTINGS, SEED_OWNERS), []);
});

test('rent up to 6% over budget is a trade-off; more is excluded', () => {
  const base = { ...listing('l1'), pets: 'yes' as const };
  const siti = lead('a7'); // budget RM2,200, so the stretch is RM132
  assert.ok(matchLeadToListing(siti, { ...base, price: 2332 }, 'Owner'));
  assert.equal(matchLeadToListing(siti, { ...base, price: 2333 }, 'Owner'), null);
});

test('a unit free within a month of the move-in month is a trade-off', () => {
  const base = { ...listing('l1'), pets: 'yes' as const };
  const aisyah = lead('a1'); // moving in January 2027
  const late = matchLeadToListing(aisyah, { ...base, availableFrom: '2027-03-03' }, 'Owner');
  assert.ok(late);
  assert.equal(late.notes[0].title, 'available from 3 Mar 2027');
  assert.equal(matchLeadToListing(aisyah, { ...base, availableFrom: '2027-03-04' }, 'Owner'), null);
});

test('saving the sample new listing reveals four existing leads', () => {
  const kinraraCourt = listingFromForm({ ...addListingDefaults(), confirmed: true }, 'n1');
  const leads = leadsForListing(kinraraCourt, SEED_LEADS, SEED_OWNERS);
  assert.deepEqual(
    leads.map((match) => match.lead.name),
    ['Aisyah Rahman', 'Daniel Wong', 'Siti Aminah', 'Nurul Huda'],
  );
});

test('short dates drop the year only for this year and next', () => {
  assert.equal(formatShortDate('2026-12-15'), '15 Dec');
  assert.equal(formatShortDate('2027-02-15'), '15 Feb');
  assert.equal(formatShortDate('2028-02-15'), '15 Feb 2028');
});
