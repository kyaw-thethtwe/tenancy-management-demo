export const AREAS = [
  'Bukit Jalil',
  'Kinrara',
  'Puchong',
  'Sri Petaling',
  'Mont Kiara',
  'Cheras',
] as const;
export type Area = (typeof AREAS)[number];

export const FURNISHINGS = ['Unfurnished', 'Partly furnished', 'Fully furnished'] as const;
export type Furnishing = (typeof FURNISHINGS)[number];

/** `null` means the owner hasn't told us yet. */
export type PetPolicy = 'yes' | 'no' | null;
export type Pet = 'cat' | 'dog' | 'other';

export type ListingStatus = 'available' | 'rented';
/** `check`: the enquiry is old enough that the agent should confirm they're still looking. */
export type LeadStatus = 'looking' | 'check' | 'found';
export type LeadSource = 'whatsapp' | 'phone' | 'lead-form' | 'agent';

export interface Owner {
  id: string;
  name: string;
  phone: string;
  email: string;
}

export interface Listing {
  id: string;
  name: string;
  area: Area;
  address: string;
  /** Monthly rent in RM. */
  price: number;
  beds: number;
  baths: number;
  sqft: number;
  parking: number;
  pets: PetPolicy;
  furnishing: Furnishing;
  /** ISO date, e.g. `2027-01-01`. */
  availableFrom: string;
  status: ListingStatus;
  /** Month the agent took the listing, e.g. `Aug 2025`. */
  listedSince: string;
  ownerId: string;
  photos: string[];
  /** Added during this demo session. */
  isNew?: boolean;
}

export interface Lead {
  id: string;
  name: string;
  phone: string;
  source: LeadSource;
  /** Mock relative time, e.g. `Today, 10:24 AM`. */
  enquiredLabel: string;
  areas: Area[];
  /** Max monthly rent in RM. */
  budget: number;
  people: number;
  pet: Pet | null;
  parking: number;
  /** Minimum bedrooms; 0 means any. */
  beds: number;
  /** Year and month, e.g. `2027-01`. */
  moveIn: string;
  occupation: string;
  status: LeadStatus;
  /** The lead's own words, if they sent any. */
  enquiry: string;
}
