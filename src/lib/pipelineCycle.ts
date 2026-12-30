import type {
  EnquiryRecord,
  EnquiryStatus,
  LeadRecord,
  LeadStage,
  ListingStatus,
  PropertyRecord,
  SiteVisitRecord,
  VisitStatus,
} from '../types';

/** Ordered active + closed-won pipeline stages */
export const ACTIVE_PIPELINE_STAGES: LeadStage[] = [
  'New',
  'Contacted',
  'Qualified',
  'Site Visit',
  'Negotiation',
  'Converted',
];

/** Complete stage list including Closed Lost branch */
export const ALL_PIPELINE_STAGES: LeadStage[] = [...ACTIVE_PIPELINE_STAGES, 'Lost'];

export interface PipelineStageMeta {
  stage: LeadStage;
  order: number;
  label: string;
  shortLabel: string;
  description: string;
  slaLabel: string;
  exitCriteria: string;
  nextActionLabel: string;
  accentHex: string;
  isTerminal: boolean;
}

export const PIPELINE_STAGE_META: Record<LeadStage, PipelineStageMeta> = {
  New: {
    stage: 'New',
    order: 1,
    label: 'New',
    shortLabel: 'New',
    description: 'Fresh lead awaiting first outreach and advisor acknowledgement.',
    slaLabel: '15 min SLA',
    exitCriteria: 'Confirm first call or WhatsApp message sent.',
    nextActionLabel: 'Mark Contacted',
    accentHex: '#6F6A62',
    isTerminal: false,
  },
  Contacted: {
    stage: 'Contacted',
    order: 2,
    label: 'Contacted',
    shortLabel: 'Contacted',
    description: 'Initial outreach completed; gathering budget, timeline, and locality fit.',
    slaLabel: '24 hr follow-up',
    exitCriteria: 'Verify purpose, budget band, and preferred localities.',
    nextActionLabel: 'Qualify Lead',
    accentHex: '#2B6E9B',
    isTerminal: false,
  },
  Qualified: {
    stage: 'Qualified',
    order: 3,
    label: 'Qualified',
    shortLabel: 'Qualified',
    description: 'Verified requirement and budget; ready to shortlist and tour properties.',
    slaLabel: '48 hr tour booking',
    exitCriteria: 'Book an in-person tour or video walkthrough.',
    nextActionLabel: 'Schedule Site Visit',
    accentHex: '#5C549F',
    isTerminal: false,
  },
  'Site Visit': {
    stage: 'Site Visit',
    order: 4,
    label: 'Site Visit',
    shortLabel: 'Visit',
    description: 'Property viewing scheduled or completed; awaiting buyer feedback.',
    slaLabel: 'Same-day debrief',
    exitCriteria: 'Complete walkthrough and capture offer interest.',
    nextActionLabel: 'Move to Negotiation',
    accentHex: '#B06E08',
    isTerminal: false,
  },
  Negotiation: {
    stage: 'Negotiation',
    order: 5,
    label: 'Negotiation',
    shortLabel: 'Negotiation',
    description: 'Offer submitted, pricing terms under review, and token paperwork active.',
    slaLabel: 'Daily check-in',
    exitCriteria: 'Token/agreement signed and property marked Sold or Rented.',
    nextActionLabel: 'Close Deal (Convert)',
    accentHex: '#B99A68',
    isTerminal: false,
  },
  Converted: {
    stage: 'Converted',
    order: 6,
    label: 'Converted',
    shortLabel: 'Won',
    description: 'Deal closed successfully. Enquiry marked Converted and listing updated.',
    slaLabel: 'Closed Won',
    exitCriteria: 'Complete handover & request client testimonial.',
    nextActionLabel: 'Reopen to Negotiation',
    accentHex: '#216E4E',
    isTerminal: true,
  },
  Lost: {
    stage: 'Lost',
    order: 7,
    label: 'Lost',
    shortLabel: 'Lost',
    description: 'Deal paused or lost. Can be reopened anytime to re-enter the pipeline cycle.',
    slaLabel: 'Re-engage later',
    exitCriteria: 'Log reason for closure; re-open if requirement resumes.',
    nextActionLabel: 'Reopen Lead',
    accentHex: '#A62626',
    isTerminal: true,
  },
};

