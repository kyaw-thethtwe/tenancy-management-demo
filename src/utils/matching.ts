import type {
  Lead,
  LeadMatch,
  ListingMode,
  ParsedRequirements,
  PropertyListing,
  PropertyMatch,
  PropertyType,
} from '../types/zurely';

const KNOWN_LOCATIONS = [
  'Mont Kiara',
  'Bangsar',
  'KLCC',
  'Pantai Dalam',
  'Kota Kemuning',
  'Shah Alam',
  'Damansara',
  'Petaling Jaya',
  'Subang Jaya',
  'KL Sentral',
  'Desa ParkCity',
  'Cheras',
  'Ampang',
  'TTDI',
  'Hartamas',
  'Kuala Lumpur',
  'Selangor',
  'Orchard',
  'River Valley',
  'Tiong Bahru',
  'Bukit Timah',
  'Marina Bay',
  'Holland Village',
  'East Coast',
  'Katong',
  'Sentosa',
  'Novena',
  'Bishan',
  'CBD',
  'Downtown',
  'Robertson Quay',
  'Clarke Quay',
  'Tanglin',
  'Newton',
];

const AMENITY_PATTERNS: Array<{ label: string; patterns: RegExp[] }> = [
  { label: 'Pet-friendly', patterns: [/\bpet[\s-]?friendly\b/i, /\bpets?\b/i, /\bdog\b/i, /\bcat\b/i] },
  { label: 'Furnished', patterns: [/\bfully[\s-]?furnished\b/i, /\bfurnished\b/i] },
  { label: 'Unfurnished', patterns: [/\bunfurnished\b/i] },
  { label: 'Near MRT', patterns: [/\bnear\s+(?:mrt|lrt)\b/i, /\bmrt\b/i, /\blrt\b/i, /\bsubway\b/i, /\bstation\b/i, /\btransit\b/i] },
  { label: 'Balcony', patterns: [/\bbalcony\b/i, /\b(?:rooftop|sky|private)\s+terrace\b/i, /\bpatio\b/i] },
  { label: 'Parking', patterns: [/\bparking\b/i, /\bgarage\b/i, /\bcarpark\b/i, /\bcar\s*lot\b/i] },
  { label: 'Pool & Gym', patterns: [/\bpool\b/i, /\bgym\b/i, /\bfitness\b/i, /\bswimming\b/i] },
  { label: 'River / Sea View', patterns: [/\briver\s*view\b/i, /\bsea\s*view\b/i, /\bcity\s*view\b/i, /\bskyline\b/i, /\bwaterfront\b/i] },
  { label: 'Quiet Street', patterns: [/\bquiet\b/i, /\bpeaceful\b/i, /\bserene\b/i] },
  { label: 'Near Schools', patterns: [/\bschools?\b/i, /\beducation\b/i, /\bfamily\b/i] },
  { label: 'High Floor', patterns: [/\bhigh[\s-]?floor\b/i, /\bpenthouse\b/i] },
  { label: 'Garden', patterns: [/\bgarden\b/i, /\byard\b/i, /\blawn\b/i] },
];

const PROPERTY_TYPE_PATTERNS: Array<{ type: PropertyType; pattern: RegExp }> = [
  { type: 'Condo', pattern: /\bcondo(?:minium)?s?\b/i },
  { type: 'Loft', pattern: /\blofts?\b/i },
  { type: 'Apartment', pattern: /\bapartments?\b|\bwalk-?up\b|\bflat\b/i },
  { type: 'Landed', pattern: /\blanded\b|\bterrace\b|\bsemi-?d\b|\bbungalow\b|\bhouse\b/i },
  { type: 'Penthouse', pattern: /\bpenthouse\b/i },
  { type: 'Commercial', pattern: /\bcommercial\b|\boffice\b|\bretail\b|\bshophouse\b/i },
];

function parseNumericToken(rawValue: string, suffix?: string): number {
  const clean = Number(rawValue.replace(/,/g, ''));
  if (!Number.isFinite(clean)) return 0;
  const s = (suffix || '').toLowerCase();
  if (s === 'm' || s === 'million') return Math.round(clean * 1_000_000);
  if (s === 'k') return Math.round(clean * 1_000);
  return Math.round(clean);
}

