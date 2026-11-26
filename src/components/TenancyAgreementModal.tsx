import React, { useEffect, useState } from 'react';
import { CheckCircle2, Download, FileDown, Printer, ShieldCheck, X } from 'lucide-react';
import type { TenancyAgreementDraft } from '../types/zurely';
import { buildTenancyAgreementPdfBlob } from '../utils/pdfExport';

interface TenancyAgreementModalProps {
  draft: TenancyAgreementDraft | null;
  onClose: () => void;
}

export const TenancyAgreementModal: React.FC<TenancyAgreementModalProps> = ({
  draft,
  onClose,
}) => {
  const [partiesVerified, setPartiesVerified] = useState(false);
  const [eStamped, setEStamped] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  useEffect(() => {
    setPartiesVerified(false);
    setEStamped(false);
    setExportNotice(null);
  }, [draft?.id]);

  if (!draft) return null;

  const slug = draft.propertyTitle.replace(/\s+/g, '-').toLowerCase();

  const triggerDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDownloadTxt = () => {
    const blob = new Blob([draft.documentText], { type: 'text/plain;charset=utf-8' });
    triggerDownload(blob, `${draft.referenceCode}-${slug}.txt`);
    setExportNotice(`Downloaded ${draft.referenceCode}-${slug}.txt`);
  };

  const handleDownloadPdf = (customMessage?: string) => {
    const pdfBlob = buildTenancyAgreementPdfBlob(draft, {
      partiesVerified,
      eStamped,
    });
    triggerDownload(pdfBlob, `${draft.referenceCode}-${slug}.pdf`);
    setExportNotice(customMessage || `Downloaded ${draft.referenceCode}-${slug}.pdf`);
  };

  const handlePrintOrPdf = () => {
    const startedAt = performance.now();
    try {
      window.print();
    } catch {
      handleDownloadPdf('Browser print unavailable in this frame — PDF downloaded instead.');
      return;
    }
    const elapsed = performance.now() - startedAt;
    if (elapsed < 80) {
      // Embedded preview iframes often suppress window.print() immediately without opening a dialog.
      handleDownloadPdf(
        `Preview blocked the print dialog — downloaded ${draft.referenceCode}-${slug}.pdf instead.`
      );
    } else {
      setExportNotice('Print dialog opened.');
    }
  };

  const activeStage = eStamped ? 4 : partiesVerified ? 2 : 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ta-modal-title"
      className="print-modal-root fixed inset-0 z-50 flex items-center justify-center bg-[#10365c]/45 backdrop-blur-xs p-4"
    >
      <div className="print-modal-card bg-white border border-[#d6deda] rounded-[20px] max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-xl">
        {/* Modal Header */}
        <div className="no-print px-4 sm:px-6 py-4 border-b border-[#e9eeeb] bg-[#f6f8f7]">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="font-mono text-xs text-[#0b6b3a] font-semibold">
                {draft.referenceCode}
              </div>
              <h2 id="ta-modal-title" className="font-display text-lg font-extrabold text-[#10365c]">
                Tenancy Agreement Draft
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close tenancy agreement preview"
              className="p-1.5 -mr-1.5 -mt-1 text-[#6b7a87] hover:text-[#10365c] hover:bg-[#e9eeeb]/70 rounded-[9px] transition-colors shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPartiesVerified((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-[9px] border transition-colors whitespace-nowrap shrink-0 ${
                partiesVerified
                  ? 'bg-[#eaf4ee] border-[#2dcc70] text-[#0b6b3a]'
                  : 'bg-white border-[#d6deda] hover:border-[#2dcc70] text-[#10365c]'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              {partiesVerified ? 'Parties Verified' : 'Verify Parties'}
            </button>

            <button
              type="button"
              onClick={() => {
                setPartiesVerified(true);
                setEStamped((s) => !s);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-[9px] border transition-colors whitespace-nowrap shrink-0 ${
                eStamped
                  ? 'bg-[#eaf4ee] border-[#2dcc70] text-[#0b6b3a]'
                  : 'bg-white border-[#d6deda] hover:border-[#2dcc70] text-[#10365c]'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              {eStamped ? 'LHDN E-Stamped' : 'Issue LHDN E-Stamp'}
            </button>

            <button
              type="button"
              onClick={handleDownloadTxt}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#10365c] bg-white border border-[#d6deda] hover:border-[#2dcc70] rounded-[9px] transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Download .txt
            </button>

            <button
              type="button"
              onClick={() => handleDownloadPdf()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#10365c] bg-white border border-[#d6deda] hover:border-[#2dcc70] rounded-[9px] transition-colors whitespace-nowrap shrink-0"
            >
              <FileDown className="w-3.5 h-3.5 text-[#0b6b3a]" aria-hidden="true" />
              Download PDF
            </button>

            <button
              type="button"
              onClick={handlePrintOrPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-[#10365c] bg-[#2dcc70] hover:bg-[#28b463] rounded-[9px] transition-colors whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              Print / PDF
            </button>
          </div>
        </div>

        {/* Zurely 4-step workflow bar */}
        <div className="no-print px-4 sm:px-6 py-2.5 bg-white border-b border-[#e9eeeb] grid grid-cols-2 sm:flex sm:items-center sm:justify-between gap-2 text-xs">
          {['1. Prepare', '2. Identity Verification', '3. Sign', '4. Completed & Delivered'].map((step, index) => {
            const done = index + 1 <= activeStage;
            return (
              <div
                key={step}
                className={`font-semibold ${
                  done ? 'text-[#0b6b3a]' : 'text-[#6b7a87]'
                }`}
              >
                {step}
              </div>
            );
          })}
        </div>

        {exportNotice && (
          <div
            role="status"
            className="no-print px-6 py-2 bg-[#eaf4ee] border-b border-[#2dcc70]/40 text-xs font-semibold text-[#0b6b3a] flex items-center justify-between gap-2"
          >
            <span>{exportNotice}</span>
            <button
              type="button"
              onClick={() => setExportNotice(null)}
              className="text-[#0b6b3a] hover:text-[#10365c] text-xs font-bold"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Printable Document Body */}
        <div className="print-modal-body p-4 sm:p-8 overflow-y-auto space-y-6 text-sm text-[#33475b]">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-[#e9eeeb]">
            <div>
              <div className="font-display text-xl font-extrabold text-[#10365c]">
                Residential Tenancy Agreement
              </div>
              <p className="text-xs text-[#6b7a87] mt-1">
                Prepared via Zurely Workspace · Reference {draft.referenceCode}
              </p>
            </div>
            <div className="text-xs text-[#6b7a87] sm:text-right font-mono tabular-nums">
              <div>Created: {draft.createdAt.slice(0, 10)}</div>
              <div>
                Term: {draft.startDate} to {draft.endDate}
              </div>
            </div>
          </div>

          {/* Parties & Premises Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="space-y-1">
              <div className="text-xs font-medium text-[#6b7a87]">Landlord / Owner</div>
              <div className="font-display font-bold text-[#10365c]">{draft.ownerName}</div>
              {partiesVerified && (
                <div className="text-xs font-semibold text-[#0b6b3a]">
                  NRIC &amp; identity verified
                </div>
              )}
            </div>
            <div className="space-y-1">
              <div className="text-xs font-medium text-[#6b7a87]">Tenant / Lessee</div>
              <div className="font-display font-bold text-[#10365c]">{draft.leadName}</div>
              {partiesVerified && (
                <div className="text-xs font-semibold text-[#0b6b3a]">
                  NRIC &amp; selfie verified
                </div>
              )}
            </div>
            <div className="sm:col-span-2 space-y-1">
              <div className="text-xs font-medium text-[#6b7a87]">Demised Premises</div>
              <div className="font-semibold text-[#10365c]">{draft.propertyTitle}</div>
              <div className="text-xs text-[#55677a]">{draft.propertyAddress}</div>
            </div>
          </div>

          {/* Financial Schedule */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 px-4 bg-[#f2f5f3] border border-[#e9eeeb] rounded-2xl">
            <div>
              <div className="text-xs text-[#6b7a87]">Monthly Rent</div>
              <div className="font-mono text-base font-bold text-[#10365c] tabular-nums mt-0.5">
                RM {draft.monthlyRent.toLocaleString('en-US')}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#6b7a87]">Security Deposit</div>
              <div className="font-mono text-base font-bold text-[#10365c] tabular-nums mt-0.5">
                RM {draft.securityDeposit.toLocaleString('en-US')}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#6b7a87]">Total Contract</div>
              <div className="font-mono text-base font-bold text-[#10365c] tabular-nums mt-0.5">
                RM {draft.totalContractValue.toLocaleString('en-US')}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#6b7a87]">Est. LHDN Stamp Duty</div>
              <div className="font-mono text-base font-bold text-[#0b6b3a] tabular-nums mt-0.5">
                RM {draft.estimatedStampDuty.toLocaleString('en-US')}
              </div>
            </div>
          </div>

          {/* Clauses */}
          <div className="space-y-3">
            <h3 className="font-display text-sm font-bold text-[#10365c]">
              Terms, Covenants &amp; Special Clauses
            </h3>
            <ol className="space-y-2.5 text-xs sm:text-sm text-[#33475b] leading-relaxed">
              {draft.clauses.map((clause, index) => (
                <li key={index}>{clause}</li>
              ))}
            </ol>
          </div>

          {/* Signature Lines */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 pt-6 border-t border-[#e9eeeb] text-xs text-[#55677a]">
            <div>
              <div className="h-10 border-b border-[#d6deda] flex items-end pb-1 font-mono text-[#0b6b3a]">
                {partiesVerified ? `/s/ ${draft.ownerName}` : ''}
              </div>
              <div className="mt-2 font-semibold text-[#10365c]">
                Signed by Landlord: {draft.ownerName}
              </div>
            </div>
            <div>
              <div className="h-10 border-b border-[#d6deda] flex items-end pb-1 font-mono text-[#0b6b3a]">
                {partiesVerified ? `/s/ ${draft.leadName}` : ''}
              </div>
              <div className="mt-2 font-semibold text-[#10365c]">
                Signed by Tenant: {draft.leadName}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
