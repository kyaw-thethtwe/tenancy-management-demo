import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Building2,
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
import type { ClientRole, Lead, PropertyListing } from '../types/zurely';
import { matchLeadToListings, parseLeadRequirements } from '../utils/matching';
import { TenantMobilePortal } from './TenantMobilePortal';

interface LeadsPageProps {
  leads: Lead[];
  properties: PropertyListing[];
  onAddLead: (lead: Omit<Lead, 'id' | 'createdAt'>) => string;
  onUpdateLeadRemarks: (leadId: string, remarks: string) => void;
  onDeleteLead: (leadId: string) => void;
  onOpenPropertyWithLead: (propertyId: string, leadId: string) => void;
}

const REMARK_PRESETS = [
  {
    label: 'Pantai Dalam 3BR',
    text: '3-bed condo near Pantai Dalam, pet-friendly, budget under RM 3,200/mo with balcony',
  },
  {
    label: 'Bangsar 2BR',
    text: '2-bed furnished apartment in Bangsar, quiet street, under RM 3.5k monthly',
  },
  {
    label: 'Kota Kemuning 4BR',
    text: 'Buying 4-bed landed terrace in Kota Kemuning up to RM 1.5M with parking and garden',
  },
];

const SHAREABLE_TENANT_URL = 'https://zurely.my/t/kl-agent-92/intake';

