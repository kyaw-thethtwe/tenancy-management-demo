import type { TenancyAgreementDraft } from '../types/zurely';

function toPdfAscii(input: string): string {
  return input
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u00b7/g, '|')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[^\x20-\x7e]/g, ' ');
}

function escapePdfText(input: string): string {
  return toPdfAscii(input)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function wrapText(text: string, maxChars: number): string[] {
  const clean = toPdfAscii(text).trim();
  if (!clean) return [''];
  const words = clean.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current = `${current} ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) {
    lines.push(current);
  }
  return lines;
}

interface PdfLine {
  text: string;
  font: 'F1' | 'F2';
  size: number;
  spaceAfter: number;
  color?: string;
}

export function buildTenancyAgreementPdfBytes(
  draft: TenancyAgreementDraft,
  options?: { partiesVerified?: boolean; eStamped?: boolean }
): Uint8Array {
  const partiesVerified = options?.partiesVerified ?? false;
  const eStamped = options?.eStamped ?? false;

  const lines: PdfLine[] = [];

  const pushWrapped = (
    text: string,
    font: 'F1' | 'F2' = 'F1',
    size = 10,
    maxChars = 84,
    spaceAfter = 14,
    color = '0.2 0.28 0.36'
  ) => {
    const wrapped = wrapText(text, maxChars);
    wrapped.forEach((line, idx) => {
      lines.push({
        text: line,
        font,
        size,
        spaceAfter: idx === wrapped.length - 1 ? spaceAfter : size + 4,
        color,
      });
    });
  };

  pushWrapped('ZURELY DIGITAL TENANCY WORKSPACE', 'F2', 9, 80, 14, '0.04 0.42 0.23');
  pushWrapped('RESIDENTIAL TENANCY AGREEMENT', 'F2', 16, 60, 18, '0.06 0.21 0.36');
  pushWrapped(
    `Reference: ${draft.referenceCode}   |   Created: ${draft.createdAt.slice(0, 10)}   |   Term: ${draft.startDate} to ${draft.endDate}`,
    'F1',
    9.5,
    88,
    18,
    '0.33 0.40 0.48'
  );

  pushWrapped('PARTIES & DEMISED PREMISES', 'F2', 11, 80, 14, '0.06 0.21 0.36');
  pushWrapped(
    `Landlord / Owner: ${draft.ownerName}${partiesVerified ? ' (NRIC & Identity Verified)' : ''}`,
    'F1',
    10,
    84,
    14
  );
  pushWrapped(
    `Tenant / Lessee: ${draft.leadName}${partiesVerified ? ' (NRIC & Selfie Verified)' : ''}`,
    'F1',
    10,
    84,
    14
  );
  pushWrapped(`Property: ${draft.propertyTitle}`, 'F1', 10, 84, 14);
  pushWrapped(`Address: ${draft.propertyAddress}`, 'F1', 10, 84, 20);

  pushWrapped('FINANCIAL SCHEDULE & STAMPING', 'F2', 11, 80, 14, '0.06 0.21 0.36');
  pushWrapped(
    `Monthly Rent: RM ${draft.monthlyRent.toLocaleString('en-US')}   |   Security Deposit: RM ${draft.securityDeposit.toLocaleString('en-US')}`,
    'F1',
    10,
    84,
    14
  );
  pushWrapped(
    `Total Lease Value: RM ${draft.totalContractValue.toLocaleString('en-US')}   |   Est. LHDN Stamp Duty: RM ${draft.estimatedStampDuty.toLocaleString('en-US')}`,
    'F1',
    10,
    84,
    14
  );
  pushWrapped(
    `LHDN E-Stamp Status: ${eStamped ? 'E-Stamped & Issued' : 'Pending Execution'}`,
    'F2',
    10,
    84,
    20,
    eStamped ? '0.04 0.42 0.23' : '0.33 0.40 0.48'
  );

  pushWrapped('TERMS, COVENANTS & SPECIAL CLAUSES', 'F2', 11, 80, 14, '0.06 0.21 0.36');
  draft.clauses.forEach((clause) => {
    pushWrapped(clause, 'F1', 9.5, 86, 15, '0.2 0.28 0.36');
  });

  lines.push({ text: '', font: 'F1', size: 10, spaceAfter: 12 });
  pushWrapped('EXECUTION & SIGNATURES', 'F2', 11, 80, 16, '0.06 0.21 0.36');
  pushWrapped(
    `Landlord Signature: ${partiesVerified ? `/s/ ${draft.ownerName}` : '______________________________'}`,
    'F1',
    10,
    84,
    16
  );
  pushWrapped(
    `Tenant Signature:   ${partiesVerified ? `/s/ ${draft.leadName}` : '______________________________'}`,
    'F1',
    10,
    84,
    14
  );

  // Paginate lines across A4 pages (595 x 842 pt)
  const pageHeight = 842;
  const topY = 790;
  const bottomY = 58;
  const leftX = 52;

  const pages: string[][] = [[]];
  let currentY = topY;

  for (const line of lines) {
    if (currentY - line.spaceAfter < bottomY) {
      pages.push([]);
      currentY = topY;
    }
    if (line.text) {
      const color = line.color || '0.2 0.28 0.36';
      pages[pages.length - 1].push(
        `BT /${line.font} ${line.size} Tf ${color} rg 1 0 0 1 ${leftX} ${currentY} Tm (${escapePdfText(line.text)}) Tj ET`
      );
    }
    currentY -= line.spaceAfter;
  }

  // Assemble PDF objects:
  // 1: Catalog, 2: Pages, 3: Helvetica, 4: Helvetica-Bold,
  // 5..4+N*2: (Page object + Content stream) pairs
  const objects: string[] = [];
  const pageCount = pages.length;
  const pageObjIds: number[] = [];

  for (let i = 0; i < pageCount; i++) {
    pageObjIds.push(5 + i * 2);
  }

  objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  objects.push(
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageCount} >>\nendobj\n`
  );
  objects.push(
    '3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n'
  );
  objects.push(
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n'
  );

  pages.forEach((cmds, idx) => {
    const pageId = 5 + idx * 2;
    const contentId = pageId + 1;
    const footer = `BT /F1 8 Tf 0.45 0.50 0.56 rg 1 0 0 1 ${leftX} 34 Tm (Page ${idx + 1} of ${pageCount} - Zurely Workspace ${escapePdfText(draft.referenceCode)}) Tj ET`;
    const streamData = [...cmds, footer].join('\n');

    objects.push(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 ${pageHeight}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`
    );
    objects.push(
      `${contentId} 0 obj\n<< /Length ${streamData.length} >>\nstream\n${streamData}\nendstream\nendobj\n`
    );
  });

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];

  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  const encoder = new TextEncoder();
  return encoder.encode(pdf);
}

export function buildTenancyAgreementPdfBlob(
  draft: TenancyAgreementDraft,
  options?: { partiesVerified?: boolean; eStamped?: boolean }
): Blob {
  const bytes = buildTenancyAgreementPdfBytes(draft, options);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy.buffer], { type: 'application/pdf' });
}
