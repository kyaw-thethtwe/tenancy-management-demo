import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { Owner, OwnershipType, PayoutMethod } from '../types/zurely';

interface OwnerMobilePortalProps {
  shareUrl: string;
  onSubmitOwner: (owner: Omit<Owner, 'id' | 'createdAt'>) => void;
  onDone?: () => void;
}

export const OwnerMobilePortal: React.FC<OwnerMobilePortalProps> = ({
  shareUrl,
  onSubmitOwner,
  onDone,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [copied, setCopied] = useState(false);
  const [submittedName, setSubmittedName] = useState<string | null>(null);

  // Step 1: Landlord Identity & Payout
  const [fullName, setFullName] = useState('');
  const [ownershipType, setOwnershipType] = useState<OwnershipType>('Individual');
  const [idReference, setIdReference] = useState('');
  const [nationality, setNationality] = useState('Malaysian');
  const [payoutMethod, setPayoutMethod] = useState<PayoutMethod>('FAST Transfer');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');

  // Step 2: Contact & Terms
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleCopyWhatsApp = () => {
    const whatsappMessage = `Hi! Please fill in your landlord & payout details in this 1-minute Zurely link so we can verify your unit & prepare the Tenancy Agreement:\n${shareUrl}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(whatsappMessage).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2400);
  };

  const handleQuickFill = () => {
    setError(null);
    setFullName('Encik Hafizuddin bin Omar');
    setOwnershipType('Individual');
    setIdReference('810715-08-5249');
    setNationality('Malaysian');
    setPayoutMethod('FAST Transfer');
    setPhone('+60 12-774 2201');
    setEmail('hafiz.omar@gmail.com');
    setNotes('Prefers 24-month tenancy; DuitNow rent transfer on 1st of month.');
  };

  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !idReference.trim()) {
      setError('Please enter Owner / Entity Name and NRIC / SSM No.');
      return;
    }
    setError(null);
    setStep(2);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    onSubmitOwner({
      name: fullName.trim(),
      ownershipType,
      phone: phone.trim() || '+60 12-000 1111',
      email: email.trim() || 'owner@gmail.com',
      idReference: idReference.trim(),
      nationality: nationality.trim() || 'Malaysian',
      payoutMethod,
      notes: notes.trim(),
      cddStatus: 'CDD Ready',
      source: 'WhatsApp Link',
    });
    setSubmittedName(fullName.trim());
    setStep(3);
  };

  const handleReset = () => {
    setSubmittedName(null);
    setStep(1);
    setFullName('');
    setIdReference('');
    setPhone('');
    setEmail('');
    setNotes('');
    setError(null);
  };

  return (
    <div className="max-w-md mx-auto space-y-4">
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

      <div className="bg-[#f6f8f7] border-2 border-[#10365c]/15 rounded-[28px] p-3 shadow-md">
        <div className="bg-white rounded-[22px] border border-[#e9eeeb] overflow-hidden">
          <div className="px-4 py-3.5 bg-[#10365c] text-white flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-[7px] bg-[#2dcc70] text-[#10365c] inline-flex items-center justify-center font-extrabold text-xs">
                Z
              </span>
              <div>
                <div className="text-xs font-bold leading-tight">Zurely · Owner Onboarding</div>
                <div className="text-[11px] text-white/75 leading-tight">
                  Landlord CDD &amp; Property Link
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

          {step !== 3 && (
            <div className="px-4 pt-3.5 pb-2 border-b border-[#e9eeeb] flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#0b6b3a]">
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                AMLA Landlord Verification
              </span>
              <span className="font-mono text-[11px] font-bold text-[#10365c]">
                Step {step} / 2
              </span>
            </div>
          )}

          {step === 1 && (
            <form onSubmit={handleNextStep} className="p-4 space-y-3.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-sm font-bold text-[#10365c]">
                  1 · Landlord CDD &amp; Payout
                </h2>
                <div className="flex items-center gap-1 bg-[#f2f5f3] p-0.5 rounded-[7px]">
                  {(['Individual', 'Joint', 'Corporate'] as OwnershipType[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setOwnershipType(t)}
                      className={`px-2 py-0.5 text-[11px] font-semibold rounded-[5px] ${
                        ownershipType === t
                          ? 'bg-white text-[#10365c] shadow-xs'
                          : 'text-[#6b7a87]'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="om-name" className="block font-semibold text-[#33475b] mb-1">
                  Owner / Company Name
                </label>
                <input
                  id="om-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Encik Hafizuddin bin Omar"
                  className="w-full px-3 py-2 text-xs border border-[#d6deda] rounded-[9px] text-[#10365c]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="om-nric" className="block font-semibold text-[#33475b] mb-1">
                    NRIC / SSM No.
                  </label>
                  <input
                    id="om-nric"
                    type="text"
                    value={idReference}
                    onChange={(e) => setIdReference(e.target.value)}
                    placeholder="810715-08-5249"
                    className="w-full px-3 py-2 text-xs font-mono border border-[#d6deda] rounded-[9px] text-[#10365c]"
                  />
                </div>
                <div>
                  <label htmlFor="om-nationality" className="block font-semibold text-[#33475b] mb-1">
                    Nationality
                  </label>
                  <input
                    id="om-nationality"
                    type="text"
                    value={nationality}
                    onChange={(e) => setNationality(e.target.value)}
                    placeholder="Malaysian"
                    className="w-full px-3 py-2 text-xs border border-[#d6deda] rounded-[9px] text-[#10365c]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="om-phone" className="block font-semibold text-[#33475b] mb-1">
                    WhatsApp No.
                  </label>
                  <input
                    id="om-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+60 12-774 2201"
                    className="w-full px-3 py-2 text-xs font-mono border border-[#d6deda] rounded-[9px] text-[#10365c]"
                  />
                </div>
                <div>
                  <label htmlFor="om-payout" className="block font-semibold text-[#33475b] mb-1">
                    Rent Payout
                  </label>
                  <select
                    id="om-payout"
                    value={payoutMethod}
                    onChange={(e) => setPayoutMethod(e.target.value as PayoutMethod)}
                    className="w-full px-2.5 py-2 text-xs border border-[#d6deda] rounded-[9px] text-[#10365c] bg-white"
                  >
                    <option value="FAST Transfer">DuitNow / FAST</option>
                    <option value="Bank GIRO">Bank GIRO</option>
                    <option value="Escrow">Escrow</option>
                  </select>
                </div>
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
                <span>Next: Contact &amp; Terms</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={handleSubmit} className="p-4 space-y-3.5 text-xs">
              <div>
                <h2 className="font-display text-sm font-bold text-[#10365c]">
                  2 · Contact &amp; Tenancy Terms
                </h2>
                <p className="text-[11px] text-[#6b7a87]">
                  Add your contact email and any preferred tenancy rules.
                </p>
              </div>

              <div>
                <label htmlFor="om-email" className="block font-semibold text-[#33475b] mb-1">
                  Email Address
                </label>
                <input
                  id="om-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="hafiz.omar@gmail.com"
                  className="w-full px-3 py-2 text-xs border border-[#d6deda] rounded-[9px] text-[#10365c]"
                />
              </div>

              <div>
                <label htmlFor="om-notes" className="block font-semibold text-[#33475b] mb-1">
                  Tenancy Terms / House Rules
                </label>
                <textarea
                  id="om-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Prefers 24-month corporate lease; allows small indoor pets."
                  className="w-full px-3 py-2 text-xs border border-[#d6deda] rounded-[9px] text-[#10365c]"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center justify-center gap-1 px-3 py-2.5 text-xs font-semibold text-[#55677a] bg-[#f2f5f3] rounded-[9px]"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  Back
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 px-3 text-xs font-bold text-[#10365c] bg-[#2dcc70] hover:bg-[#28b463] rounded-[9px] transition-colors"
                >
                  Submit Owner Profile &amp; CDD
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
                  Owner Profile Ready!
                </h2>
                <p className="text-xs text-[#55677a] leading-relaxed">
                  <strong>{submittedName}</strong> is now live in your Owners directory with{' '}
                  <strong className="text-[#0b6b3a]">CDD Ready</strong> status.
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
                  Submit Another Owner
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
