import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  MessageCircle,
  Plus,
  Search,
  ShieldCheck,
  Smartphone,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type {
  Owner,
  OwnershipType,
  PayoutMethod,
  PropertyListing,
} from '../types/zurely';
import { OwnerMobilePortal } from './OwnerMobilePortal';

interface OwnersPageProps {
  owners: Owner[];
  properties: PropertyListing[];
  onAddOwner: (owner: Omit<Owner, 'id' | 'createdAt'>) => void;
  onDeleteOwner: (ownerId: string) => void;
  onCreateListingForOwner: (ownerId: string) => void;
}

const SHAREABLE_OWNER_URL = 'https://zurely.my/o/kl-agent-92/onboard';

export const OwnersPage: React.FC<OwnersPageProps> = ({
  owners,
  properties,
  onAddOwner,
  onDeleteOwner,
  onCreateListingForOwner,
}) => {
  const [viewMode, setViewMode] = useState<'agent' | 'owner-link'>('agent');
  const [showManualForm, setShowManualForm] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  const [name, setName] = useState('');
  const [ownershipType, setOwnershipType] = useState<OwnershipType>('Individual');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [idReference, setIdReference] = useState('');
  const [payoutMethod, setPayoutMethod] = useState<PayoutMethod>('Bank GIRO');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'All' | OwnershipType>('All');

  const filteredOwners = useMemo(() => {
    return owners.filter((owner) => {
      if (typeFilter !== 'All' && owner.ownershipType !== typeFilter) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        owner.name.toLowerCase().includes(q) ||
        owner.email.toLowerCase().includes(q) ||
        owner.idReference.toLowerCase().includes(q)
      );
    });
  }, [owners, typeFilter, searchQuery]);

  const linkedCount = useMemo(
    () => properties.filter((p) => p.ownerId !== null).length,
    [properties]
  );

  const handleCopyOwnerLink = () => {
    const message = `Hi! Please fill in your landlord & payout details in this 1-minute Zurely link so we can verify your unit & prepare the Tenancy Agreement:\n${SHAREABLE_OWNER_URL}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(message).catch(() => {});
    }
    setLinkCopied(true);
    window.setTimeout(() => setLinkCopied(false), 2400);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Owner or entity name is required.');
      return;
    }
    setFormError(null);
    onAddOwner({
      name: name.trim(),
      ownershipType,
      phone: phone.trim() || '+60 12-000 1111',
      email: email.trim() || 'owner@gmail.com',
      idReference: idReference.trim() || '850101-10-XXXX',
      nationality: 'Malaysian',
      payoutMethod,
      notes: notes.trim(),
      cddStatus: idReference.trim() ? 'CDD Ready' : 'Pending CDD',
      source: 'Agent Entry',
    });
    setShowManualForm(false);
    setName('');
    setPhone('');
    setEmail('');
    setIdReference('');
    setNotes('');
  };

  return (
    <div className="space-y-6">
      <h1 className="sr-only">Owners &amp; Property Portfolio Linking</h1>

      {/* Clean Top Action Bar: View Switcher + Primary WhatsApp CTA + Add Owner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-white border border-[#e9eeeb] rounded-xl">
            <button
              type="button"
              onClick={() => setViewMode('agent')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-[9px] transition-colors whitespace-nowrap ${
                viewMode === 'agent'
                  ? 'bg-[#10365c] text-white'
                  : 'text-[#55677a] hover:text-[#10365c]'
              }`}
            >
              <Users className="w-3.5 h-3.5" aria-hidden="true" />
              Agent Hub ({owners.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('owner-link')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-[9px] transition-colors whitespace-nowrap ${
                viewMode === 'owner-link'
                  ? 'bg-[#10365c] text-white'
                  : 'text-[#55677a] hover:text-[#10365c]'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
              Owner Link View
            </button>
          </div>

          <span className="text-xs text-[#6b7a87] font-medium hidden md:inline">
            {linkedCount} of {properties.length} listings assigned
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyOwnerLink}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#10365c] bg-[#2dcc70] hover:bg-[#28b463] rounded-[9px] transition-colors whitespace-nowrap shrink-0"
          >
            {linkCopied ? (
              <>
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                Link Copied!
              </>
            ) : (
              <>
                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                Copy &amp; Share Owner Link
              </>
            )}
          </button>

          {viewMode === 'agent' && (
            <button
              type="button"
              onClick={() => setShowManualForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#10365c] bg-white border border-[#d6deda] hover:border-[#2dcc70] rounded-[9px] transition-colors whitespace-nowrap shrink-0"
            >
              {showManualForm ? (
                <>
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  Close Form
                </>
              ) : (
                <>
                  <Plus className="w-3.5 h-3.5 text-[#0b6b3a]" aria-hidden="true" />
                  Add Owner
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Mode 2: Owner Onboarding Link Mobile Preview */}
      {viewMode === 'owner-link' ? (
        <OwnerMobilePortal
          shareUrl={SHAREABLE_OWNER_URL}
          onSubmitOwner={onAddOwner}
          onDone={() => setViewMode('agent')}
        />
      ) : (
        <div className="space-y-5">
          {/* Collapsible Manual Owner Entry */}
          {showManualForm && (
            <section
              aria-labelledby="owner-intake-heading"
              className="bg-white border border-[#d6deda] rounded-2xl p-5 space-y-4 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#e9eeeb]">
                <div>
                  <h2 id="owner-intake-heading" className="font-display text-sm font-bold text-[#10365c]">
                    Add Owner Manually
                  </h2>
                  <p className="text-xs text-[#6b7a87]">
                    Register landlord and payout details so you can link them when creating a listing.
                  </p>
                </div>
                <div className="flex items-center gap-1 p-1 bg-[#f2f5f3] rounded-[9px]">
                  {(['Individual', 'Joint', 'Corporate'] as OwnershipType[]).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setOwnershipType(type)}
                      className={`px-3 py-1 text-xs font-semibold rounded-[7px] transition-colors ${
                        ownershipType === type
                          ? 'bg-white text-[#10365c] shadow-xs'
                          : 'text-[#55677a]'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  <div>
                    <label htmlFor="owner-name" className="block text-xs font-semibold text-[#33475b] mb-1">
                      Owner / Legal Entity Name
                    </label>
                    <input
                      id="owner-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Dato' Azman / Seri Kiara Holdings"
                      className="w-full px-3 py-2 text-sm bg-white border border-[#d6deda] rounded-[9px] text-[#10365c] focus:outline-none focus:ring-2 focus:ring-[#2dcc70]"
                    />
                  </div>
                  <div>
                    <label htmlFor="owner-phone" className="block text-xs font-semibold text-[#33475b] mb-1">
                      Contact Phone
                    </label>
                    <input
                      id="owner-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+60 12-888 1234"
                      className="w-full px-3 py-2 text-sm bg-white border border-[#d6deda] rounded-[9px] text-[#10365c] focus:outline-none focus:ring-2 focus:ring-[#2dcc70]"
                    />
                  </div>
                  <div>
                    <label htmlFor="owner-email" className="block text-xs font-semibold text-[#33475b] mb-1">
                      Email Address
                    </label>
                    <input
                      id="owner-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="owner@gmail.com"
                      className="w-full px-3 py-2 text-sm bg-white border border-[#d6deda] rounded-[9px] text-[#10365c] focus:outline-none focus:ring-2 focus:ring-[#2dcc70]"
                    />
                  </div>
                  <div>
                    <label htmlFor="owner-ref" className="block text-xs font-semibold text-[#33475b] mb-1">
                      NRIC / SSM Reference
                    </label>
                    <input
                      id="owner-ref"
                      type="text"
                      value={idReference}
                      onChange={(e) => setIdReference(e.target.value)}
                      placeholder="880412-10-5421"
                      className="w-full px-3 py-2 text-sm bg-white border border-[#d6deda] rounded-[9px] text-[#10365c] font-mono focus:outline-none focus:ring-2 focus:ring-[#2dcc70]"
                    />
                  </div>
                  <div>
                    <label htmlFor="owner-payout" className="block text-xs font-semibold text-[#33475b] mb-1">
                      Preferred Rent Payout
                    </label>
                    <select
                      id="owner-payout"
                      value={payoutMethod}
                      onChange={(e) => setPayoutMethod(e.target.value as PayoutMethod)}
                      className="w-full px-3 py-2 text-sm bg-white border border-[#d6deda] rounded-[9px] text-[#10365c] focus:outline-none focus:ring-2 focus:ring-[#2dcc70]"
                    >
                      <option value="Bank GIRO">Bank GIRO</option>
                      <option value="FAST Transfer">DuitNow / FAST Transfer</option>
                      <option value="Escrow">Escrow</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="owner-notes" className="block text-xs font-semibold text-[#33475b] mb-1">
                      Landlord Preferences
                    </label>
                    <input
                      id="owner-notes"
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="e.g. 24-month lease, small pets ok"
                      className="w-full px-3 py-2 text-sm bg-white border border-[#d6deda] rounded-[9px] text-[#10365c] focus:outline-none focus:ring-2 focus:ring-[#2dcc70]"
                    />
                  </div>
                </div>

                {formError && (
                  <p role="alert" className="text-xs font-semibold text-[#d14343]">
                    {formError}
                  </p>
                )}

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowManualForm(false)}
                    className="px-3.5 py-2 text-xs font-semibold text-[#55677a] bg-[#f2f5f3] rounded-[9px]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-bold text-[#10365c] bg-[#2dcc70] hover:bg-[#28b463] rounded-[9px] transition-colors"
                  >
                    Save Owner
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* Filter & Search Bar */}
          <div className="bg-white border border-[#e9eeeb] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-display text-sm font-bold text-[#10365c]">
              Registered Owners ({filteredOwners.length})
            </h2>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full sm:w-auto">
              <div className="relative w-full sm:w-48">
                <Search className="w-3.5 h-3.5 text-[#6b7a87] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  type="search"
                  aria-label="Search owners"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search owner or ID..."
                  className="pl-8 pr-3 py-1.5 text-xs bg-[#f6f8f7] border border-[#d6deda] rounded-[9px] text-[#10365c] placeholder:text-[#6b7a87] focus:outline-none focus:ring-2 focus:ring-[#2dcc70] w-full"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1 p-1 bg-[#f2f5f3] rounded-[9px] w-full sm:w-auto">
                {(['All', 'Individual', 'Joint', 'Corporate'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setTypeFilter(tab)}
                    className={`flex-1 sm:flex-initial px-2.5 py-1 text-xs font-semibold rounded-[7px] transition-colors whitespace-nowrap ${
                      typeFilter === tab
                        ? 'bg-white text-[#10365c] shadow-xs'
                        : 'text-[#55677a] hover:text-[#10365c]'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Clean 2-Column Owners Cards Grid */}
          {filteredOwners.length === 0 ? (
            <div className="bg-white border border-[#e9eeeb] rounded-2xl p-10 text-center text-xs text-[#6b7a87]">
              No owners match your search. Clear your filter or add a new owner above.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {filteredOwners.map((owner) => {
                const ownerProperties = properties.filter((p) => p.ownerId === owner.id);
                const isCddReady = owner.cddStatus === 'CDD Ready';

                return (
                  <article
                    key={owner.id}
                    data-testid={`owner-row-${owner.id}`}
                    className="bg-white border border-[#e9eeeb] rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-[#d6deda] transition-colors"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-display text-base font-bold text-[#10365c]">
                              {owner.name}
                            </h3>
                            {isCddReady && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold text-[#0b6b3a] bg-[#eaf4ee] border border-[#2dcc70]/50 rounded-md whitespace-nowrap">
                                <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                                CDD Ready
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-[#6b7a87] mt-0.5">
                            <span className="font-semibold text-[#0b6b3a]">{owner.ownershipType}</span>
                            <span aria-hidden="true" className="mx-1.5">·</span>
                            <span className="font-mono">{owner.idReference}</span>
                            <span aria-hidden="true" className="mx-1.5">·</span>
                            <span>{owner.payoutMethod}</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteOwner(owner.id)}
                          aria-label={`Delete owner ${owner.name}`}
                          className="p-1.5 text-[#6b7a87] hover:text-[#d14343] rounded-[7px] transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="text-xs text-[#55677a] flex flex-wrap gap-x-3 gap-y-0.5">
                        <span className="font-mono">{owner.phone}</span>
                        <span>{owner.email}</span>
                      </div>

                      {owner.notes && (
                        <p className="text-xs text-[#6b7a87] leading-relaxed">{owner.notes}</p>
                      )}

                      {/* Owned Properties (Read-only summary; managed via Listings) */}
                      <div className="pt-2 border-t border-[#e9eeeb] space-y-2">
                        <div className="text-xs font-semibold text-[#33475b]">
                          Owned Properties ({ownerProperties.length})
                        </div>

                        {ownerProperties.length === 0 ? (
                          <div className="p-2.5 border border-dashed border-[#d6deda] rounded-[9px] text-xs text-[#6b7a87]">
                            No property listings linked to this owner yet.
                          </div>
                        ) : (
                          <div className="space-y-1.5">
                            {ownerProperties.map((prop) => (
                              <div
                                key={prop.id}
                                className="flex items-center justify-between gap-2 px-3 py-2 bg-[#f6f8f7] border border-[#e9eeeb] rounded-xl"
                              >
                                <div className="min-w-0">
                                  <div className="text-xs font-bold text-[#10365c] truncate">
                                    {prop.title}
                                  </div>
                                  <div className="text-[11px] text-[#6b7a87] truncate tabular-nums">
                                    {prop.district} · RM {prop.price.toLocaleString('en-US')}
                                    {prop.listingMode === 'Rent' ? '/mo' : ''}
                                  </div>
                                </div>
                                <span className="text-[11px] font-semibold text-[#0b6b3a] whitespace-nowrap shrink-0">
                                  {prop.listingMode === 'Rent' ? 'For Rent' : 'For Sale'}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Footer Action: Add Property Listing */}
                    <div className="pt-3 border-t border-[#e9eeeb] flex justify-end">
                      <button
                        type="button"
                        onClick={() => onCreateListingForOwner(owner.id)}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#0b6b3a] bg-[#eaf4ee] hover:bg-[#2dcc70] hover:text-[#10365c] rounded-[9px] transition-colors whitespace-nowrap shrink-0"
                      >
                        <span>Add Property Listing</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
