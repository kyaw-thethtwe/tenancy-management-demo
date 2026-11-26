import test from 'node:test';
import assert from 'node:assert/strict';
import {
  matchLeadToListings,
  matchListingToLeads,
  parseLeadRequirements,
} from './matching';
import { buildTenancyAgreementDraft, computeLeaseEndDate, estimateStampDuty } from './taBuilder';
import { buildTenancyAgreementPdfBytes } from './pdfExport';
import { SEED_LEADS, SEED_PROPERTIES } from '../data/seedData';
import type { Lead, Owner, PropertyListing } from '../types/zurely';

const SAMPLE_LISTINGS: PropertyListing[] = [
  {
    id: 'prop-1',
    title: 'Rivergate Loft Residence',
    listingMode: 'Rent',
    propertyType: 'Loft',
    streetAddress: '95 Robertson Quay',
    unitNumber: '#08-04',
    district: 'River Valley',
    city: 'Singapore',
    postalCode: '238256',
    lat: 1.2906,
    lng: 103.8389,
    price: 5400,
    bedrooms: 3,
    bathrooms: 2,
    areaSqft: 1320,
    features: ['Pet-friendly', 'Balcony', 'Near MRT', 'River / Sea View', 'Pool & Gym'],
    ownerId: 'own-1',
    imageUrl: '/src/assets/images/prop_river_valley_loft_1795674643129.jpg',
    status: 'Available',
    createdAt: '2026-11-01',
  },
  {
    id: 'prop-2',
    title: 'Bukit Timah Limestone Terrace',
    listingMode: 'Sale',
    propertyType: 'Landed',
    streetAddress: '14B Coronation Road West',
    unitNumber: '',
    district: 'Bukit Timah',
    city: 'Singapore',
    postalCode: '269238',
    lat: 1.3212,
    lng: 103.7973,
    price: 3150000,
    bedrooms: 4,
    bathrooms: 4,
    areaSqft: 2950,
    features: ['Garden', 'Parking', 'Quiet Street', 'Near Schools'],
    ownerId: 'own-2',
    imageUrl: '/src/assets/images/prop_bukit_timah_terrace_1795674644558.jpg',
    status: 'Available',
    createdAt: '2026-11-02',
  },
];

test('parseLeadRequirements extracts budget, bedrooms, district, intent, and amenities from human remarks', () => {
  const parsed = parseLeadRequirements(
    'Looking for a 3-bed loft in River Valley, pet-friendly, budget under 5.8k/mo, balcony & near MRT',
    'Tenant'
  );

  assert.equal(parsed.intent, 'Rent');
  assert.equal(parsed.maxBudget, 5800);
  assert.equal(parsed.minBedrooms, 3);
  assert.deepEqual(parsed.propertyTypes, ['Loft']);
  assert.deepEqual(parsed.locations, ['River Valley']);
  assert.ok(parsed.amenities.includes('Pet-friendly'));
  assert.ok(parsed.amenities.includes('Balcony'));
  assert.ok(parsed.amenities.includes('Near MRT'));
});

test('parseLeadRequirements handles million-dollar buyer queries', () => {
  const parsed = parseLeadRequirements(
    'Family buyer looking for 4-bed landed terrace in Bukit Timah, max $3.3M, quiet street near schools',
    'Buyer'
  );

  assert.equal(parsed.intent, 'Sale');
  assert.equal(parsed.maxBudget, 3_300_000);
  assert.equal(parsed.minBedrooms, 4);
  assert.ok(parsed.propertyTypes.includes('Landed'));
  assert.deepEqual(parsed.locations, ['Bukit Timah']);
  assert.ok(parsed.amenities.includes('Quiet Street'));
  assert.ok(parsed.amenities.includes('Near Schools'));
});

test('matchLeadToListings ranks River Valley rental highest for rental remark and excludes sales', () => {
  const lead: Lead = {
    id: 'lead-1',
    name: 'Elena Vance',
    role: 'Tenant',
    phone: '+65 9123 4412',
    email: 'elena@example.com',
    targetMoveIn: '2026-12-15',
    remarks: 'Need 3-bed loft near River Valley, pet-friendly, under 5.6k/mo with balcony',
    createdAt: '2026-11-10',
  };

  const matches = matchLeadToListings(lead, SAMPLE_LISTINGS);
  assert.equal(matches.length, 1);
  assert.equal(matches[0].property.id, 'prop-1');
  assert.ok(matches[0].score >= 85);
});

test('matchListingToLeads finds matching buyer leads for Bukit Timah landed property', () => {
  const leads: Lead[] = [
    {
      id: 'lead-rent',
      name: 'Samir Patel',
      role: 'Tenant',
      phone: '+65 9001 1122',
      email: 'samir@example.com',
      targetMoveIn: '2026-12-01',
      remarks: '2 bed condo near Orchard under 4.5k/mo',
      createdAt: '2026-11-12',
    },
    {
      id: 'lead-buy',
      name: 'Marcus Chen',
      role: 'Buyer',
      phone: '+65 9876 5432',
      email: 'marcus@example.com',
      targetMoveIn: '2027-01-15',
      remarks: 'Buying 4-bed landed house in Bukit Timah up to $3.3M with parking and garden',
      createdAt: '2026-11-13',
    },
  ];

  const matches = matchListingToLeads(SAMPLE_LISTINGS[1], leads);
  assert.equal(matches.length, 1);
  assert.equal(matches[0].lead.id, 'lead-buy');
  assert.ok(matches[0].score >= 85);
});

