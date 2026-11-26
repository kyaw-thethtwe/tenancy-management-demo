import type { TenancyAgreementDraft, TenancyAgreementInput } from '../types/zurely';

export function computeLeaseEndDate(startDateIso: string, durationMonths: number): string {
  const parsed = new Date(`${startDateIso}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return startDateIso;
  const targetMonth = parsed.getUTCMonth() + durationMonths;
  const end = new Date(
    Date.UTC(parsed.getUTCFullYear(), targetMonth, parsed.getUTCDate() - 1)
  );
  return end.toISOString().slice(0, 10);
}

/**
 * Standard residential lease stamp duty approximation (0.4% of total lease rent rounded up).
 */
export function estimateStampDuty(monthlyRent: number, durationMonths: number): number {
  const totalRent = monthlyRent * durationMonths;
  if (totalRent <= 0) return 0;
  return Math.ceil(totalRent * 0.004);
}

export function buildTenancyAgreementDraft(
  input: TenancyAgreementInput
): TenancyAgreementDraft {
  const {
    property,
    owner,
    lead,
    startDate,
    durationMonths,
    monthlyRent,
    depositMonths,
    includeDiplomaticClause,
    includePetClause,
    minorRepairCap,
    customRemarks,
  } = input;

  const endDate = computeLeaseEndDate(startDate, durationMonths);
  const securityDeposit = Math.round(monthlyRent * depositMonths);
  const totalContractValue = Math.round(monthlyRent * durationMonths);
  const estimatedStampDuty = estimateStampDuty(monthlyRent, durationMonths);

  const fullAddress = [
    property.streetAddress,
    property.unitNumber ? `Unit ${property.unitNumber}` : '',
    property.district,
    property.postalCode ? `${property.city} ${property.postalCode}` : property.city,
  ]
    .filter(Boolean)
    .join(', ');

  const clauses: string[] = [
    `1. Term & Rent: Lease of ${durationMonths} months commencing ${startDate} and expiring ${endDate} at RM ${monthlyRent.toLocaleString('en-US')} per calendar month, payable in advance on the 1st day of each month via ${owner.payoutMethod}.`,
    `2. Security Deposit: Tenant shall maintain a refundable security deposit of RM ${securityDeposit.toLocaleString('en-US')} (${depositMonths} month${depositMonths === 1 ? '' : 's'} rent), refundable within 14 days of vacant possession subject to inventory inspection.`,
    `3. Minor Repairs & Maintenance: Tenant shall bear minor repairs and replacement of consumable items up to RM ${minorRepairCap.toLocaleString('en-US')} per incident; Landlord remains responsible for structural and major mechanical defects.`,
  ];

  if (includeDiplomaticClause) {
    clauses.push(
      `4. Diplomatic Clause: After completing 12 months of tenancy, Tenant may terminate the lease with 2 months' written notice (or rent in lieu) upon official relocation or cessation of employment in ${property.city}.`
    );
  }

  if (includePetClause) {
    clauses.push(
      `${clauses.length + 1}. Pet Addendum: Landlord grants consent for approved domestic pets on the Premises, provided Tenant performs professional deep-cleaning and flea treatment prior to handover.`
    );
  }

  if (customRemarks.trim()) {
    clauses.push(`${clauses.length + 1}. Special Provisions: ${customRemarks.trim()}`);
  }

  const refCode = `TA-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`;
  const documentText = [
    `ZURELY DIGITAL TENANCY AGREEMENT (${refCode})`,
    `============================================================`,
    `Date Prepared: ${new Date().toISOString().slice(0, 10)}`,
    ``,
    `PARTIES`,
    `Landlord / Owner: ${owner.name} (${owner.ownershipType}, NRIC/Reg: ${owner.idReference})`,
    `Contact: ${owner.phone} | ${owner.email}`,
    `Tenant: ${lead.name}${lead.nricOrPassport ? ` (NRIC/Passport: ${lead.nricOrPassport}${lead.nationality ? `, ${lead.nationality}` : ''})` : ''}`,
    `Tenant Contact: ${lead.phone} | ${lead.email}${lead.occupationCompany ? ` | ${lead.occupationCompany}` : ''}`,
    ``,
    `PREMISES`,
    `Property: ${property.title} (${property.propertyType}, ${property.bedrooms} Bed / ${property.bathrooms} Bath, ${property.areaSqft.toLocaleString('en-US')} sqft)`,
    `Address: ${fullAddress}`,
    ``,
    `FINANCIAL SCHEDULE`,
    `Lease Period: ${startDate} to ${endDate} (${durationMonths} months)`,
    `Monthly Rent: RM ${monthlyRent.toLocaleString('en-US')}`,
    `Security Deposit (${depositMonths}x): RM ${securityDeposit.toLocaleString('en-US')}`,
    `Total Contract Value: RM ${totalContractValue.toLocaleString('en-US')}`,
    `Estimated LHDN Stamp Duty: RM ${estimatedStampDuty.toLocaleString('en-US')}`,
    ``,
    `KEY COVENANTS & SPECIAL CLAUSES`,
    ...clauses,
    ``,
    `SIGNATURES`,
    `Landlord: ________________________    Tenant: ________________________`,
  ].join('\n');

  return {
    id: `ta-${Date.now()}`,
    referenceCode: refCode,
    createdAt: new Date().toISOString(),
    propertyId: property.id,
    propertyTitle: property.title,
    propertyAddress: fullAddress,
    ownerId: owner.id,
    ownerName: owner.name,
    leadId: lead.id,
    leadName: lead.name,
    startDate,
    endDate,
    durationMonths,
    monthlyRent,
    securityDeposit,
    totalContractValue,
    estimatedStampDuty,
    clauses,
    documentText,
  };
}