export function parseLeadRequirements(
  remark: string,
  fallbackRole?: 'Tenant' | 'Buyer'
): ParsedRequirements {
  const text = remark.trim();
  if (!text) {
    return {
      intent: fallbackRole === 'Buyer' ? 'Sale' : fallbackRole === 'Tenant' ? 'Rent' : null,
      minBudget: null,
      maxBudget: null,
      minBedrooms: null,
      propertyTypes: [],
      locations: [],
      amenities: [],
      moveInHint: null,
      summaryTokens: [],
    };
  }

  // 1. Intent detection (Rent vs Sale)
  let intent: ListingMode | null = null;
  const hasRentCue = /\b(rent|rental|lease|leasing|tenant|tenancy|monthly|\/mo|per\s*month|p\/m)\b/i.test(text);
  const hasBuyCue = /\b(buy|buyer|purchase|purchasing|sale|own|freehold|leasehold|mortgage)\b/i.test(text);
  if (hasRentCue && !hasBuyCue) {
    intent = 'Rent';
  } else if (hasBuyCue && !hasRentCue) {
    intent = 'Sale';
  }

  // 2. Budget extraction (ranges like 3.2k - 4.5k, or max/under 5.5k, or RM 3,500 / $2.8M)
  let minBudget: number | null = null;
  let maxBudget: number | null = null;

  const rangeMatch = text.match(
    /(?:RM|\$)?\s*(\d+(?:[.,]\d+)?)\s*(k|m|million)?\s*(?:-|to|–)\s*(?:RM|\$)?\s*(\d+(?:[.,]\d+)?)\s*(k|m|million)?/i
  );
  if (rangeMatch) {
    const lowSuffix = rangeMatch[2] || rangeMatch[4];
    const highSuffix = rangeMatch[4] || rangeMatch[2];
    const low = parseNumericToken(rangeMatch[1], lowSuffix);
    const high = parseNumericToken(rangeMatch[3], highSuffix);
    if (low > 0 && high >= low) {
      minBudget = low;
      maxBudget = high;
    }
  } else {
    const capMatches = [
      ...text.matchAll(
        /(?:budget|under|below|max(?:imum)?|up\s*to|around|approx(?:imately)?|<=?|RM|\$)\s*(?:RM|\$)?\s*(\d+(?:,\d{3})*(?:\.\d+)?)\s*(k|m|million)?(?:\s*\/\s*mo(?:nth)?|\s*monthly|\s*per\s*month)?/gi
      ),
    ];
    const amounts = capMatches
      .map((m) => parseNumericToken(m[1], m[2]))
      .filter((n) => n >= 500);

    if (amounts.length > 0) {
      maxBudget = Math.max(...amounts);
    } else {
      const bareCurrencyMatch = text.match(/(?:RM|\$)\s*(\d+(?:,\d{3})*(?:\.\d+)?)\s*(k|m|million)?/i);
      if (bareCurrencyMatch) {
        const val = parseNumericToken(bareCurrencyMatch[1], bareCurrencyMatch[2]);
        if (val >= 500) maxBudget = val;
      }
    }
  }

  if (!intent && maxBudget !== null) {
    if (maxBudget >= 250_000) {
      intent = 'Sale';
    } else if (maxBudget <= 40_000) {
      intent = 'Rent';
    }
  }
  if (!intent && fallbackRole) {
    intent = fallbackRole === 'Buyer' ? 'Sale' : 'Rent';
  }

  // 3. Bedrooms extraction
  let minBedrooms: number | null = null;
  if (/\bstudio\b/i.test(text)) {
    minBedrooms = 1;
  } else {
    const bedMatch = text.match(/(\d+)\s*\+?\s*(?:-|\s)*(?:bed(?:room)?s?|br|rm|rooms?)\b/i);
    if (bedMatch) {
      const beds = Number(bedMatch[1]);
      if (Number.isFinite(beds) && beds > 0 && beds <= 12) {
        minBedrooms = beds;
      }
    }
  }

  // 4. Property types
  const propertyTypes: PropertyType[] = [];
  for (const entry of PROPERTY_TYPE_PATTERNS) {
    if (entry.pattern.test(text) && !propertyTypes.includes(entry.type)) {
      propertyTypes.push(entry.type);
    }
  }

  // 5. Locations
  const locations: string[] = [];
  for (const loc of KNOWN_LOCATIONS) {
    const escaped = loc.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`\\b${escaped}\\b`, 'i').test(text)) {
      locations.push(loc);
    }
  }

  // 6. Amenities
  const amenities: string[] = [];
  for (const item of AMENITY_PATTERNS) {
    if (item.patterns.some((p) => p.test(text))) {
      amenities.push(item.label);
    }
  }

  // 7. Move-in window hint
  let moveInHint: string | null = null;
  const moveMatch = text.match(
    /\b(?:move[\s-]?in|available|from|starting)\s+(immediate(?:ly)?|asap|next\s+month|jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/i
  );
  if (moveMatch) {
    moveInHint = moveMatch[1];
  } else if (/\bimmediate(?:ly)?\b|\basap\b/i.test(text)) {
    moveInHint = 'Immediate';
  }

  // Build concise human-readable summary tokens
  const summaryTokens: string[] = [];
  if (intent) summaryTokens.push(intent === 'Rent' ? 'Lease' : 'Purchase');
  if (maxBudget !== null) {
    const formatted =
      maxBudget >= 1_000_000
        ? `RM ${(maxBudget / 1_000_000).toFixed(2).replace(/\.00$/, '')}M`
        : `RM ${maxBudget.toLocaleString('en-US')}${intent === 'Rent' ? '/mo' : ''}`;
    summaryTokens.push(`Max ${formatted}`);
  }
  if (minBedrooms !== null) summaryTokens.push(`${minBedrooms}+ Bed`);
  if (propertyTypes.length > 0) summaryTokens.push(propertyTypes.join(' / '));
  if (locations.length > 0) summaryTokens.push(locations.slice(0, 2).join(', '));
  if (amenities.length > 0) summaryTokens.push(...amenities.slice(0, 3));

  return {
    intent,
    minBudget,
    maxBudget,
    minBedrooms,
    propertyTypes,
    locations,
    amenities,
    moveInHint,
    summaryTokens,
  };
}