export const LeadsPage: React.FC<LeadsPageProps> = ({
  leads,
  properties,
  onAddLead,
  onUpdateLeadRemarks,
  onDeleteLead,
  onOpenPropertyWithLead,
}) => {
  const detailPanelRef = useRef<HTMLElement | null>(null);
  const [viewMode, setViewMode] = useState<'agent' | 'tenant-link'>('agent');
  const [showManualForm, setShowManualForm] = useState(false);
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(leads[0]?.id || null);
  const [recentlySubmittedId, setRecentlySubmittedId] = useState<string | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);

  // Manual quick-entry fields
  const [name, setName] = useState('');
  const [role, setRole] = useState<ClientRole>('Tenant');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [targetMoveIn, setTargetMoveIn] = useState('2026-12-15');
  const [remarks, setRemarks] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'All' | ClientRole>('All');

  const liveParsed = useMemo(
    () => parseLeadRequirements(remarks, role),
    [remarks, role]
  );

  const livePreviewMatches = useMemo(() => {
    if (!remarks.trim()) return [];
    const draftLead: Lead = {
      id: 'draft',
      name: name || 'New Lead',
      role,
      phone,
      email,
      targetMoveIn,
      remarks,
      createdAt: '',
    };
    return matchLeadToListings(draftLead, properties);
  }, [remarks, role, name, phone, email, targetMoveIn, properties]);

  const leadRows = useMemo(() => {
    return leads
      .filter((lead) => {
        if (roleFilter !== 'All' && lead.role !== roleFilter) return false;
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          lead.name.toLowerCase().includes(q) ||
          lead.remarks.toLowerCase().includes(q) ||
          lead.email.toLowerCase().includes(q) ||
          (lead.occupationCompany || '').toLowerCase().includes(q)
        );
      })
      .map((lead) => ({
        lead,
        parsed: parseLeadRequirements(lead.remarks, lead.role),
        matches: matchLeadToListings(lead, properties),
      }));
  }, [leads, properties, roleFilter, searchQuery]);

  const activeRow = useMemo(() => {
    if (leadRows.length === 0) return null;
    return leadRows.find((r) => r.lead.id === selectedLeadId) || leadRows[0];
  }, [leadRows, selectedLeadId]);

  const cddReadyCount = useMemo(
    () => leads.filter((l) => l.cddStatus === 'CDD Ready').length,
    [leads]
  );

  const handleCopyTenantLink = () => {
    const message = `Hi! Please fill in this 1-minute Zurely link with your rental requirements & basic CDD details so I can match units for you:\n${SHAREABLE_TENANT_URL}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(message).catch(() => {});
    }
    setLinkCopied(true);
    window.setTimeout(() => setLinkCopied(false), 2400);
  };

  const handleMobilePortalSubmit = (leadInput: Omit<Lead, 'id' | 'createdAt'>) => {
    const newId = onAddLead(leadInput);
    setRecentlySubmittedId(newId);
    setSelectedLeadId(newId);
    return newId;
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Client name is required.');
      return;
    }
    if (!remarks.trim()) {
      setFormError('Enter human-language requirements in Remarks to match listings.');
      return;
    }
    setFormError(null);
    const newId = onAddLead({
      name: name.trim(),
      role,
      phone: phone.trim() || '+60 12-300 0000',
      email: email.trim() || 'client@gmail.com',
      targetMoveIn,
      remarks: remarks.trim(),
      cddStatus: 'Pending CDD',
      source: 'Agent Entry',
    });
    setSelectedLeadId(newId);
    setRecentlySubmittedId(newId);
    setShowManualForm(false);
    setName('');
    setPhone('');
    setEmail('');
    setRemarks('');
  };

  return (
    <div className="space-y-6">
      <h1 className="sr-only">Leads &amp; Natural-Language Matching</h1>

      {/* Clean Top Action Bar: View Switcher + Primary WhatsApp CTA + Manual Entry */}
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
              Agent Hub ({leads.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('tenant-link')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-[9px] transition-colors whitespace-nowrap ${
                viewMode === 'tenant-link'
                  ? 'bg-[#10365c] text-white'
                  : 'text-[#55677a] hover:text-[#10365c]'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
              Tenant Link View
            </button>
          </div>

          <span className="text-xs text-[#6b7a87] font-medium hidden md:inline">
            {cddReadyCount} CDD Ready · {properties.filter((p) => p.status === 'Available').length} Available Listings
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyTenantLink}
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
                Copy &amp; Share Tenant Link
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
                  Add Lead
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Mode 2: Tenant Mobile Intake View */}
      {viewMode === 'tenant-link' ? (
        <TenantMobilePortal
          shareUrl={SHAREABLE_TENANT_URL}
          onSubmitLead={handleMobilePortalSubmit}
          onDone={() => setViewMode('agent')}
        />
      ) : (
        <div className="space-y-5">
          {/* Collapsible Manual Lead Entry */}
          {showManualForm && (
            <section
              aria-labelledby="lead-intake-heading"
              className="bg-white border border-[#d6deda] rounded-2xl p-5 space-y-4 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#e9eeeb]">
                <div>
                  <h2 id="lead-intake-heading" className="font-display text-sm font-bold text-[#10365c]">
                    Add Lead Manually
                  </h2>
                  <p className="text-xs text-[#6b7a87]">
                    Describe client preferences in plain English to match listings immediately.
                  </p>
                </div>
                <div className="flex items-center gap-1 p-1 bg-[#f2f5f3] rounded-[9px]">
                  {(['Tenant', 'Buyer'] as ClientRole[]).map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setRole(option)}
                      className={`px-3 py-1 text-xs font-semibold rounded-[7px] transition-colors ${
                        role === option
                          ? 'bg-white text-[#10365c] shadow-xs'
                          : 'text-[#55677a]'
                      }`}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>

              <form onSubmit={handleManualSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  <div>
                    <label htmlFor="lead-name" className="block text-xs font-semibold text-[#33475b] mb-1">
                      Client Name
                    </label>
                    <input
                      id="lead-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Nurul Aisyah"
                      className="w-full px-3 py-2 text-sm bg-white border border-[#d6deda] rounded-[9px] text-[#10365c] focus:outline-none focus:ring-2 focus:ring-[#2dcc70]"
                    />
                  </div>
                  <div>
                    <label htmlFor="lead-phone" className="block text-xs font-semibold text-[#33475b] mb-1">
                      Phone Number
                    </label>
                    <input
                      id="lead-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+60 12-345 6789"
                      className="w-full px-3 py-2 text-sm bg-white border border-[#d6deda] rounded-[9px] text-[#10365c] focus:outline-none focus:ring-2 focus:ring-[#2dcc70]"
                    />
                  </div>
                  <div>
                    <label htmlFor="lead-email" className="block text-xs font-semibold text-[#33475b] mb-1">
                      Email Address
                    </label>
                    <input
                      id="lead-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nurul@gmail.com"
                      className="w-full px-3 py-2 text-sm bg-white border border-[#d6deda] rounded-[9px] text-[#10365c] focus:outline-none focus:ring-2 focus:ring-[#2dcc70]"
                    />
                  </div>
                  <div>
                    <label htmlFor="lead-date" className="block text-xs font-semibold text-[#33475b] mb-1">
                      Target Move-In Date
                    </label>
                    <input
                      id="lead-date"
                      type="date"
                      value={targetMoveIn}
                      onChange={(e) => setTargetMoveIn(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white border border-[#d6deda] rounded-[9px] text-[#10365c] font-mono focus:outline-none focus:ring-2 focus:ring-[#2dcc70]"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <label htmlFor="lead-remarks" className="text-xs font-semibold text-[#33475b]">
                      Remarks (Human-Language Requirements)
                    </label>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {REMARK_PRESETS.map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            setRemarks(preset.text);
                            setRole(preset.text.toLowerCase().includes('buying') ? 'Buyer' : 'Tenant');
                          }}
                          className="px-2 py-0.5 text-xs font-semibold text-[#0b6b3a] bg-[#eaf4ee] hover:bg-[#d8ecdf] rounded-[7px] transition-colors"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <textarea
                    id="lead-remarks"
                    rows={2}
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder="e.g. 3-bed condo near Pantai Dalam, pet-friendly, budget under RM 3,200/mo, balcony"
                    className="w-full px-3 py-2 text-sm bg-white border border-[#d6deda] rounded-[9px] text-[#10365c] focus:outline-none focus:ring-2 focus:ring-[#2dcc70]"
                  />
                  {remarks.trim() && (
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-[#55677a]">
                        <strong className="text-[#10365c]">Parsed:</strong>{' '}
                        {liveParsed.summaryTokens.join(' · ') || 'Free-text matching active'}
                      </span>
                      <span className="font-mono font-bold text-[#0b6b3a]">
                        {livePreviewMatches.length} matching listing{livePreviewMatches.length === 1 ? '' : 's'}
                      </span>
                    </div>
                  )}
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
                    Save Lead &amp; Match Listings
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* Clean Master-Detail Agent Hub */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Incoming Leads List */}
            <section
              aria-labelledby="incoming-leads-heading"
              className="lg:col-span-5 bg-white border border-[#e9eeeb] rounded-2xl overflow-hidden"
            >
              <div className="p-4 border-b border-[#e9eeeb] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 id="incoming-leads-heading" className="font-display text-sm font-bold text-[#10365c]">
                    Incoming Leads ({leadRows.length})
                  </h2>
                  <div className="flex items-center gap-1 p-0.5 bg-[#f2f5f3] rounded-[8px]">
                    {(['All', 'Tenant', 'Buyer'] as const).map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setRoleFilter(tab)}
                        className={`px-2.5 py-1 text-xs font-semibold rounded-[6px] transition-colors ${
                          roleFilter === tab
                            ? 'bg-white text-[#10365c] shadow-xs'
                            : 'text-[#55677a] hover:text-[#10365c]'
                        }`}
                      >
                        {tab}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#6b7a87] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                  <input
                    type="search"
                    aria-label="Search leads or remarks"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search client, area, or remark..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#f6f8f7] border border-[#d6deda] rounded-[9px] text-[#10365c] placeholder:text-[#6b7a87] focus:outline-none focus:ring-2 focus:ring-[#2dcc70]"
                  />
                </div>
              </div>

              {leadRows.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#6b7a87]">
                  No leads match your current filter.
                </div>
              ) : (
                <div className="divide-y divide-[#e9eeeb]">
                  {leadRows.map(({ lead, parsed, matches }) => {
                    const isSelected = activeRow?.lead.id === lead.id;
                    const isCddReady = lead.cddStatus === 'CDD Ready';
                    const isRecent = lead.id === recentlySubmittedId;
                    return (
                      <button
                        key={lead.id}
                        type="button"
                        data-testid={`lead-row-${lead.id}`}
                        onClick={() => {
                          setSelectedLeadId(lead.id);
                          if (window.innerWidth < 1024) {
                            detailPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                          }
                        }}
                        className={`w-full text-left p-4 space-y-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2dcc70] ${
                          isSelected
                            ? 'bg-[#eaf4ee]/65 border-l-4 border-l-[#2dcc70]'
                            : 'hover:bg-[#f6f8f7]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {isRecent && (
                                <span className="px-1.5 py-0.5 text-[10px] font-bold bg-[#10365c] text-white rounded">
                                  New
                                </span>
                              )}
                              <span className="font-display text-sm font-bold text-[#10365c] truncate">
                                {lead.name}
                              </span>
                            </div>
                            <div className="text-xs text-[#6b7a87] mt-0.5 tabular-nums">
                              <span className={lead.role === 'Buyer' ? 'text-[#1548aa] font-semibold' : 'text-[#0b6b3a] font-semibold'}>
                                {lead.role}
                              </span>
                              {parsed.locations[0] ? ` · ${parsed.locations[0]}` : ''}
                              {parsed.maxBudget
                                ? ` · RM ${parsed.maxBudget.toLocaleString('en-US')}${lead.role === 'Tenant' ? '/mo' : ''}`
                                : ''}
                            </div>
                          </div>

                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold rounded-md whitespace-nowrap shrink-0 ${
                              isCddReady
                                ? 'text-[#0b6b3a] bg-[#eaf4ee] border border-[#2dcc70]/50'
                                : 'text-[#6b7a87] bg-[#f2f5f3] border border-[#e9eeeb]'
                            }`}
                          >
                            {isCddReady && <ShieldCheck className="w-3 h-3" aria-hidden="true" />}
                            {isCddReady ? 'CDD Ready' : 'CDD Pending'}
                          </span>
                        </div>

                        <p className="text-xs text-[#55677a] line-clamp-2 leading-relaxed">
                          {lead.remarks}
                        </p>

                        <div
                          className={`px-3 py-1.5 rounded-[8px] flex items-center justify-between text-xs font-semibold ${
                            matches.length > 0
                              ? 'bg-[#eaf4ee] text-[#0b6b3a]'
                              : 'bg-[#f6f8f7] text-[#6b7a87]'
                          }`}
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
                            {matches.length} Matched Unit{matches.length === 1 ? '' : 's'}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Right: Selected Lead Remarks & Matched Units */}
            <section
              ref={detailPanelRef}
              aria-label="Selected lead details and matched units"
              className="lg:col-span-7 bg-white border border-[#e9eeeb] rounded-2xl p-5 sm:p-6 space-y-5"
            >
              {!activeRow ? (
                <div className="p-10 text-center text-xs text-[#6b7a87]">
                  Select a lead on the left or add a new lead to see matched units.
                </div>
              ) : (
                <>
                  {/* Lead Header */}
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#e9eeeb]">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-lg font-extrabold text-[#10365c]">
                          {activeRow.lead.name}
                        </h2>
                        {activeRow.lead.cddStatus === 'CDD Ready' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold text-[#0b6b3a] bg-[#eaf4ee] border border-[#2dcc70]/50 rounded-md">
                            <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                            CDD Ready
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#55677a] flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <span className="font-semibold text-[#10365c]">{activeRow.lead.role}</span>
                        <span>· Move-in: <span className="font-mono">{activeRow.lead.targetMoveIn || 'Flexible'}</span></span>
                        <span className="font-mono">{activeRow.lead.phone}</span>
                        <span>{activeRow.lead.email}</span>
                      </div>
                      {(activeRow.lead.nricOrPassport || activeRow.lead.occupationCompany) && (
                        <div className="text-xs text-[#6b7a87] pt-0.5">
                          {activeRow.lead.nricOrPassport && (
                            <span className="font-mono mr-2">ID {activeRow.lead.nricOrPassport}</span>
                          )}
                          {activeRow.lead.nationality && <span className="mr-2">· {activeRow.lead.nationality}</span>}
                          {activeRow.lead.occupationCompany && <span>· {activeRow.lead.occupationCompany}</span>}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onDeleteLead(activeRow.lead.id)}
                      aria-label={`Delete lead ${activeRow.lead.name}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#6b7a87] hover:text-[#d14343] hover:bg-red-50 rounded-[8px] transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Remove
                    </button>
                  </div>

                  {/* Editable Natural-Language Remarks */}
                  <div className="space-y-2">
                    <label
                      htmlFor={`remark-${activeRow.lead.id}`}
                      className="block text-xs font-bold text-[#33475b]"
                    >
                      Requirements (Editable Natural Language)
                    </label>
                    <textarea
                      id={`remark-${activeRow.lead.id}`}
                      rows={2}
                      value={activeRow.lead.remarks}
                      onChange={(e) => onUpdateLeadRemarks(activeRow.lead.id, e.target.value)}
                      placeholder="Type human requirements (budget, bedrooms, area, pets, MRT)..."
                      className="w-full px-3 py-2 text-sm bg-[#f6f8f7] border border-[#d6deda] rounded-[9px] text-[#10365c] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2dcc70]"
                    />
                    <div className="text-xs text-[#6b7a87]">
                      {activeRow.parsed.summaryTokens.length > 0 ? (
                        <>
                          <span className="font-semibold text-[#33475b]">Detected: </span>
                          {activeRow.parsed.summaryTokens.join(' · ')}
                        </>
                      ) : (
                        <span>Add budget, bedrooms, area, or amenities to refine matches.</span>
                      )}
                    </div>
                  </div>

                  {/* Matched Units List */}
                  <div className="space-y-3 pt-1">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-sm font-bold text-[#10365c]">
                        Matched Units ({activeRow.matches.length})
                      </h3>
                    </div>

                    {activeRow.matches.length === 0 ? (
                      <div className="p-6 border border-dashed border-[#d6deda] rounded-xl text-center text-xs text-[#6b7a87]">
                        No current listings match these requirements. Adjust the remarks above or add a matching listing under Properties &amp; TA.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {activeRow.matches.map((match) => (
                          <div
                            key={match.property.id}
                            className="p-3.5 border border-[#e9eeeb] rounded-2xl bg-white hover:border-[#2dcc70] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                          >
                            <div className="flex items-start gap-3.5 min-w-0">
                              <div className="w-20 h-16 rounded-xl overflow-hidden bg-[#f2f5f3] shrink-0">
                                <img
                                  src={match.property.imageUrl}
                                  alt={match.property.title}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div className="min-w-0 space-y-1">
                                <div className="font-display text-sm font-bold text-[#10365c] truncate">
                                  {match.property.title}
                                </div>
                                <div className="text-xs text-[#6b7a87] tabular-nums">
                                  <span>{match.property.district}</span>
                                  <span aria-hidden="true" className="mx-1.5">·</span>
                                  <span>{match.property.bedrooms} Bed</span>
                                  <span aria-hidden="true" className="mx-1.5">·</span>
                                  <span className="font-mono font-bold text-[#10365c]">
                                    RM {match.property.price.toLocaleString('en-US')}
                                    {match.property.listingMode === 'Rent' ? '/mo' : ''}
                                  </span>
                                  <span aria-hidden="true" className="mx-1.5">·</span>
                                  <span className="font-mono font-bold text-[#0b6b3a]">
                                    {match.score}% match
                                  </span>
                                </div>
                                {match.reasons.length > 0 && (
                                  <div className="text-xs text-[#55677a] truncate">
                                    {match.reasons.slice(0, 4).join(' · ')}
                                  </div>
                                )}
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                onOpenPropertyWithLead(match.property.id, activeRow.lead.id)
                              }
                              aria-label={`Draft TA for ${activeRow.lead.name} at ${match.property.title}`}
                              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#10365c] hover:bg-[#0b2744] rounded-[9px] transition-colors whitespace-nowrap shrink-0"
                            >
                              <span>Draft TA</span>
                              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
};
