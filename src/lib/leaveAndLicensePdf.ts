import { jsPDF } from 'jspdf';
import {
  buildAgreementModel,
  getPronouns,
  sanitizeAgreementFilename,
  type LeaveAndLicenseDraft,
  type RichRun,
} from './leaveAndLicense';

const PAGE_W = 210; // A4 mm
const PAGE_H = 297; // A4 mm
const MARGIN_X = 20;
const MARGIN_TOP = 20;
const FOOTER_RESERVE = 24;
const CONTENT_W = PAGE_W - MARGIN_X * 2;
const LINE_H = 6.1;

interface PdfCursor {
  doc: jsPDF;
  y: number;
  agreementPages: Set<number>;
}

function setRunFont(doc: jsPDF, run: RichRun, fontSize = 10.5) {
  doc.setFont('times', run.bold ? 'bold' : 'normal');
  doc.setFontSize(fontSize);
}

/**
 * Splits RichRun[] into word tokens preserving inline bold styling so dynamic fields
 * render in crisp Times-Bold inside wrapped legal paragraphs.
 */
function tokenizeRuns(runs: RichRun[]): { text: string; bold: boolean }[] {
  const tokens: { text: string; bold: boolean }[] = [];
  for (const run of runs) {
    const parts = run.text.split(/(\s+)/);
    for (const part of parts) {
      if (!part) continue;
      tokens.push({ text: part, bold: Boolean(run.bold) });
    }
  }
  return tokens;
}

function ensureSpace(cursor: PdfCursor, neededHeight: number) {
  if (cursor.y + neededHeight > PAGE_H - FOOTER_RESERVE) {
    cursor.doc.addPage();
    cursor.y = MARGIN_TOP;
  }
}

function drawHeadingCentered(cursor: PdfCursor, text: string, fontSize = 13, underline = true) {
  const { doc } = cursor;
  doc.setFont('times', 'bold');
  doc.setFontSize(fontSize);
  doc.setTextColor(17, 17, 17);
  const x = PAGE_W / 2;
  doc.text(text, x, cursor.y, { align: 'center' });
  if (underline) {
    const w = doc.getTextWidth(text);
    doc.setDrawColor(17, 17, 17);
    doc.setLineWidth(0.35);
    doc.line(x - w / 2, cursor.y + 1.1, x + w / 2, cursor.y + 1.1);
  }
  cursor.y += fontSize * 0.5 + 3.5;
}

function drawHeadingLeft(cursor: PdfCursor, text: string, fontSize = 11, underline = true) {
  const { doc } = cursor;
  ensureSpace(cursor, 10);
  doc.setFont('times', 'bold');
  doc.setFontSize(fontSize);
  doc.setTextColor(17, 17, 17);
  doc.text(text, MARGIN_X, cursor.y);
  if (underline) {
    const w = doc.getTextWidth(text);
    doc.setDrawColor(17, 17, 17);
    doc.setLineWidth(0.3);
    doc.line(MARGIN_X, cursor.y + 0.9, MARGIN_X + w, cursor.y + 0.9);
  }
  cursor.y += 6.8;
}