function scorePair(
  parsed: ParsedRequirements,
  rawRemark: string,
  property: PropertyListing
): { score: number; reasons: string[]; gaps: string[] } {
  const reasons: string[] = [];
  const gaps: string[] = [];

  if (property.status === 'Leased') {
    return { score: 0, reasons: [], gaps: ['Already leased'] };
  }

  // Intent mismatch is a hard filter / strong penalty
  if (parsed.intent && parsed.intent !== property.listingMode) {
    return {
      score: 12,
      reasons: [],
      gaps: [`Listed for ${property.listingMode}, lead seeks ${parsed.intent}`],
    };
  }

  let totalWeight = 0;
  let earnedWeight = 0;

  // 1. Intent match (weight 15)
  totalWeight += 15;
  if (!parsed.intent || parsed.intent === property.listingMode) {
    earnedWeight += 15;
    reasons.push(property.listingMode === 'Rent' ? 'Rental match' : 'For-sale match');
  }

  // 2. Budget fit (weight 30)
  if (parsed.maxBudget !== null) {
    totalWeight += 30;
    const ceiling = parsed.maxBudget;
    const floor = parsed.minBudget ?? 0;
    if (property.price <= ceiling && property.price >= floor * 0.75) {
      earnedWeight += 30;
      reasons.push(
        `Within RM ${ceiling.toLocaleString('en-US')}${property.listingMode === 'Rent' ? '/mo' : ''} budget`
      );
    } else if (property.price <= ceiling * 1.12) {
      earnedWeight += 18;
      const diff = property.price - ceiling;
      gaps.push(`+RM ${diff.toLocaleString('en-US')} above target`);
    } else {
      const diff = property.price - ceiling;
      gaps.push(`Over budget by RM ${diff.toLocaleString('en-US')}`);
    }
  }

  // 3. Bedrooms (weight 20)
  if (parsed.minBedrooms !== null) {
    totalWeight += 20;
    if (property.bedrooms >= parsed.minBedrooms) {
      earnedWeight += 20;
      reasons.push(`${property.bedrooms} Bedrooms`);
    } else if (property.bedrooms === parsed.minBedrooms - 1) {
      earnedWeight += 8;
      gaps.push(`${property.bedrooms}BR (wants ${parsed.minBedrooms}+ BR)`);
    } else {
      gaps.push(`Only ${property.bedrooms}BR`);
    }
  }

  // 4. Location / District (weight 20)
  if (parsed.locations.length > 0) {
    totalWeight += 20;
    const haystack = `${property.district} ${property.streetAddress} ${property.title}`.toLowerCase();
    const matchedLoc = parsed.locations.find((loc) => haystack.includes(loc.toLowerCase()));
    if (matchedLoc) {
      earnedWeight += 20;
      reasons.push(`${matchedLoc} location`);
    } else {
      gaps.push(`In ${property.district} (asked ${parsed.locations.join(' / ')})`);
    }
  }

  // 5. Property Type (weight 10)
  if (parsed.propertyTypes.length > 0) {
    totalWeight += 10;
    if (parsed.propertyTypes.includes(property.propertyType)) {
      earnedWeight += 10;
      reasons.push(property.propertyType);
    } else {
      gaps.push(`${property.propertyType} (asked ${parsed.propertyTypes[0]})`);
    }
  }

  // 6. Amenities (weight 5 per amenity, max 20)
  if (parsed.amenities.length > 0) {
    const amenityWeight = Math.min(20, parsed.amenities.length * 6);
    totalWeight += amenityWeight;
    const propFeaturesLower = property.features.map((f) => f.toLowerCase());
    const matchedAmenities = parsed.amenities.filter((a) => {
      const al = a.toLowerCase();
      return propFeaturesLower.some((pf) => {
        if (pf === al) return true;
        if (al === 'furnished' || pf === 'unfurnished') return false;
        return pf.includes(al) || al.includes(pf);
      });
    });
    const ratio = matchedAmenities.length / parsed.amenities.length;
    earnedWeight += Math.round(amenityWeight * ratio);
    matchedAmenities.forEach((a) => reasons.push(a));
    const missingAmenities = parsed.amenities.filter((a) => !matchedAmenities.includes(a));
    if (missingAmenities.length > 0) {
      gaps.push(`Missing: ${missingAmenities.slice(0, 2).join(', ')}`);
    }
  }

  // 7. Keyword fallback bonus if remark has free-text words matching title/address/features
  const words = rawRemark
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 4 && !['with', 'near', 'want', 'need', 'looking', 'budget', 'under', 'around', 'prefer'].includes(w));
  if (words.length > 0 && totalWeight <= 15) {
    const corpus = `${property.title} ${property.district} ${property.streetAddress} ${property.propertyType} ${property.features.join(' ')}`.toLowerCase();
    const hits = words.filter((w) => corpus.includes(w));
    totalWeight += 20;
    if (hits.length > 0) {
      earnedWeight += Math.min(20, hits.length * 10);
      reasons.push(`Keyword: ${hits[0]}`);
    }
  }

  if (totalWeight === 0) {
    return { score: 50, reasons: ['General inventory fit'], gaps: [] };
  }

  const normalized = Math.max(0, Math.min(99, Math.round((earnedWeight / totalWeight) * 100)));
  return { score: normalized, reasons, gaps };
}

export function matchLeadToListings(
  lead: Lead,
  listings: PropertyListing[],
  minScore = 35
): PropertyMatch[] {
  const parsed = parseLeadRequirements(lead.remarks, lead.role);
  return listings
    .map((property) => {
      const { score, reasons, gaps } = scorePair(parsed, lead.remarks, property);
      return { property, score, reasons, gaps };
    })
    .filter((m) => m.score >= minScore)
    .sort((a, b) => b.score - a.score);
}

export function matchListingToLeads(
  property: PropertyListing,
  leads: Lead[],
  minScore = 35
): LeadMatch[] {
  return leads
    .map((lead) => {
      const parsed = parseLeadRequirements(lead.remarks, lead.role);
      const { score, reasons, gaps } = scorePair(parsed, lead.remarks, property);
      return { lead, parsed, score, reasons, gaps };
    })
    .filter((m) => m.score >= minScore)
    .sort((a, b) => b.score - a.score);
}