/**
 * Valid directed transitions inside the pipeline cycle.
 * Allows logical progression, one-step rollback when needed, marking Lost from any active
 * stage, and reopening Converted (fall-through) or Lost (nurture revival) back into the cycle.
 */
export const ALLOWED_LEAD_TRANSITIONS: Record<LeadStage, LeadStage[]> = {
  New: ['Contacted', 'Qualified', 'Lost'],
  Contacted: ['Qualified', 'Site Visit', 'New', 'Lost'],
  Qualified: ['Site Visit', 'Negotiation', 'Contacted', 'Lost'],
  'Site Visit': ['Negotiation', 'Qualified', 'Lost'],
  Negotiation: ['Converted', 'Site Visit', 'Lost'],
  Converted: ['Negotiation'],
  Lost: ['Contacted', 'New'],
};

export const ALLOWED_ENQUIRY_TRANSITIONS: Record<EnquiryStatus, EnquiryStatus[]> = {
  New: ['Contacted', 'Visit Scheduled', 'Closed'],
  Contacted: ['Visit Scheduled', 'Converted', 'Closed', 'New'],
  'Visit Scheduled': ['Converted', 'Closed', 'Contacted'],
  Converted: ['Closed'],
  Closed: ['Contacted', 'New'],
};

export const ALLOWED_VISIT_TRANSITIONS: Record<VisitStatus, VisitStatus[]> = {
  Pending: ['Confirmed', 'Cancelled'],
  Confirmed: ['Completed', 'Cancelled', 'Pending'],
  Completed: [],
  Cancelled: ['Confirmed', 'Pending'],
};

export const MAX_NOTES_LENGTH = 1500;
export const MAX_NEXT_FOLLOWUP_LENGTH = 80;

export function canTransitionLeadStage(from: LeadStage, to: LeadStage): boolean {
  if (from === to) return false;
  return ALLOWED_LEAD_TRANSITIONS[from]?.includes(to) ?? false;
}

export function getAllowedLeadTransitions(from: LeadStage): LeadStage[] {
  return ALLOWED_LEAD_TRANSITIONS[from] ?? [];
}

export function getNextLeadStage(stage: LeadStage): LeadStage | null {
  switch (stage) {
    case 'New':
      return 'Contacted';
    case 'Contacted':
      return 'Qualified';
    case 'Qualified':
      return 'Site Visit';
    case 'Site Visit':
      return 'Negotiation';
    case 'Negotiation':
      return 'Converted';
    case 'Converted':
    case 'Lost':
      return null;
  }
}

export function getPrevLeadStage(stage: LeadStage): LeadStage | null {
  switch (stage) {
    case 'Contacted':
      return 'New';
    case 'Qualified':
      return 'Contacted';
    case 'Site Visit':
      return 'Qualified';
    case 'Negotiation':
      return 'Site Visit';
    case 'Converted':
      return 'Negotiation';
    case 'New':
    case 'Lost':
      return null;
  }
}

export function canTransitionEnquiryStatus(from: EnquiryStatus, to: EnquiryStatus): boolean {
  if (from === to) return false;
  return ALLOWED_ENQUIRY_TRANSITIONS[from]?.includes(to) ?? false;
}

export function canTransitionVisitStatus(from: VisitStatus, to: VisitStatus): boolean {
  if (from === to) return false;
  return ALLOWED_VISIT_TRANSITIONS[from]?.includes(to) ?? false;
}

/** Map a lead's purpose to the matching property status when a deal is Converted */
export function getPropertyStatusForConvertedLead(
  purpose: LeadRecord['purpose']
): Extract<ListingStatus, 'Sold' | 'Rented'> {
  return purpose === 'Rent' || purpose === 'PG' ? 'Rented' : 'Sold';
}

/** Map enquiry purpose strings onto the Lead purpose enum allowed by Firestore rules */
export function normalizeLeadPurpose(rawPurpose?: string): LeadRecord['purpose'] {
  const value = (rawPurpose || '').trim().toLowerCase();
  if (value.includes('rent') || value.includes('lease')) return 'Rent';
  if (value.includes('pg') || value.includes('co-living') || value.includes('coliving')) return 'PG';
  if (value.includes('commercial') || value.includes('office')) return 'Commercial';
  return 'Buy';
}

