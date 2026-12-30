import type React from 'react';
import type {
  AdminInviteStatus,
  AgentRole,
  EnquiryStatus,
  LeadStage,
  ListingStatus,
  TestimonialStatus,
  VisitStatus,
} from '../types';

/**
 * Shared luxury editorial color-coding system for the Agency CRM.
 * Harmonized with the public storefront palette:
 *   Obsidian  #171717  |  Champagne Gold #B99A68  |  Alabaster #F7F5F0
 * Every tonal surface uses dark readable ink (>= 4.5:1 WCAG AA contrast).
 */

export interface CrmTone {
  label: string;
  text: string;
  bg: string;
  border: string;
  accent: string;
}

export const LUX_PALETTE = {
  obsidian: '#171717',
  obsidianSoft: '#262421',
  gold: '#B99A68',
  goldDeep: '#7A5E2B',
  goldSoft: '#F7F1E5',
  goldBorder: '#DAC69E',
  alabaster: '#F7F5F0',
  surface: '#FFFFFF',
  surfaceLow: '#F2EFE8',
  border: '#E8E3DA',
  ink: '#222222',
  muted: '#77736D',
} as const;

export const LEAD_STAGE_TONE: Record<LeadStage, CrmTone> = {
  New: {
    label: 'New',
    text: '#57534E',
    bg: '#F4F2EE',
    border: '#D7D2C9',
    accent: '#6F6A62',
  },
  Contacted: {
    label: 'Contacted',
    text: '#1D547A',
    bg: '#EDF3F7',
    border: '#BDD3E2',
    accent: '#2B6E9B',
  },
  Qualified: {
    label: 'Qualified',
    text: '#463F80',
    bg: '#F1EFF8',
    border: '#CBC7E3',
    accent: '#5C549F',
  },
  'Site Visit': {
    label: 'Site Visit',
    text: '#875000',
    bg: '#FCF2E1',
    border: '#E5CAA0',
    accent: '#B06E08',
  },
  Negotiation: {
    label: 'Negotiation',
    text: '#755928',
    bg: '#F7F0E2',
    border: '#D7C093',
    accent: '#B99A68',
  },
  Converted: {
    label: 'Converted',
    text: '#1A593D',
    bg: '#E8F3ED',
    border: '#B5D7C6',
    accent: '#216E4E',
  },
  Lost: {
    label: 'Lost',
    text: '#8C2525',
    bg: '#FAECEC',
    border: '#E4BBBB',
    accent: '#A62626',
  },
};

export const ENQUIRY_STATUS_TONE: Record<EnquiryStatus, CrmTone> = {
  New: { ...LEAD_STAGE_TONE.New, label: 'New' },
  Contacted: { ...LEAD_STAGE_TONE.Contacted, label: 'Contacted' },
  'Visit Scheduled': { ...LEAD_STAGE_TONE['Site Visit'], label: 'Visit Scheduled' },
  Converted: { ...LEAD_STAGE_TONE.Converted, label: 'Converted' },
  Closed: {
    label: 'Closed',
    text: '#6E3B3B',
    bg: '#F5EFEF',
    border: '#DECACA',
    accent: '#8B4D4D',
  },
};

export const VISIT_STATUS_TONE: Record<VisitStatus, CrmTone> = {
  Pending: { ...LEAD_STAGE_TONE['Site Visit'], label: 'Pending' },
  Confirmed: { ...LEAD_STAGE_TONE.Contacted, label: 'Confirmed' },
  Completed: { ...LEAD_STAGE_TONE.Converted, label: 'Completed' },
  Cancelled: { ...LEAD_STAGE_TONE.Lost, label: 'Cancelled' },
};

export const LISTING_STATUS_TONE: Record<ListingStatus, CrmTone> = {
  Published: { ...LEAD_STAGE_TONE.Converted, label: 'Published' },
  Draft: { ...LEAD_STAGE_TONE.New, label: 'Draft' },
  'Under Negotiation': { ...LEAD_STAGE_TONE.Negotiation, label: 'Under Negotiation' },
  Sold: {
    label: 'Sold',
    text: '#F7F5F0',
    bg: '#171717',
    border: '#171717',
    accent: '#B99A68',
  },
  Rented: { ...LEAD_STAGE_TONE.Qualified, label: 'Rented' },
  Archived: {
    label: 'Archived',
    text: '#645F58',
    bg: '#EFECE6',
    border: '#D8D2C8',
    accent: '#8A847A',
  },
};

export interface ListingStatusMeta {
  value: ListingStatus;
  label: string;
  description: string;
  tabDot: string;
}

export const LISTING_STATUS_OPTIONS: ListingStatusMeta[] = [
  {
    value: 'Published',
    label: 'Published',
    description: 'Live on storefront',
    tabDot: '#216E4E',
  },
  {
    value: 'Draft',
    label: 'Draft',
    description: 'Hidden work in progress',
    tabDot: '#8A847A',
  },
  {
    value: 'Under Negotiation',
    label: 'Under Negotiation',
    description: 'Active offer discussion',
    tabDot: '#B99A68',
  },
  {
    value: 'Sold',
    label: 'Sold',
    description: 'Closed sale mandate',
    tabDot: '#171717',
  },
  {
    value: 'Rented',
    label: 'Rented',
    description: 'Leased to tenant',
    tabDot: '#5C549F',
  },
  {
    value: 'Archived',
    label: 'Archived',
    description: 'Stored off-market',
    tabDot: '#A8A29E',
  },
];