function drawRichParagraph(
  cursor: PdfCursor,
  runs: RichRun[],
  options: { indent?: number; hangingLabel?: string; fontSize?: number; gapAfter?: number; align?: 'left' | 'center' } = {}
) {
  const { doc } = cursor;
  const fontSize = options.fontSize ?? 10.5;
  const indent = options.indent ?? 0;
  const gapAfter = options.gapAfter ?? 3.6;
  const startX = MARGIN_X + indent;
  const maxWidth = CONTENT_W - indent;
  const tokens = tokenizeRuns(runs);

  // Wrap tokens into lines
  const lines: { text: string; bold: boolean; width: number }[][] = [];
  let current: { text: string; bold: boolean; width: number }[] = [];
  let lineW = 0;

  for (const tok of tokens) {
    setRunFont(doc, tok, fontSize);
    const isSpace = /^\s+$/.test(tok.text);
    if (isSpace && current.length === 0) continue;
    const w = doc.getTextWidth(tok.text);
    if (!isSpace && lineW + w > maxWidth && current.length > 0) {
      // Trim trailing whitespace from completed line
      while (current.length > 0 && /^\s+$/.test(current[current.length - 1].text)) {
        current.pop();
      }
      lines.push(current);
      current = [];
      lineW = 0;
    }
    if (isSpace && lineW === 0) continue;
    current.push({ text: tok.text, bold: tok.bold, width: w });
    lineW += w;
  }
  if (current.length > 0) {
    while (current.length > 0 && /^\s+$/.test(current[current.length - 1].text)) {
      current.pop();
    }
    if (current.length > 0) lines.push(current);
  }

  ensureSpace(cursor, Math.max(LINE_H, Math.min(lines.length, 2) * LINE_H));

  lines.forEach((lineTokens, idx) => {
    ensureSpace(cursor, LINE_H);
    if (idx === 0 && options.hangingLabel) {
      doc.setFont('times', 'bold');
      doc.setFontSize(fontSize);
      doc.setTextColor(17, 17, 17);
      doc.text(options.hangingLabel, MARGIN_X, cursor.y);
    }
    const totalW = lineTokens.reduce((sum, t) => sum + t.width, 0);
    let x = options.align === 'center' ? startX + (maxWidth - totalW) / 2 : startX;
    for (const seg of lineTokens) {
      setRunFont(doc, seg, fontSize);
      doc.setTextColor(17, 17, 17);
      doc.text(seg.text, x, cursor.y);
      x += seg.width;
    }
    cursor.y += LINE_H;
  });

  cursor.y += gapAfter;
}