/** Check whether an enquiry is a brokerage onboarding request from /admin/login */
export function isBrokerageRegistrationEnquiry(
  enquiry: Pick<EnquiryRecord, 'purpose' | 'propertyTitle'>
): boolean {
  return (
    enquiry.purpose.toLowerCase().includes('brokerage registration') ||
    enquiry.propertyTitle.toLowerCase().includes('brokerage console request')
  );
}

/** Check whether an enquiry is a footer journal/newsletter subscription */
export function isNewsletterEnquiry(
  enquiry: Pick<EnquiryRecord, 'purpose' | 'propertyCode'>
): boolean {
  return (
    enquiry.purpose.trim().toLowerCase() === 'newsletter' ||
    (enquiry.propertyCode || '').trim().toUpperCase() === 'JOURNAL'
  );
}

/** Normalize phone numbers to last 10 digits for reliable cross-entity matching */
export function normalizePhoneKey(phone?: string): string {
  const digits = (phone || '').replace(/\D/g, '');
  if (digits.length >= 10) return digits.slice(-10);
  return digits;
}

export function normalizeEmailKey(email?: string): string {
  return (email || '').trim().toLowerCase();
}

export function normalizeNameKey(name?: string): string {
  return (name || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

export function findMatchingLead(
  leads: LeadRecord[],
  target: { phone?: string; email?: string; name?: string }
): LeadRecord | undefined {
  const phoneKey = normalizePhoneKey(target.phone);
  const emailKey = normalizeEmailKey(target.email);
  const nameKey = normalizeNameKey(target.name);

  if (phoneKey.length >= 7) {
    const byPhone = leads.find((l) => normalizePhoneKey(l.phone) === phoneKey);
    if (byPhone) return byPhone;
  }
  if (emailKey) {
    const byEmail = leads.find((l) => normalizeEmailKey(l.email) === emailKey);
    if (byEmail) return byEmail;
  }
  if (nameKey.length >= 3) {
    return leads.find((l) => normalizeNameKey(l.name) === nameKey);
  }
  return undefined;
}

export function findMatchingEnquiry(
  enquiries: EnquiryRecord[],
  target: { phone?: string; email?: string; name?: string }
): EnquiryRecord | undefined {
  const phoneKey = normalizePhoneKey(target.phone);
  const emailKey = normalizeEmailKey(target.email);
  const nameKey = normalizeNameKey(target.name);

  if (phoneKey.length >= 7) {
    const byPhone = enquiries.find((e) => normalizePhoneKey(e.phone) === phoneKey);
    if (byPhone) return byPhone;
  }
  if (emailKey) {
    const byEmail = enquiries.find((e) => normalizeEmailKey(e.email) === emailKey);
    if (byEmail) return byEmail;
  }
  if (nameKey.length >= 3) {
    return enquiries.find((e) => normalizeNameKey(e.name) === nameKey);
  }
  return undefined;
}

export function findMatchingProperty(
  properties: PropertyRecord[],
  hint?: { propertyId?: string; propertyCode?: string; propertyTitle?: string; notes?: string }
): PropertyRecord | undefined {
  if (!hint) return undefined;
  if (hint.propertyId) {
    const byId = properties.find((p) => p.id === hint.propertyId);
    if (byId) return byId;
  }
  if (hint.propertyCode) {
    const code = hint.propertyCode.trim().toUpperCase();
    const byCode = properties.find((p) => p.code.toUpperCase() === code);
    if (byCode) return byCode;
  }
  if (hint.propertyTitle) {
    const title = hint.propertyTitle.trim().toLowerCase();
    const byTitle = properties.find((p) => p.title.toLowerCase() === title);
    if (byTitle) return byTitle;
  }
  if (hint.notes) {
    const match = hint.notes.match(/AE-[A-Z0-9-]+/i);
    if (match) {
      const code = match[0].toUpperCase();
      return properties.find((p) => p.code.toUpperCase() === code);
    }
  }
  return undefined;
}

const LOG_LINE_REGEX = /^\[([^\]]+)\]\s*(.+)$/;

export interface StageLogEntry {
  timestamp: string;
  summary: string;
}

/**
 * Append a compact timestamped audit line inside `notes` while guaranteeing the result
 * never exceeds Firestore's 1500-character limit.
 */
export function appendStageLogNote(
  existingNotes: string | undefined,
  from: string,
  to: string,
  actorLabel: string,
  reason?: string,
  dateLabel?: string
): string {
  const stamp =
    dateLabel ||
    new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
    });
  const actor = actorLabel.trim().slice(0, 32) || 'Admin';
  const suffix = reason?.trim() ? ` — ${reason.trim().slice(0, 120)}` : '';
  const entry = `[${stamp}] ${from} → ${to} (${actor})${suffix}`;
  const base = (existingNotes || '').trim();
  const combined = base ? `${base}\n${entry}` : entry;
  if (combined.length <= MAX_NOTES_LENGTH) return combined;
  // Preserve the newest audit entries at the tail while clamping strictly <= MAX_NOTES_LENGTH
  const tail = combined.slice(combined.length - (MAX_NOTES_LENGTH - 3));
  const nextNewline = tail.indexOf('\n');
  return nextNewline !== -1 ? `...\n${tail.slice(nextNewline + 1)}` : `...${tail}`;
}

