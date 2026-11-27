import { DEMO_TODAY } from './format';
import { NEW_LISTING_PHOTOS } from './mock-data';
import type { Area, Furnishing, Lead, Listing, Pet } from './types';

/** Form state keeps raw input strings; converters below turn them into records. */
export interface LeadFormValues {
  name: string;
  phone: string;
  areas: Area[];
  budget: string;
  moveIn: string;
  people: string;
  beds: string;
  pet: Pet | '';
  parking: string;
  occupation: string;
  /** What the lead sent, pasted by the agent. Only used when adding a lead. */
  message: string;
}

export interface ListingFormValues {
  search: string;
  /** The agent confirmed the address at the map pin. */
  confirmed: boolean;
  address: string;
  name: string;
  area: Area;
  price: string;
  beds: string;
  baths: string;
  parking: string;
  pets: 'yes' | 'no' | 'unsure';
  availableFrom: string;
  furnishing: Furnishing;
  ownerId: string;
}

export const MOVE_IN_OPTIONS = ['2026-12', '2027-01', '2027-02', '2027-03', '2027-04'];

export const BEDROOM_OPTIONS = [
  { value: '', label: 'Any' },
  { value: '1', label: '1 or more' },
  { value: '2', label: '2 or more' },
  { value: '3', label: '3 or more' },
  { value: '4', label: '4 or more' },
];

export const PET_OPTIONS: { value: Pet | ''; label: string }[] = [
  { value: '', label: 'No pets' },
  { value: 'cat', label: 'Cat' },
  { value: 'dog', label: 'Dog' },
  { value: 'other', label: 'Other pet' },
];

export const PARKING_OPTIONS = [
  { value: '0', label: 'None' },
  { value: '1', label: '1' },
  { value: '2', label: '2' },
  { value: '3', label: '3' },
];

export const PET_POLICY_OPTIONS: { value: ListingFormValues['pets']; label: string }[] = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
  { value: 'unsure', label: 'Not sure yet' },
];

export function addListingDefaults(): ListingFormValues {
  return {
    search: 'Jalan BK 5A/2, Bandar Kinrara',
    confirmed: false,
    address: 'Jalan BK 5A/2, Bandar Kinrara, 47180 Puchong, Selangor',
    name: 'Kinrara Court',
    area: 'Kinrara',
    price: '2200',
    beds: '3',
    baths: '2',
    parking: '2',
    pets: 'yes',
    availableFrom: '2027-01-01',
    furnishing: 'Unfurnished',
    ownerId: 'o4',
  };
}

/** What the sample lead types into the agent's lead link. */
export function leadLinkDefaults(): LeadFormValues {
  return {
    name: 'Farid Hakim',
    phone: '+60 11-000 2290',
    areas: ['Bukit Jalil', 'Sri Petaling'],
    budget: '2500',
    moveIn: '2027-01',
    people: '2',
    beds: '2',
    pet: '',
    parking: '2',
    occupation: 'Software engineer',
    message: '',
  };
}

export function addLeadDefaults(): LeadFormValues {
  return {
    name: 'Lim Wei Jie',
    phone: '+60 12-000 6150',
    areas: ['Puchong'],
    budget: '2000',
    moveIn: '2026-12',
    people: '2',
    beds: '2',
    pet: '',
    parking: '1',
    occupation: 'Accountant',
    message:
      'Hi, looking for a unit around Puchong, max RM2,000. 2 adults, no pets. Need 1 parking. Move in December.',
  };
}

export function formFromLead(lead: Lead): LeadFormValues {
  return {
    name: lead.name,
    phone: lead.phone,
    areas: [...lead.areas],
    budget: String(lead.budget),
    moveIn: lead.moveIn,
    people: String(lead.people),
    beds: lead.beds ? String(lead.beds) : '',
    pet: lead.pet ?? '',
    parking: String(lead.parking),
    occupation: lead.occupation,
    message: '',
  };
}

const toInt = (value: string) => Number.parseInt(value, 10) || 0;

type LeadRecordFields = 'id' | 'source' | 'enquiredLabel' | 'status' | 'enquiry';

export function leadFromForm(values: LeadFormValues, base: Pick<Lead, LeadRecordFields>): Lead {
  return {
    ...base,
    name: values.name.trim() || 'New lead',
    phone: values.phone.trim(),
    areas: [...values.areas],
    budget: toInt(values.budget),
    people: Math.max(1, toInt(values.people)),
    pet: values.pet || null,
    parking: toInt(values.parking),
    beds: toInt(values.beds),
    moveIn: values.moveIn,
    occupation: values.occupation.trim(),
  };
}

export function listingFromForm(values: ListingFormValues, id: string): Listing {
  return {
    id,
    name: values.name.trim() || 'New listing',
    area: values.area,
    address: values.address,
    price: toInt(values.price),
    beds: toInt(values.beds) || 1,
    baths: toInt(values.baths) || 1,
    sqft: 1000,
    parking: toInt(values.parking),
    pets: values.pets === 'unsure' ? null : values.pets,
    furnishing: values.furnishing,
    availableFrom: values.availableFrom || DEMO_TODAY,
    status: 'available',
    listedSince: '',
    ownerId: values.ownerId,
    photos: [...NEW_LISTING_PHOTOS],
    isNew: true,
  };
}