test('buildTenancyAgreementDraft computes end date, deposit, stamp duty, and pet clause', () => {
  const owner: Owner = {
    id: 'own-1',
    name: 'Clara Lim',
    ownershipType: 'Individual',
    phone: '+65 8812 3409',
    email: 'clara.lim@example.com',
    idReference: 'S****842B',
    payoutMethod: 'Bank GIRO',
    notes: 'Prefers 24-month corporate or expat leases',
    createdAt: '2026-10-10',
  };

  const lead: Lead = {
    id: 'lead-1',
    name: 'Elena Vance',
    role: 'Tenant',
    phone: '+65 9123 4412',
    email: 'elena@example.com',
    targetMoveIn: '2026-12-15',
    remarks: '3-bed loft in River Valley, pet-friendly, budget 5.5k/mo',
    createdAt: '2026-11-10',
  };

  assert.equal(computeLeaseEndDate('2026-12-01', 24), '2028-11-30');
  assert.equal(estimateStampDuty(5400, 24), 519);

  const draft = buildTenancyAgreementDraft({
    property: SAMPLE_LISTINGS[0],
    owner,
    lead,
    startDate: '2026-12-01',
    durationMonths: 24,
    monthlyRent: 5400,
    depositMonths: 2,
    includeDiplomaticClause: true,
    includePetClause: true,
    minorRepairCap: 250,
    customRemarks: 'Air-conditioning quarterly servicing by tenant.',
  });

  assert.equal(draft.securityDeposit, 10800);
  assert.equal(draft.totalContractValue, 129600);
  assert.equal(draft.endDate, '2028-11-30');
  assert.ok(draft.clauses.some((c) => c.includes('Pet Addendum')));
  assert.ok(draft.clauses.some((c) => c.includes('Diplomatic Clause')));
  assert.ok(draft.documentText.includes('Clara Lim'));
  assert.ok(draft.documentText.includes('Elena Vance'));
});

test('parseLeadRequirements handles Malaysian RM budgets, Pantai Dalam, and LRT transit keywords', () => {
  const parsed = parseLeadRequirements(
    'Looking for 3-bed condo near Pantai Dalam, pet-friendly, budget under RM 3,200/mo, balcony and near LRT',
    'Tenant'
  );

  assert.equal(parsed.intent, 'Rent');
  assert.equal(parsed.maxBudget, 3200);
  assert.equal(parsed.minBedrooms, 3);
  assert.deepEqual(parsed.locations, ['Pantai Dalam']);
  assert.ok(parsed.amenities.includes('Near MRT'));
  assert.ok(parsed.amenities.includes('Pet-friendly'));
  assert.ok(parsed.amenities.includes('Balcony'));
});

test('buildTenancyAgreementPdfBytes outputs a valid multi-line PDF 1.4 document', () => {
  const owner: Owner = {
    id: 'own-pdf',
    name: 'Saraswathy a/p Subramaniam',
    ownershipType: 'Individual',
    phone: '+60 16-245 7791',
    email: 'saraswathy.s@outlook.com',
    idReference: '791103-14-6082',
    payoutMethod: 'FAST Transfer',
    notes: '',
    createdAt: '2026-10-10',
  };
  const lead: Lead = {
    id: 'lead-pdf',
    name: 'Nurul Aisyah binti Razak',
    role: 'Tenant',
    phone: '+60 13-482 7710',
    email: 'aisyah.razak@gmail.com',
    targetMoveIn: '2026-12-15',
    remarks: '3-bed condo near Pantai Dalam, pet-friendly, RM 2,800/mo',
    createdAt: '2026-11-20',
  };

  const draft = buildTenancyAgreementDraft({
    property: SAMPLE_LISTINGS[0],
    owner,
    lead,
    startDate: '2026-12-01',
    durationMonths: 24,
    monthlyRent: 2800,
    depositMonths: 2,
    includeDiplomaticClause: true,
    includePetClause: true,
    minorRepairCap: 250,
    customRemarks: 'Quarterly aircond servicing.',
  });

  const bytes = buildTenancyAgreementPdfBytes(draft, {
    partiesVerified: true,
    eStamped: true,
  });
  const text = new TextDecoder().decode(bytes);

  assert.ok(text.startsWith('%PDF-1.4'));
  assert.ok(text.includes('%%EOF'));
  assert.ok(text.includes(draft.referenceCode));
  assert.ok(text.includes('Saraswathy a/p Subramaniam'));
  assert.ok(text.includes('Nurul Aisyah binti Razak'));
  assert.ok(text.includes('E-Stamped & Issued'));
});

test('seeded demo includes zero-match scenarios for an unmatched lead and an unmatched listing', () => {
  const unmatchedLead = SEED_LEADS.find((l) => l.id === 'lead-5');
  assert.ok(unmatchedLead, 'Expected Daniel Tan (lead-5) in SEED_LEADS');
  assert.deepEqual(matchLeadToListings(unmatchedLead, SEED_PROPERTIES), []);

  const unmatchedProperty = SEED_PROPERTIES.find((p) => p.id === 'prop-5');
  assert.ok(unmatchedProperty, 'Expected KLCC Platinum Retail Suite (prop-5) in SEED_PROPERTIES');
  assert.deepEqual(matchListingToLeads(unmatchedProperty, SEED_LEADS, 25), []);
});