function drawFooterDecorations(doc: jsPDF, agreementPageNums: Set<number>, licensorShort: string, licenseeShort: string) {
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    // Initials strip on main agreement clause pages
    if (agreementPageNums.has(p)) {
      doc.setDrawColor(190, 184, 172);
      doc.setLineWidth(0.25);
      doc.line(MARGIN_X, PAGE_H - 17, MARGIN_X + 52, PAGE_H - 17);
      doc.line(PAGE_W - MARGIN_X - 52, PAGE_H - 17, PAGE_W - MARGIN_X, PAGE_H - 17);
      doc.setFont('times', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(95, 90, 82);
      doc.text(`Licensor (${licensorShort})`, MARGIN_X, PAGE_H - 13);
      doc.text(`Licensee (${licenseeShort})`, PAGE_W - MARGIN_X, PAGE_H - 13, { align: 'right' });
    }
    // Page number
    doc.setFont('times', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(120, 115, 108);
    doc.text(`Page ${p} of ${totalPages}`, PAGE_W / 2, PAGE_H - 8, { align: 'center' });
  }
}

export function buildLeaveAndLicensePdf(draft: LeaveAndLicenseDraft): jsPDF {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const m = buildAgreementModel(draft);
  const licensorPron = getPronouns(draft.licensorGender);
  const licenseePron = getPronouns(draft.licenseeGender);

  const cursor: PdfCursor = {
    doc,
    y: MARGIN_TOP,
    agreementPages: new Set<number>(),
  };

  // --- PAGE 1: STAMP HEADER + PARTIES + RECITALS + CLAUSES ---
  cursor.agreementPages.add(1);

  if (draft.includeStampHeader) {
    doc.setDrawColor(185, 154, 104);
    doc.setFillColor(250, 248, 244);
    doc.setLineWidth(0.4);
    doc.roundedRect(MARGIN_X, cursor.y - 5, CONTENT_W, 18, 1.5, 1.5, 'FD');

    doc.setFont('times', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(23, 23, 23);
    doc.text('INDIA NON-JUDICIAL STAMP PAPER REFERENCE', PAGE_W / 2, cursor.y + 1.5, {
      align: 'center',
    });
    doc.setFont('times', 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(87, 83, 78);
    doc.text(m.stampLine || 'MAHARASHTRA · Rs. 100 Non-Judicial', PAGE_W / 2, cursor.y + 7.5, {
      align: 'center',
    });
    cursor.y += 22;
  }

  drawHeadingCentered(cursor, m.title, 13.5, true);
  cursor.y += 1;

  drawRichParagraph(cursor, [
    { text: 'THIS AGREEMENT MADE AND entered into at ' },
    { text: draft.executionPlace.trim() || '____________________', bold: true },
    { text: ' on this ' },
    { text: m.executionDateLong, bold: true },
    { text: '.' },
  ]);

  cursor.y += 1;
  drawHeadingCentered(cursor, 'BETWEEN', 11, false);

  const licensorAgeText = draft.licensorAge.trim() || '____';
  drawRichParagraph(cursor, [
    { text: `${m.licensorFullName}, `, bold: true },
    { text: `AGE ${licensorAgeText} YEARS, ${draft.licensorNationality || 'an Indian Inhabitant'}, residing at ` },
    { text: draft.licensorAddress.trim() || '________________________________________', bold: true },
    { text: ' hereinafter called and referred to as ' },
    { text: '“THE LICENSOR- OWNER” ', bold: true },
    {
      text: `(which expression shall unless it be repugnant to the context or meaning thereof be deemed to mean and include ${licensorPron.heirs}) of the First Part.`,
    },
  ]);

  cursor.y += 1;
  drawHeadingCentered(cursor, 'AND', 11, false);

  const licenseeAgeText = draft.licenseeAge.trim() || '____';
  drawRichParagraph(cursor, [
    { text: `${m.licenseeFullName}, `, bold: true },
    { text: `AGE ${licenseeAgeText} YEARS, ${draft.licenseeNationality || 'an Indian Inhabitant'}, residing at ` },
    { text: draft.licenseeAddress.trim() || '________________________________________', bold: true },
    { text: ' hereinafter called and referred to as ' },
    { text: '“THE LICENSEE” ', bold: true },
    {
      text: `(which expression shall unless it be repugnant to the context or meaning thereof be deemed to mean and include ${licenseePron.heirs}) of the Other Part.`,
    },
  ]);

  cursor.y += 2;
  drawHeadingLeft(cursor, 'WHEREAS', 11, true);
  drawRichParagraph(cursor, [
    { text: 'The Licensor is the rightful owner of ' },
    { text: m.premisesFull, bold: true },
    { text: ' (hereinafter called and referred to as “THE SAID PREMISES”).' },
  ]);

  drawHeadingLeft(cursor, 'AND WHEREAS', 11, true);
  const purposeDesc =
    draft.premisesPurpose === 'COMMERCIAL'
      ? `a commercial purpose for ${licenseePron.possessive} lawful business`
      : `a residential purpose for ${licenseePron.reflexive} and ${licenseePron.possessive} family`;
  drawRichParagraph(cursor, [
    {
      text: `The Licensee, being temporarily in need of ${purposeDesc}, has requested the Licensor to allow the Licensee to use and occupy the said premises on the terms and conditions hereinafter contained.`,
    },
  ]);

  cursor.y += 2;
  drawRichParagraph(
    cursor,
    [{ text: 'NOW IT IS HEREBY AGREED BY AND BETWEEN THE PARTIES HERETO AS FOLLOWS :-', bold: true }],
    { gapAfter: 3 }
  );

  // Track agreement clause pages dynamically as they spill
  const markPage = () => cursor.agreementPages.add(doc.getNumberOfPages());

  // Numbered clauses 1..9
  const depositQual = draft.interestFreeDeposit ? ' (interest-free)' : '';
  const numberedClauses: { label: string; runs: RichRun[] }[] = [
    {
      label: '1.',
      runs: [
        { text: 'The Licensor does hereby grant to the LICENSEE the permission to enter into and occupy the said premises for a period of ' },
        { text: m.durationLabel, bold: true },
        { text: ' from ' },
        { text: m.dateRangeLabel, bold: true },
        {
          text: '. The Licensee covenants with the LICENSOR that the LICENSEE shall observe and perform the following terms and conditions:-',
        },
      ],
    },
    {
      label: '2.',
      runs: [
        {
          text: 'The LICENSEE agrees with the Licensor that the Licensee will observe and perform the following terms and conditions to pay a monthly License fee of ',
        },
        { text: `${m.feeDisplay} ${m.feeWords}`, bold: true },
        { text: ' to the Licensor.' },
      ],
    },
    {
      label: '3.',
      runs: [
        { text: 'The Licensee agrees to pay to the Licensor a sum of ' },
        { text: `${m.depositDisplay} ${m.depositWords}`, bold: true },
        { text: ` as a Security Deposit${depositQual} simultaneously with the execution of these presents.` },
      ],
    },
    {
      label: '4.',
      runs: [
        { text: 'The said Security Deposit, i.e., of ' },
        { text: `${m.depositDisplay} ${m.depositWords}`, bold: true },
        {
          text: ' shall be refunded by the Licensor to the Licensee, simultaneously with the handing over of the vacant possession of the said premises on the termination or earlier determination of this Licence.',
        },
      ],
    },
    {
      label: '5.',
      runs: [
        { text: 'The Licensor hereby confirms having granted to the Licensee a License to occupy and use the said premises for the ' },
        { text: m.purposeWord, bold: true },
        {
          text: ` purpose and the Licensee shall have no right to transfer or part with the benefit of this License to any other person, nor shall ${licenseePron.subject} use it for any other purpose. The Licensee will use the said premises for a `,
        },
        { text: m.purposeWord, bold: true },
        { text: ' purpose, and is not allowed to give any part of the premises on a rental basis to any other person.' },
      ],
    },
    {
      label: '6.',
      runs: [
        {
          text: 'The Licensee shall pay charges as per the Bill for Electricity, and the Licensor shall pay taxes and all other outgoing costs of society for the said premises.',
        },
      ],
    },
    {
      label: '7.',
      runs: [
        {
          text: 'The Licensee shall not carry out or cause to be carried out any structural additions or alterations in the said premises without prior permission in writing from the Licensor.',
        },
      ],
    },
    {
      label: '8.',
      runs: [
        {
          text: `The Licensor shall, at ${licensorPron.possessive} own cost, carry out all major repairs to the said premises, and the Licensee shall carry out all minor repairs as may be necessary to keep the said premises in good condition.`,
        },
      ],
    },
    {
      label: '9.',
      runs: [
        { text: 'In case the License fee is in arrears for more than ' },
        { text: draft.arrearsThreshold.trim() || 'one month', bold: true },
        {
          text: ', the Licensor would be entitled to revoke the License hereby granted. In that case, the Licensee shall vacate with all people using the said premises with their belongings and deliver the vacant and peaceful possession of the said premises to the Licensor.',
        },
      ],
    },
  ];

  for (const c of numberedClauses) {
    drawRichParagraph(cursor, c.runs, { indent: 9, hangingLabel: c.label, gapAfter: 3.4 });
    markPage();
  }

  cursor.y += 2;
  drawRichParagraph(
    cursor,
    [{ text: 'AND IT IS HEREBY AGREED BY AND BETWEEN THE PARTIES HERETO AS FOLLOWS :', bold: true }],
    { gapAfter: 3 }
  );
  markPage();

  const letterClauses: { label: string; runs: RichRun[] }[] = [
    {
      label: 'a.',
      runs: [
        { text: 'For vacation of the said premises, ' },
        { text: `${draft.noticePeriod.trim() || 'one month'}’s notice`, bold: true },
        {
          text: ' on either side is required to be given and at the time of vacating the said premises a joint inspection shall be carried out by the Licensor or their agent and the Licensee, to assess any damage if any caused to the said Premises. The Licensor shall deduct the proportionate amount from the security deposit, and the balance of the deposit will be returned only after repossession of the said premises.',
        },
      ],
    },
    {
      label: 'b.',
      runs: [
        {
          text: 'The Licensee shall be only a Licensee entitled to make use of the said premises, as herein provided, by virtue of these presents and shall not claim any right, title, or interest of whatsoever nature in the said premises. It is clearly understood that nothing herein contained shall be construed to create any interest in the Licensee’s favor, other than a right to use and occupy the said premises during the period of the Licence.',
        },
      ],
    },
    {
      label: 'c.',
      runs: [
        {
          text: 'The Licensor shall refund to the Licensee the security deposit, after deducting the cost of any damage and electricity bills in arrears at the time of receiving vacant and peaceful re-possession of the said premises from the Licensee.',
        },
      ],
    },
    {
      label: 'd.',
      runs: [
        { text: 'The Licensee shall use the said premises for ' },
        { text: m.purposeWord, bold: true },
        { text: ' purpose only.' },
      ],
    },
    {
      label: 'e.',
      runs: [
        {
          text:
            draft.originalRetainedBy === 'Both Parties (Duplicate Executed)'
              ? 'This agreement is executed in duplicate, and each party shall retain one signed original copy.'
              : 'The original copy of this agreement shall be retained by the Licensor.',
        },
      ],
    },
    {
      label: 'f.',
      runs: [
        {
          text: 'The Licensee shall keep the premises in good condition and shall not make any additions or alterations in the said premises.',
        },
      ],
    },
  ];

  if (draft.customClause.trim()) {
    letterClauses.push({
      label: 'g.',
      runs: [{ text: draft.customClause.trim() }],
    });
  }

  for (const c of letterClauses) {
    drawRichParagraph(cursor, c.runs, { indent: 9, hangingLabel: c.label, gapAfter: 3.4 });
    markPage();
  }

  // Amenities clause (g or h if custom clause exists)
  const amenitiesLabel = draft.customClause.trim() ? 'h.' : 'g.';
  drawRichParagraph(
    cursor,
    [{ text: 'The Licensor has provided the following Amenities in the said flat without any compensation:' }],
    { indent: 9, hangingLabel: amenitiesLabel, gapAfter: 2.5 }
  );
  markPage();

  const list = draft.amenities.length > 0 ? draft.amenities : [];
  list.forEach((item, idx) => {
    ensureSpace(cursor, 7.5);
    doc.setFont('times', 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(17, 17, 17);
    doc.text(`${idx + 1}.  ${item.label || 'Item'}`, MARGIN_X + 12, cursor.y);
    doc.text(':', MARGIN_X + 76, cursor.y);
    const qty = item.quantity.trim();
    if (qty) {
      doc.setFont('times', 'bold');
      doc.text(`${qty} nos`, MARGIN_X + 82, cursor.y);
    } else {
      doc.setDrawColor(110, 105, 98);
      doc.setLineWidth(0.25);
      doc.line(MARGIN_X + 82, cursor.y + 0.6, MARGIN_X + 122, cursor.y + 0.6);
      doc.text('nos', MARGIN_X + 125, cursor.y);
    }
    cursor.y += 7;
  });
  // Always keep a clean "Etc." row like the reference PDF
  ensureSpace(cursor, 7.5);
  doc.setFont('times', 'normal');
  doc.setFontSize(10.5);
  doc.text(`${list.length + 1}.  Etc.`, MARGIN_X + 12, cursor.y);
  doc.text(':', MARGIN_X + 76, cursor.y);
  doc.setDrawColor(110, 105, 98);
  doc.line(MARGIN_X + 82, cursor.y + 0.6, MARGIN_X + 132, cursor.y + 0.6);
  cursor.y += 8;

  // --- DEDICATED SCHEDULE OF PROPERTY & EXECUTION PAGE ---
  doc.addPage();
  cursor.y = MARGIN_TOP + 6;
  drawHeadingCentered(cursor, 'SCHEDULE OF PROPERTY', 13, true);
  cursor.y += 2;
  drawRichParagraph(cursor, [{ text: m.premisesFull, bold: true }], { gapAfter: 8 });

  drawRichParagraph(
    cursor,
    [
      {
        text: 'IN WITNESS WHEREOF, the parties hereto have set and subscribed their respective hands the day and year first hereinabove written.',
      },
    ],
    { gapAfter: 16 }
  );

  // Signature block 1: Licensor
  const drawSignatureBlock = (
    roleTitle: string,
    fullName: string,
    w1: string,
    w2: string
  ) => {
    ensureSpace(cursor, 62);
    doc.setFont('times', 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(17, 17, 17);
    doc.text('SIGNED AND DELIVERED by the', MARGIN_X, cursor.y);
    doc.text(roleTitle, MARGIN_X, cursor.y + 6);
    doc.setFont('times', 'bold');
    doc.text(fullName, MARGIN_X, cursor.y + 12.5);
    doc.setFont('times', 'normal');
    doc.text('In the presence of .....', MARGIN_X, cursor.y + 19);

    // Signature line on right
    doc.setDrawColor(40, 40, 40);
    doc.setLineWidth(0.3);
    doc.line(PAGE_W - MARGIN_X - 62, cursor.y + 13, PAGE_W - MARGIN_X, cursor.y + 13);
    doc.setFontSize(8.5);
    doc.setTextColor(95, 90, 82);
    doc.text('Signature / Thumb Impression', PAGE_W - MARGIN_X - 31, cursor.y + 17.5, {
      align: 'center',
    });

    // Witnesses
    doc.setFontSize(10.5);
    doc.setTextColor(17, 17, 17);
    doc.text(`1. MR./MS.  ${w1.trim() || '_______________________________'}`, MARGIN_X + 6, cursor.y + 32);
    doc.text(`2. MR./MS.  ${w2.trim() || '_______________________________'}`, MARGIN_X + 6, cursor.y + 44);
    cursor.y += 62;
  };

  drawSignatureBlock(
    'WITHIN NAMED “LICENSOR”',
    m.licensorFullName,
    draft.witness1Name,
    draft.witness2Name
  );

  drawSignatureBlock(
    'WITHIN NAMED “LICENSEE”',
    m.licenseeFullName,
    draft.licenseeWitness1Name,
    draft.licenseeWitness2Name
  );

  // --- DEDICATED RECEIPT PAGE ---
  doc.addPage();
  cursor.y = MARGIN_TOP + 10;
  drawHeadingCentered(cursor, 'RECEIPT', 14, true);
  cursor.y += 4;

  drawRichParagraph(cursor, [
    { text: 'RECEIVED from the within-named Licensee ' },
    { text: `${m.licenseeFullName}, `, bold: true },
    { text: 'a sum of ' },
    { text: `${m.depositDisplay} ${m.depositWords} `, bold: true },
    { text: 'by ' },
    { text: `${m.paymentModeLabel}, `, bold: true },
    { text: 'Date ' },
    { text: `${m.receiptDateSlash}, `, bold: true },
    { text: 'as a Security Deposit against the above said premises ' },
    { text: m.premisesFull, bold: true },
  ]);

  cursor.y += 2;
  drawRichParagraph(
    cursor,
    [{ text: `The Rent will be paid ${draft.rentPaymentTiming || 'after the completion of the month'}.`, bold: true }],
    { gapAfter: 16 }
  );

  // I SAY RECEIVED + Revenue Stamp Box
  const rightCenter = PAGE_W - MARGIN_X - 38;
  doc.setFont('times', 'normal');
  doc.setFontSize(10.5);
  doc.text('I SAY RECEIVED', rightCenter, cursor.y, { align: 'center' });
  doc.setFont('times', 'bold');
  doc.text(m.depositDisplay, rightCenter, cursor.y + 6, { align: 'center' });
  doc.text(m.depositWords, rightCenter, cursor.y + 12.5, { align: 'center' });

  // Dashed Revenue Stamp Box
  doc.setDrawColor(140, 134, 124);
  doc.setLineDashPattern([1.5, 1.5], 0);
  doc.rect(rightCenter - 15, cursor.y + 18, 30, 22);
  doc.setLineDashPattern([], 0);
  doc.setFont('times', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(120, 115, 108);
  doc.text('Affix Revenue', rightCenter, cursor.y + 27.5, { align: 'center' });
  doc.text('Stamp & Sign', rightCenter, cursor.y + 31.5, { align: 'center' });

  doc.setFont('times', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(17, 17, 17);
  doc.text(m.licensorFullName, rightCenter, cursor.y + 48, { align: 'center' });

  cursor.y += 66;
  doc.setFont('times', 'bold');
  doc.setFontSize(10.5);
  doc.text('Witness:-', MARGIN_X, cursor.y);
  cursor.y += 11;
  doc.setFont('times', 'normal');
  doc.text(
    `1) MR./MS.  ${draft.receiptWitness1Name.trim() || '_______________________________'}`,
    MARGIN_X + 6,
    cursor.y
  );
  cursor.y += 12;
  doc.text(
    `2) MR./MS.  ${draft.receiptWitness2Name.trim() || '_______________________________'}`,
    MARGIN_X + 6,
    cursor.y
  );

  // Add subtle initials & page numbering across all pages
  const licensorShort = draft.licensorName.trim().split(/\s+/)[0] || 'Licensor';
  const licenseeShort = draft.licenseeName.trim().split(/\s+/)[0] || 'Licensee';
  drawFooterDecorations(doc, cursor.agreementPages, licensorShort, licenseeShort);

  return doc;
}

export function downloadLeaveAndLicensePdf(draft: LeaveAndLicenseDraft): string {
  const doc = buildLeaveAndLicensePdf(draft);
  const filename = sanitizeAgreementFilename(draft);
  doc.save(filename);
  return filename;
}
