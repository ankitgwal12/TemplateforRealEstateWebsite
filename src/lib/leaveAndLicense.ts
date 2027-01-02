export type Salutation = 'MR.' | 'MRS.' | 'MS.' | 'SMT.' | 'SHRI' | 'M/S.' | 'DR.';
export type PartyGender = 'male' | 'female' | 'plural';
export type PremisesPurpose = 'RESIDENTIAL' | 'COMMERCIAL';
export type PaymentMode =
  | 'cheque/online'
  | 'UPI'
  | 'NEFT / RTGS'
  | 'Bank Transfer'
  | 'Cheque'
  | 'Cash';

export interface AmenityItem {
  id: string;
  label: string;
  quantity: string;
}

export interface LeaveAndLicenseDraft {
  id: string;
  label: string;
  // Stamp paper & execution header
  includeStampHeader: boolean;
  stampState: string;
  stampDenomination: string;
  stampYear: string;
  stampSerialNo: string;
  executionPlace: string;
  executionDate: string; // YYYY-MM-DD

  // Party 1: Licensor (Owner)
  licensorSalutation: Salutation;
  licensorName: string;
  licensorAge: string;
  licensorGender: PartyGender;
  licensorNationality: string;
  licensorAddress: string;

  // Party 2: Licensee (Tenant)
  licenseeSalutation: Salutation;
  licenseeName: string;
  licenseeAge: string;
  licenseeGender: PartyGender;
  licenseeNationality: string;
  licenseeAddress: string;

  // Premises (Single source of truth for Page 2, Schedule, and Receipt)
  premisesDescription: string;
  premisesAreaSqFt: string;
  premisesPurpose: PremisesPurpose;

  // Term & Financial Terms
  durationMonths: number;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  monthlyLicenseFee: number;
  securityDeposit: number;
  interestFreeDeposit: boolean;
  arrearsThreshold: string;
  noticePeriod: string;
  rentPaymentTiming: string;
  originalRetainedBy: 'Licensor' | 'Both Parties (Duplicate Executed)';
  customClause: string;

  // Amenities provided without compensation (Clause g)
  amenities: AmenityItem[];

  // Execution & Witnesses
  witness1Name: string;
  witness2Name: string;
  licenseeWitness1Name: string;
  licenseeWitness2Name: string;

  // Deposit Receipt (Page 6)
  receiptPaymentMode: PaymentMode;
  receiptReferenceNo: string;
  receiptDate: string; // YYYY-MM-DD
  receiptWitness1Name: string;
  receiptWitness2Name: string;

  // CRM links & bookkeeping
  linkedPropertyId?: string;
  linkedLeadId?: string;
  updatedAt: string;
}

export const SAVED_AGREEMENTS_STORAGE_KEY = 'aurelia_leave_and_license_drafts_v1';

export const DEFAULT_AMENITIES: AmenityItem[] = [
  { id: 'am-fans', label: 'Ceiling fans', quantity: '' },
  { id: 'am-geyser', label: 'Geyser in bathroom', quantity: '' },
  { id: 'am-tubes', label: 'Tube light', quantity: '' },
  { id: 'am-keys', label: 'Keys', quantity: '' },
  { id: 'am-curtains', label: 'Curtain rods', quantity: '' },
];

/**
 * Sample template pre-populated from the uploaded Maharashtra Leave & License copy
 * (with original typos fixed and Room No. unified across Schedule and Receipt).
 */
