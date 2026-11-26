import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { ClientRole, Lead } from '../types/zurely';

interface TenantMobilePortalProps {
  shareUrl: string;
  onSubmitLead: (lead: Omit<Lead, 'id' | 'createdAt'>) => string;
  onDone?: () => void;
}

export const TenantMobilePortal: React.FC<TenantMobilePortalProps> = ({
  shareUrl,
  onSubmitLead,
  onDone,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [copied, setCopied] = useState(false);
  const [submittedName, setSubmittedName] = useState<string | null>(null);

  // Step 1: Preferences
  const [role, setRole] = useState<ClientRole>('Tenant');
  const [area, setArea] = useState('');
  const [budget, setBudget] = useState('');
  const [moveIn, setMoveIn] = useState('2026-12-15');
  const [remarks, setRemarks] = useState('');

  // Step 2: Identity & AMLA CDD
  const [fullName, setFullName] = useState('');
  const [isMalaysian, setIsMalaysian] = useState(true);
  const [customNationality, setCustomNationality] = useState('Singaporean');
  const [nricOrPassport, setNricOrPassport] = useState('');
  const [occupationCompany, setOccupationCompany] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleCopyWhatsApp = () => {
    const whatsappMessage = `Hi! Please fill in this 1-minute Zurely link with your rental requirements & basic CDD details so I can shortlist matching units for you:\n${shareUrl}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(whatsappMessage).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2400);
  };

  const handleQuickFill = () => {
    setError(null);
    setRole('Tenant');
    setArea('Pantai Dalam');
    setBudget('3100');
    setMoveIn('2026-12-15');
    setRemarks('3-bed condo near LRT, pet-friendly with balcony and pool');
    setFullName('Nurul Aisyah binti Razak');
    setIsMalaysian(true);
    setNricOrPassport('940522-10-6318');
    setOccupationCompany('Senior UX Designer · Carsome MY');
    setPhone('+60 13-482 7710');
    setEmail('aisyah.razak@gmail.com');
  };

  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!area.trim() && !remarks.trim()) {
      setError('Enter a preferred area or describe what unit you are looking for.');
      return;
    }
    setError(null);
    setStep(2);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !nricOrPassport.trim() || !occupationCompany.trim()) {
      setError('Please complete Full Name, NRIC/Passport No., and Occupation/Employer.');
      return;
    }
    setError(null);

    const parsedBudget = Number(budget.replace(/,/g, ''));
    const budgetText =
      Number.isFinite(parsedBudget) && parsedBudget > 0
        ? role === 'Buyer'
          ? `budget up to RM ${parsedBudget.toLocaleString('en-US')}`
          : `budget under RM ${parsedBudget.toLocaleString('en-US')}/mo`
        : '';
    const areaText = area.trim() ? `in ${area.trim()}` : '';
    const baseRemarks = remarks.trim();

    const parts = [baseRemarks];
    if (areaText && !baseRemarks.toLowerCase().includes(area.trim().toLowerCase())) {
      parts.push(areaText);
    }
    if (budgetText && !/\brm\b|\d+k|\d+m/i.test(baseRemarks)) {
      parts.push(budgetText);
    }
    const combinedRemarks =
      parts.filter(Boolean).join(', ') ||
      `Seeking ${role.toLowerCase()} unit ${areaText} ${budgetText}`.trim();

    onSubmitLead({
      name: fullName.trim(),
      role,
      phone: phone.trim() || '+60 12-000 0000',
      email: email.trim() || 'tenant@gmail.com',
      targetMoveIn: moveIn,
      remarks: combinedRemarks,
      nricOrPassport: nricOrPassport.trim(),
      nationality: isMalaysian ? 'Malaysian' : customNationality.trim() || 'Non-Malaysian',
      occupationCompany: occupationCompany.trim(),
      cddStatus: 'CDD Ready',
      source: 'WhatsApp Link',
    });

    setSubmittedName(fullName.trim());
    setStep(3);
  };

  const handleReset = () => {
    setSubmittedName(null);
    setStep(1);
    setArea('');
    setBudget('');
    setRemarks('');
    setFullName('');
    setNricOrPassport('');
    setOccupationCompany('');
    setPhone('');
    setEmail('');
    setError(null);
  };

  return (
    <div className="max-w-md mx-auto space-y-4">
      {/* Shareable URL Bar */}
      <div className="bg-white border border-[#e9eeeb] rounded-2xl p-3.5 flex items-center justify-between gap-2">
        <code className="text-xs font-mono text-[#10365c] truncate px-1">{shareUrl}</code>
        <button
          type="button"
          onClick={handleCopyWhatsApp}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-[#10365c] bg-[#eaf4ee] hover:bg-[#2dcc70] rounded-[9px] transition-colors whitespace-nowrap shrink-0"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-[#0b6b3a]" aria-hidden="true" />
              Copied
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5 text-[#0b6b3a]" aria-hidden="true" />
              Copy Link
            </>
          )}
        </button>
      </div>

      {/* Mobile Phone Frame */}
      <div className="bg-[#f6f8f7] border-2 border-[#10365c]/15 rounded-[28px] p-3 shadow-md">
        <div className="bg-white rounded-[22px] border border-[#e9eeeb] overflow-hidden">
          {/* App Header */}
          <div className="px-4 py-3.5 bg-[#10365c] text-white flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-[7px] bg-[#2dcc70] text-[#10365c] inline-flex items-center justify-center font-extrabold text-xs">
                Z
              </span>
              <div>
                <div className="text-xs font-bold leading-tight">Zurely · Tenant Intake</div>
                <div className="text-[11px] text-white/75 leading-tight">
                  Preferences &amp; AMLA CDD
                </div>
              </div>
            </div>

            {step !== 3 && (
              <button
                type="button"
                onClick={handleQuickFill}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold bg-[#2dcc70] text-[#10365c] hover:bg-[#28b463] rounded-[7px] transition-colors whitespace-nowrap"
              >
                <Sparkles className="w-3 h-3" aria-hidden="true" />
                Quick Fill
              </button>
            )}
          </div>

          {/* Agent Trust Strip & Step Progress */}
          {step !== 3 && (
            <div className="px-4 pt-3.5 pb-2 border-b border-[#e9eeeb] space-y-2.5">
              <div className="px-3 py-2 rounded-xl bg-[#eaf4ee] border border-[#2dcc70]/35 flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-7 h-7 rounded-full bg-[#10365c] text-white font-bold text-[11px] flex items-center justify-center shrink-0">
                    KL
                  </span>
                  <div className="min-w-0">
                    <div className="font-bold text-[#10365c] truncate flex items-center gap-1">
                      Zurely Partner Agent
                      <ShieldCheck className="w-3.5 h-3.5 text-[#0b6b3a] shrink-0" aria-hidden="true" />
                    </div>
                    <div className="text-[11px] text-[#55677a]">REN 48902 · Verified</div>
                  </div>
                </div>
                <span className="font-mono text-[11px] font-bold text-[#0b6b3a] whitespace-nowrap">
                  Step {step} / 2
                </span>
              </div>
            </div>
          )}

          {step === 1 && (
            <form onSubmit={handleNextStep} className="p-4 space-y-3.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-sm font-bold text-[#10365c]">
                    1 · Property Preferences
                  </h2>
                  <p className="text-[11px] text-[#6b7a87]">Tell us what you are looking for.</p>
                </div>
                <div className="flex items-center gap-1 bg-[#f2f5f3] p-0.5 rounded-[7px]">
                  {(['Tenant', 'Buyer'] as ClientRole[]).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setRole(opt)}
                      className={`px-2.5 py-1 text-[11px] font-semibold rounded-[6px] transition-colors ${
                        role === opt
                          ? 'bg-white text-[#10365c] shadow-xs'
                          : 'text-[#6b7a87]'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="tm-area" className="block font-semibold text-[#33475b] mb-1">
                  Preferred Area / Condo
                </label>
                <input
                  id="tm-area"
                  type="text"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="e.g. Pantai Dalam, Bangsar, Mont Kiara"
                  className="w-full px-3 py-2 text-xs border border-[#d6deda] rounded-[9px] text-[#10365c] focus:outline-none focus:ring-2 focus:ring-[#2dcc70]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="tm-budget" className="block font-semibold text-[#33475b] mb-1">
                    {role === 'Buyer' ? 'Max Budget (RM)' : 'Monthly Budget (RM)'}
                  </label>
                  <input
                    id="tm-budget"
                    type="number"
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    placeholder={role === 'Buyer' ? '1500000' : '3200'}
                    className="w-full px-3 py-2 text-xs font-mono border border-[#d6deda] rounded-[9px] text-[#10365c] focus:outline-none focus:ring-2 focus:ring-[#2dcc70]"
                  />
                </div>
                <div>
                  <label htmlFor="tm-movein" className="block font-semibold text-[#33475b] mb-1">
                    Target Move-In
                  </label>
                  <input
                    id="tm-movein"
                    type="date"
                    value={moveIn}
                    onChange={(e) => setMoveIn(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono border border-[#d6deda] rounded-[9px] text-[#10365c] focus:outline-none focus:ring-2 focus:ring-[#2dcc70]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="tm-remarks" className="block font-semibold text-[#33475b] mb-1">
                  Remarks
                </label>
                <textarea
                  id="tm-remarks"
                  rows={3}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Tell us what you need — e.g. 3 bedrooms, near LRT, pet-friendly, balcony."
                  className="w-full px-3 py-2 text-xs border border-[#d6deda] rounded-[9px] text-[#10365c] focus:outline-none focus:ring-2 focus:ring-[#2dcc70]"
                />
              </div>

              {error && (
                <p role="alert" className="text-[11px] font-semibold text-[#d14343]">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="w-full py-2.5 px-3 text-xs font-bold text-white bg-[#10365c] hover:bg-[#0b2744] rounded-[9px] transition-colors flex items-center justify-center gap-1.5"
              >
                <span>Next: Identity &amp; CDD</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={handleSubmit} className="p-4 space-y-3.5 text-xs">
              <div>
                <h2 className="font-display text-sm font-bold text-[#10365c]">
                  2 · Quick Identity &amp; AMLA CDD
                </h2>
                <p className="text-[11px] text-[#6b7a87]">
                  Collected once for compliant screening and Tenancy Agreement prep.
                </p>
              </div>

              <div>
                <label htmlFor="tm-name" className="block font-semibold text-[#33475b] mb-1">
                  Full Name (Per NRIC / Passport)
                </label>
                <input
                  id="tm-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Nurul Aisyah binti Razak"
                  className="w-full px-3 py-2 text-xs border border-[#d6deda] rounded-[9px] text-[#10365c] focus:outline-none focus:ring-2 focus:ring-[#2dcc70]"
                />
              </div>

              <div>
                <span className="block font-semibold text-[#33475b] mb-1">Nationality</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setIsMalaysian(true)}
                    className={`py-2 px-3 rounded-[9px] border font-semibold transition-colors ${
                      isMalaysian
                        ? 'bg-[#eaf4ee] border-[#2dcc70] text-[#0b6b3a]'
                        : 'bg-white border-[#d6deda] text-[#55677a]'
                    }`}
                  >
                    Malaysian
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsMalaysian(false)}
                    className={`py-2 px-3 rounded-[9px] border font-semibold transition-colors ${
                      !isMalaysian
                        ? 'bg-[#eaf4ee] border-[#2dcc70] text-[#0b6b3a]'
                        : 'bg-white border-[#d6deda] text-[#55677a]'
                    }`}
                  >
                    Non-Malaysian
                  </button>
                </div>
                {!isMalaysian && (
                  <input
                    type="text"
                    aria-label="Specify nationality"
                    value={customNationality}
                    onChange={(e) => setCustomNationality(e.target.value)}
                    placeholder="e.g. Singaporean, British"
                    className="mt-2 w-full px-3 py-2 text-xs border border-[#d6deda] rounded-[9px] text-[#10365c]"
                  />
                )}
              </div>

              <div>
                <label htmlFor="tm-nric" className="block font-semibold text-[#33475b] mb-1">
                  {isMalaysian ? 'NRIC Number' : 'Passport Number'}
                </label>
                <input
                  id="tm-nric"
                  type="text"
                  value={nricOrPassport}
                  onChange={(e) => setNricOrPassport(e.target.value)}
                  placeholder={isMalaysian ? 'e.g. 940522-10-6318' : 'e.g. E4829104K'}
                  className="w-full px-3 py-2 text-xs font-mono border border-[#d6deda] rounded-[9px] text-[#10365c] focus:outline-none focus:ring-2 focus:ring-[#2dcc70]"
                />
              </div>

              <div>
                <label htmlFor="tm-occupation" className="block font-semibold text-[#33475b] mb-1">
                  Occupation / Employer
                </label>
                <input
                  id="tm-occupation"
                  type="text"
                  value={occupationCompany}
                  onChange={(e) => setOccupationCompany(e.target.value)}
                  placeholder="e.g. Senior UX Designer · Carsome MY"
                  className="w-full px-3 py-2 text-xs border border-[#d6deda] rounded-[9px] text-[#10365c] focus:outline-none focus:ring-2 focus:ring-[#2dcc70]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="tm-phone" className="block font-semibold text-[#33475b] mb-1">
                    WhatsApp No.
                  </label>
                  <input
                    id="tm-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+60 13-482 7710"
                    className="w-full px-3 py-2 text-xs font-mono border border-[#d6deda] rounded-[9px] text-[#10365c]"
                  />
                </div>
                <div>
                  <label htmlFor="tm-email" className="block font-semibold text-[#33475b] mb-1">
                    Email
                  </label>
                  <input
                    id="tm-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="aisyah@gmail.com"
                    className="w-full px-3 py-2 text-xs border border-[#d6deda] rounded-[9px] text-[#10365c]"
                  />
                </div>
              </div>

              {error && (
                <p role="alert" className="text-[11px] font-semibold text-[#d14343]">
                  {error}
                </p>
              )}

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setStep(1);
                  }}
                  className="inline-flex items-center justify-center gap-1 px-3 py-2.5 text-xs font-semibold text-[#55677a] bg-[#f2f5f3] hover:bg-[#e9eeeb] rounded-[9px] transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  Back
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 px-3 text-xs font-bold text-[#10365c] bg-[#2dcc70] hover:bg-[#28b463] rounded-[9px] transition-colors"
                >
                  Submit Profile &amp; Match Units
                </button>
              </div>
            </form>
          )}

          {step === 3 && (
            <div className="p-6 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-[#eaf4ee] text-[#0b6b3a] mx-auto flex items-center justify-center">
                <Check className="w-6 h-6" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h2 className="font-display text-base font-bold text-[#10365c]">
                  Profile Submitted!
                </h2>
                <p className="text-xs text-[#55677a] leading-relaxed">
                  <strong>{submittedName}</strong> is now in your Agent Hub with a{' '}
                  <strong className="text-[#0b6b3a]">CDD Ready</strong> badge and auto-matched listings.
                </p>
              </div>

              <div className="space-y-2 pt-1">
                {onDone && (
                  <button
                    type="button"
                    onClick={onDone}
                    className="w-full py-2.5 px-4 text-xs font-bold text-[#10365c] bg-[#2dcc70] hover:bg-[#28b463] rounded-[9px] transition-colors inline-flex items-center justify-center gap-1.5"
                  >
                    <span>View in Agent Hub</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleReset}
                  className="w-full py-2 text-xs font-semibold text-[#55677a] hover:text-[#10365c] bg-[#f2f5f3] rounded-[9px] transition-colors"
                >
                  Submit Another Tenant
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