export function getListingStatusTone(status?: string): CrmTone {
  if (!status) return LISTING_STATUS_TONE.Draft;
  const direct = LISTING_STATUS_TONE[status as ListingStatus];
  if (direct) return direct;
  const lower = status.trim().toLowerCase();
  const match = (Object.keys(LISTING_STATUS_TONE) as ListingStatus[]).find(
    (k) => k.toLowerCase() === lower
  );
  return match ? LISTING_STATUS_TONE[match] : LISTING_STATUS_TONE.Draft;
}

export const TESTIMONIAL_STATUS_TONE: Record<TestimonialStatus, CrmTone> = {
  Published: { ...LEAD_STAGE_TONE.Converted, label: 'Published' },
  Draft: { ...LEAD_STAGE_TONE.New, label: 'Draft' },
  Hidden: { ...LISTING_STATUS_TONE.Archived, label: 'Hidden' },
};

export const INVITE_STATUS_TONE: Record<AdminInviteStatus, CrmTone> = {
  Pending: { ...LEAD_STAGE_TONE['Site Visit'], label: 'Pending' },
  Accepted: { ...LEAD_STAGE_TONE.Converted, label: 'Accepted' },
  Revoked: { ...LEAD_STAGE_TONE.Lost, label: 'Revoked' },
};

export const AGENT_ROLE_TONE: Record<AgentRole, CrmTone> = {
  'Principal Broker': {
    label: 'Principal Broker',
    text: '#755928',
    bg: '#F7F0E2',
    border: '#D7C093',
    accent: '#B99A68',
  },
  'Senior Advisor': {
    label: 'Senior Advisor',
    text: '#1D547A',
    bg: '#EDF3F7',
    border: '#BDD3E2',
    accent: '#2B6E9B',
  },
  'Leasing Specialist': {
    label: 'Leasing Specialist',
    text: '#463F80',
    bg: '#F1EFF8',
    border: '#CBC7E3',
    accent: '#5C549F',
  },
};

export function getSourceTone(source: string): CrmTone {
  const key = source.trim().toLowerCase();
  if (key.includes('whatsapp')) {
    return {
      label: source,
      text: '#1A593D',
      bg: '#E8F3ED',
      border: '#B5D7C6',
      accent: '#216E4E',
    };
  }
  if (key.includes('website')) {
    return {
      label: source,
      text: '#222222',
      bg: '#F2EFE8',
      border: '#DDD7CC',
      accent: '#171717',
    };
  }
  if (key.includes('owner')) {
    return {
      label: source,
      text: '#755928',
      bg: '#F7F0E2',
      border: '#D7C093',
      accent: '#B99A68',
    };
  }
  if (key.includes('instagram')) {
    return {
      label: source,
      text: '#7B3451',
      bg: '#F8EEF2',
      border: '#E1C4CF',
      accent: '#9E466A',
    };
  }
  if (key.includes('referral')) {
    return {
      label: source,
      text: '#463F80',
      bg: '#F1EFF8',
      border: '#CBC7E3',
      accent: '#5C549F',
    };
  }
  return {
    label: source || 'Direct',
    text: '#1D547A',
    bg: '#EDF3F7',
    border: '#BDD3E2',
    accent: '#2B6E9B',
  };
}

export function getPurposeTone(purpose: string): CrmTone {
  const key = purpose.trim().toLowerCase();
  if (key === 'buy' || key.includes('sale')) {
    return {
      label: purpose,
      text: '#755928',
      bg: '#F7F0E2',
      border: '#D7C093',
      accent: '#B99A68',
    };
  }
  if (key === 'rent' || key.includes('lease')) {
    return {
      label: purpose,
      text: '#1D547A',
      bg: '#EDF3F7',
      border: '#BDD3E2',
      accent: '#2B6E9B',
    };
  }
  if (key === 'pg' || key.includes('co-living')) {
    return {
      label: purpose,
      text: '#463F80',
      bg: '#F1EFF8',
      border: '#CBC7E3',
      accent: '#5C549F',
    };
  }
  if (key.includes('commercial') || key.includes('office')) {
    return {
      label: purpose,
      text: '#222222',
      bg: '#EFECE6',
      border: '#D3CCC0',
      accent: '#171717',
    };
  }
  return {
    label: purpose || 'General',
    text: '#57534E',
    bg: '#F4F2EE',
    border: '#D7D2C9',
    accent: '#6F6A62',
  };
}

export function getToneBadgeStyle(tone: CrmTone): React.CSSProperties {
  return {
    color: tone.text,
    backgroundColor: tone.bg,
    borderColor: tone.border,
  };
}

/** Ordered luxury chart colors for dashboards & analytics */
export const CRM_CHART_COLORS = {
  primarySeries: '#171717',
  accentSeries: '#B99A68',
  positiveSeries: '#216E4E',
  infoSeries: '#2B6E9B',
  gridStroke: '#E8E3DA',
  axisTick: '#77736D',
} as const;
