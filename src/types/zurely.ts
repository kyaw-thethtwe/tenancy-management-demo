export type ClientRole = 'Tenant' | 'Buyer';
export type OwnershipType = 'Individual' | 'Joint' | 'Corporate';
export type PayoutMethod = 'Bank GIRO' | 'FAST Transfer' | 'Escrow';
export type ListingMode = 'Rent' | 'Sale';
export type PropertyType = 'Condo' | 'Loft' | 'Apartment' | 'Landed' | 'Penthouse' | 'Commercial';
export type CddStatus = 'CDD Ready' | 'Pending CDD';

export interface ParsedRequirements {
  intent: ListingMode | null;
  minBudget: number | null;
  maxBudget: number | null;
  minBedrooms: number | null;
  propertyTypes: PropertyType[];
  locations: string[];
  amenities: string[];
  moveInHint: string | null;
  summaryTokens: string[];
}

export interface Lead {
  id: string;
  name: string;
  role: ClientRole;
  phone: string;
  email: string;
  targetMoveIn: string;
  remarks: string;
  nricOrPassport?: string;
  nationality?: string;
  occupationCompany?: string;
  cddStatus?: CddStatus;
  source?: 'Agent Entry' | 'WhatsApp Link';
  createdAt: string;
}

export interface Owner {
  id: string;
  name: string;
  ownershipType: OwnershipType;
  phone: string;
  email: string;
  idReference: string;
  nationality?: string;
  payoutMethod: PayoutMethod;
  notes: string;
  cddStatus?: CddStatus;
  source?: 'Agent Entry' | 'WhatsApp Link';
  createdAt: string;
}

export interface PropertyListing {
  id: string;
  title: string;
  listingMode: ListingMode;
  propertyType: PropertyType;
  streetAddress: string;
  unitNumber: string;
  district: string;
  city: string;
  postalCode: string;
  lat: number;
  lng: number;
  price: number;
  bedrooms: number;
  bathrooms: number;
  areaSqft: number;
  features: string[];
  ownerId: string | null;
  imageUrl: string;
  status: 'Available' | 'Under Offer' | 'Leased';
  createdAt: string;
}

export interface PropertyMatch {
  property: PropertyListing;
  score: number;
  reasons: string[];
  gaps: string[];
}

export interface LeadMatch {
  lead: Lead;
  parsed: ParsedRequirements;
  score: number;
  reasons: string[];
  gaps: string[];
}

export interface TenancyAgreementInput {
  property: PropertyListing;
  owner: Owner;
  lead: Lead;
  startDate: string;
  durationMonths: number;
  monthlyRent: number;
  depositMonths: number;
  includeDiplomaticClause: boolean;
  includePetClause: boolean;
  minorRepairCap: number;
  customRemarks: string;
}

export interface TenancyAgreementDraft {
  id: string;
  referenceCode: string;
  createdAt: string;
  propertyId: string;
  propertyTitle: string;
  propertyAddress: string;
  ownerId: string;
  ownerName: string;
  leadId: string;
  leadName: string;
  startDate: string;
  endDate: string;
  durationMonths: number;
  monthlyRent: number;
  securityDeposit: number;
  totalContractValue: number;
  estimatedStampDuty: number;
  clauses: string[];
  documentText: string;
}

export type ActivePage = 'leads' | 'owners' | 'properties';