export const SAMPLE_LEAVE_AND_LICENSE: LeaveAndLicenseDraft = {
  id: 'll-sample-patil-gwal',
  label: 'Room 102, Arunchaya Niwas — Ankit Gwal',
  includeStampHeader: true,
  stampState: 'MAHARASHTRA',
  stampDenomination: '100',
  stampYear: '2025',
  stampSerialNo: '66AB 907067',
  executionPlace: 'Kharghar, Navi Mumbai, Tal. Panvel',
  executionDate: '2025-12-01',

  licensorSalutation: 'SMT.',
  licensorName: 'CHHAYA ARVIND PATIL',
  licensorAge: '',
  licensorGender: 'female',
  licensorNationality: 'an Indian Inhabitant',
  licensorAddress:
    'Flat No: B-601, Building 04, Floor 6th, Atharva Society, New MHADA Colony, Film City Road, Opp N N P No 01, Goregaon East, MUMBAI, MAHARASHTRA, 400065',

  licenseeSalutation: 'MR.',
  licenseeName: 'ANKIT GWAL',
  licenseeAge: '',
  licenseeGender: 'male',
  licenseeNationality: 'an Indian Inhabitant',
  licenseeAddress:
    'A-1305, MOUNT EVEREST, BHAKTI PARK, NEAR IMAX BIG CINEMAS, WADALA EAST, BPT COLONY, MUMBAI 400037',

  premisesDescription:
    'Room No. 102, 1st Floor, Arunchaya Niwas, Plot No E/140, Sector-12, Kharghar, Navi Mumbai 410 210',
  premisesAreaSqFt: '200',
  premisesPurpose: 'RESIDENTIAL',

  durationMonths: 11,
  startDate: '2026-02-01',
  endDate: '2026-12-31',
  monthlyLicenseFee: 12500,
  securityDeposit: 30000,
  interestFreeDeposit: true,
  arrearsThreshold: 'one month',
  noticePeriod: 'one month',
  rentPaymentTiming: 'after the completion of the month',
  originalRetainedBy: 'Licensor',
  customClause: '',

  amenities: DEFAULT_AMENITIES.map((a) => ({ ...a })),

  witness1Name: '',
  witness2Name: '',
  licenseeWitness1Name: '',
  licenseeWitness2Name: '',

  receiptPaymentMode: 'cheque/online',
  receiptReferenceNo: '',
  receiptDate: '2025-02-28',
  receiptWitness1Name: '',
  receiptWitness2Name: '',

  updatedAt: new Date().toISOString(),
};