export function parseStageHistory(notes?: string): StageLogEntry[] {
  if (!notes) return [];
  return notes
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => LOG_LINE_REGEX.test(line))
    .map((line) => {
      const m = line.match(LOG_LINE_REGEX)!;
      return { timestamp: m[1], summary: m[2] };
    })
    .reverse();
}

export interface PipelineMetrics {
  countsByStage: Record<LeadStage, number>;
  totalLeads: number;
  activeLeads: number;
  convertedCount: number;
  lostCount: number;
  winRatePct: number;
  openEnquiries: number;
  scheduledVisits: number;
  completedVisits: number;
  underNegotiationProperties: number;
  stageReach: Array<{ stage: LeadStage; count: number; reachCount: number; pctOfTotal: number }>;
}

export function computePipelineMetrics(
  enquiries: Pick<EnquiryRecord, 'status'>[],
  leads: Pick<LeadRecord, 'stage'>[],
  visits: Pick<SiteVisitRecord, 'status'>[],
  properties: Pick<PropertyRecord, 'status'>[]
): PipelineMetrics {
  const countsByStage: Record<LeadStage, number> = {
    New: 0,
    Contacted: 0,
    Qualified: 0,
    'Site Visit': 0,
    Negotiation: 0,
    Converted: 0,
    Lost: 0,
  };

  for (const lead of leads) {
    if (lead.stage in countsByStage) {
      countsByStage[lead.stage] += 1;
    }
  }

  const totalLeads = leads.length;
  const convertedCount = countsByStage.Converted;
  const lostCount = countsByStage.Lost;
  const activeLeads = totalLeads - convertedCount - lostCount;
  const closedTotal = convertedCount + lostCount;
  const winRatePct = closedTotal > 0 ? Math.round((convertedCount / closedTotal) * 100) : 0;

  const denom = Math.max(totalLeads - lostCount, 1);
  const stageReach = ACTIVE_PIPELINE_STAGES.map((stage, idx) => {
    const reachCount = ACTIVE_PIPELINE_STAGES.slice(idx).reduce(
      (sum, s) => sum + countsByStage[s],
      0
    );
    return {
      stage,
      count: countsByStage[stage],
      reachCount,
      pctOfTotal: totalLeads > 0 ? Math.round((reachCount / denom) * 100) : 0,
    };
  });

  return {
    countsByStage,
    totalLeads,
    activeLeads,
    convertedCount,
    lostCount,
    winRatePct,
    openEnquiries: enquiries.filter((e) => e.status === 'New' || e.status === 'Contacted').length,
    scheduledVisits: visits.filter((v) => v.status === 'Confirmed' || v.status === 'Pending').length,
    completedVisits: visits.filter((v) => v.status === 'Completed').length,
    underNegotiationProperties: properties.filter((p) => p.status === 'Under Negotiation').length,
    stageReach,
  };
}

/**
 * Validate redirect target after admin login so only internal `/admin` routes are accepted.
 */
export function validateSafeAdminNextRoute(raw?: string | null): string {
  if (!raw) return '/admin';
  const trimmed = raw.trim();
  if (
    !trimmed.startsWith('/admin') ||
    trimmed.startsWith('/admin/login') ||
    trimmed.startsWith('//') ||
    trimmed.includes('://') ||
    trimmed.includes('\\')
  ) {
    return '/admin';
  }
  return trimmed;
}