export function createBlankAgreementDraft(id = `ll-${Date.now().toString(36)}`): LeaveAndLicenseDraft {
  const today = new Date();
  const isoToday = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(
    today.getDate()
  ).padStart(2, '0')}`;
  return {
    id,
    label: 'New Leave & License Draft',
    includeStampHeader: true,
    stampState: 'MAHARASHTRA',
    stampDenomination: '100',
    stampYear: String(today.getFullYear()),
    stampSerialNo: '',
    executionPlace: 'Navi Mumbai',
    executionDate: isoToday,

    licensorSalutation: 'MR.',
    licensorName: '',
    licensorAge: '',
    licensorGender: 'male',
    licensorNationality: 'an Indian Inhabitant',
    licensorAddress: '',

    licenseeSalutation: 'MR.',
    licenseeName: '',
    licenseeAge: '',
    licenseeGender: 'male',
    licenseeNationality: 'an Indian Inhabitant',
    licenseeAddress: '',

    premisesDescription: '',
    premisesAreaSqFt: '',
    premisesPurpose: 'RESIDENTIAL',

    durationMonths: 11,
    startDate: isoToday,
    endDate: computeEndDate(isoToday, 11),
    monthlyLicenseFee: 0,
    securityDeposit: 0,
    interestFreeDeposit: true,
    arrearsThreshold: 'one month',
    noticePeriod: 'one month',
    rentPaymentTiming: 'after the completion of the month',
    originalRetainedBy: 'Licensor',
    customClause: '',

    amenities: DEFAULT_AMENITIES.map((a) => ({ ...a })),

    witness1Name: '',
    witness2Name: '',
    licenseeWitness1Name: '',
    licenseeWitness2Name: '',

    receiptPaymentMode: 'cheque/online',
    receiptReferenceNo: '',
    receiptDate: isoToday,
    receiptWitness1Name: '',
    receiptWitness2Name: '',

    updatedAt: new Date().toISOString(),
  };
}

const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];

const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function twoDigitsToWords(n: number): string {
  if (n < 20) return ONES[n];
  const t = Math.floor(n / 10);
  const o = n % 10;
  return o ? `${TENS[t]} ${ONES[o]}` : TENS[t];
}

function threeDigitsToWords(n: number): string {
  const h = Math.floor(n / 100);
  const rem = n % 100;
  const parts: string[] = [];
  if (h > 0) parts.push(`${ONES[h]} Hundred`);
  if (rem > 0) parts.push(twoDigitsToWords(rem));
  return parts.join(' ');
}

/**
 * Converts a non-negative rupee amount into Indian numbering words (Crore, Lakh, Thousand).
 * Example: 12500 -> "Twelve Thousand Five Hundred"
 *          150000 -> "One Lakh Fifty Thousand"
 */
export function numberToIndianWords(amount: number): string {
  const n = Math.floor(Math.abs(Number.isFinite(amount) ? amount : 0));
  if (n === 0) return 'Zero';

  const crore = Math.floor(n / 10000000);
  const lakh = Math.floor((n % 10000000) / 100000);
  const thousand = Math.floor((n % 100000) / 1000);
  const rest = n % 1000;

  const parts: string[] = [];
  if (crore > 0) parts.push(`${numberToIndianWords(crore)} Crore`);
  if (lakh > 0) parts.push(`${twoDigitsToWords(lakh)} Lakh`);
  if (thousand > 0) parts.push(`${twoDigitsToWords(thousand)} Thousand`);
  if (rest > 0) parts.push(threeDigitsToWords(rest));
  return parts.join(' ');
}

/** Formats INR in the exact legal document notation: `Rs.12,500/-` */
export function formatLegalRupees(amount: number): string {
  const n = Math.max(0, Math.round(Number.isFinite(amount) ? amount : 0));
  return `Rs.${n.toLocaleString('en-IN')}/-`;
}

/** Formats INR with parenthesized Indian words: `Rs.12,500/- (Rupees Twelve Thousand Five Hundred Only)` */
export function formatRupeesWithWords(amount: number): string {
  const n = Math.max(0, Math.round(Number.isFinite(amount) ? amount : 0));
  if (n === 0) return 'Rs. ________/- (Rupees ________________ Only)';
  return `${formatLegalRupees(n)} (Rupees ${numberToIndianWords(n)} Only)`;
}

/** Converts `YYYY-MM-DD` to `DD/MM/YYYY`. */
export function formatIsoToSlashDate(iso?: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '___/___/______';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/** Converts `YYYY-MM-DD` to `01 December 2025`. */
export function formatIsoToLongDate(iso?: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '______________';
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d || m < 1 || m > 12) return '______________';
  return `${String(d).padStart(2, '0')} ${MONTH_NAMES[m - 1]} ${y}`;
}

/**
 * Computes inclusive agreement end date for a start date + duration in months.
 * Example: `2026-02-01` + `11` months -> `2026-12-31`.
 */
export function computeEndDate(startIso: string, durationMonths: number): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startIso) || !Number.isFinite(durationMonths) || durationMonths < 1) {
    return '';
  }
  const [y, m, d] = startIso.split('-').map(Number);
  const end = new Date(Date.UTC(y, m - 1 + Math.round(durationMonths), d));
  // Subtract 1 day for inclusive lease term (e.g., 1 Feb -> 31 Dec for 11 months)
  end.setUTCDate(end.getUTCDate() - 1);
  const yy = end.getUTCFullYear();
  const mm = String(end.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(end.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function formatPartyFullName(salutation: Salutation, name: string): string {
  const clean = name.trim().toUpperCase();
  if (!clean) return `${salutation} ________________________`;
  if (clean.startsWith(salutation)) return clean;
  return `${salutation} ${clean}`;
}

export function getPronouns(gender: PartyGender) {
  if (gender === 'female') {
    return {
      subject: 'she',
      possessive: 'her',
      reflexive: 'herself',
      heirs: 'her heirs, executors, administrators and assigns',
    };
  }
  if (gender === 'plural') {
    return {
      subject: 'they',
      possessive: 'their',
      reflexive: 'themselves',
      heirs: 'their heirs, executors, administrators and assigns',
    };
  }
  return {
    subject: 'he',
    possessive: 'his',
    reflexive: 'himself',
    heirs: 'his heirs, executors, administrators and assigns',
  };
}

export function formatFullPremisesText(draft: Pick<LeaveAndLicenseDraft, 'premisesDescription' | 'premisesAreaSqFt'>): string {
  const desc = draft.premisesDescription.trim() || '________________________________________________';
  const area = draft.premisesAreaSqFt.trim();
  return area ? `${desc}, having an area of ${area} Sq. Ft.` : desc;
}

export interface AgreementReadiness {
  filled: number;
  total: number;
  pct: number;
  missing: string[];
}

/**
 * Evaluates readiness across every mandatory bold-styled field in the Leave & License deed.
 */
export function computeAgreementReadiness(draft: LeaveAndLicenseDraft): AgreementReadiness {
  const checks: Array<[boolean, string]> = [
    [Boolean(draft.executionPlace.trim()), 'Execution Place'],
    [Boolean(draft.executionDate.trim()), 'Execution Date'],
    [Boolean(draft.licensorName.trim()), 'Licensor Name'],
    [Boolean(draft.licensorAddress.trim()), 'Licensor Address'],
    [Boolean(draft.licenseeName.trim()), 'Licensee Name'],
    [Boolean(draft.licenseeAddress.trim()), 'Licensee Address'],
    [Boolean(draft.premisesDescription.trim()), 'Premises Address'],
    [Boolean(draft.premisesAreaSqFt.trim()), 'Premises Area (Sq. Ft.)'],
    [draft.durationMonths > 0, 'License Duration'],
    [Boolean(draft.startDate.trim()), 'Start Date'],
    [Boolean(draft.endDate.trim()), 'End Date'],
    [draft.monthlyLicenseFee > 0, 'Monthly License Fee'],
    [draft.securityDeposit > 0, 'Security Deposit'],
    [Boolean(draft.receiptDate.trim()), 'Receipt Payment Date'],
  ];

  const missing = checks.filter(([ok]) => !ok).map(([, label]) => label);
  const total = checks.length;
  const filled = total - missing.length;
  return {
    filled,
    total,
    pct: Math.round((filled / total) * 100),
    missing,
  };
}

export function sanitizeAgreementFilename(draft: LeaveAndLicenseDraft): string {
  const licensee = (draft.licenseeName || 'Draft')
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const datePart = formatIsoToSlashDate(draft.startDate).replace(/[^\d-]/g, '-').replace(/-+/g, '-');
  return `Leave-and-License_${licensee || 'Draft'}_${datePart}.pdf`;
}

export interface RichRun {
  text: string;
  bold?: boolean;
  underline?: boolean;
  highlight?: boolean;
}

export interface AgreementDocumentModel {
  stampLine: string;
  title: string;
  licensorFullName: string;
  licenseeFullName: string;
  premisesFull: string;
  feeDisplay: string;
  feeWords: string;
  depositDisplay: string;
  depositWords: string;
  durationLabel: string;
  dateRangeLabel: string;
  purposeWord: string;
  executionDateLong: string;
  receiptDateSlash: string;
  paymentModeLabel: string;
}

export function buildAgreementModel(draft: LeaveAndLicenseDraft): AgreementDocumentModel {
  const months = Math.max(1, Math.round(draft.durationMonths || 1));
  const durationLabel = `${months} ${months === 1 ? 'Month' : 'Months'}`;
  const feeDisplay = draft.monthlyLicenseFee > 0 ? formatLegalRupees(draft.monthlyLicenseFee) : 'Rs. ________/-';
  const feeWords =
    draft.monthlyLicenseFee > 0
      ? `(Rupees ${numberToIndianWords(draft.monthlyLicenseFee)} Only)`
      : '(Rupees ________________ Only)';
  const depositDisplay = draft.securityDeposit > 0 ? formatLegalRupees(draft.securityDeposit) : 'Rs. ________/-';
  const depositWords =
    draft.securityDeposit > 0
      ? `(Rupees ${numberToIndianWords(draft.securityDeposit)} Only)`
      : '(Rupees ________________ Only)';
  const stampParts = [
    draft.stampState || 'MAHARASHTRA',
    draft.stampDenomination ? `Rs. ${draft.stampDenomination} Non-Judicial` : '',
    draft.stampYear ? `Year ${draft.stampYear}` : '',
    draft.stampSerialNo ? `Serial: ${draft.stampSerialNo}` : '',
  ].filter(Boolean);

  const ref = draft.receiptReferenceNo.trim();
  const paymentModeLabel = ref ? `${draft.receiptPaymentMode} (Ref: ${ref})` : draft.receiptPaymentMode;

  return {
    stampLine: stampParts.join('  ·  '),
    title: 'AGREEMENT OF LEAVE AND LICENSE',
    licensorFullName: formatPartyFullName(draft.licensorSalutation, draft.licensorName),
    licenseeFullName: formatPartyFullName(draft.licenseeSalutation, draft.licenseeName),
    premisesFull: formatFullPremisesText(draft),
    feeDisplay,
    feeWords,
    depositDisplay,
    depositWords,
    durationLabel,
    dateRangeLabel: `${formatIsoToSlashDate(draft.startDate)} to ${formatIsoToSlashDate(draft.endDate)}`,
    purposeWord: draft.premisesPurpose,
    executionDateLong: formatIsoToLongDate(draft.executionDate),
    receiptDateSlash: formatIsoToSlashDate(draft.receiptDate),
    paymentModeLabel,
  };
}

/** Safe localStorage persistence for saved drafts */
export function loadSavedAgreements(): LeaveAndLicenseDraft[] {
  try {
    const raw = localStorage.getItem(SAVED_AGREEMENTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function persistSavedAgreements(list: LeaveAndLicenseDraft[]): void {
  try {
    localStorage.setItem(SAVED_AGREEMENTS_STORAGE_KEY, JSON.stringify(list.slice(0, 30)));
  } catch {
    // ignore storage quota errors
  }
}
