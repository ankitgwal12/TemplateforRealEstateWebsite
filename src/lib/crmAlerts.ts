import type {
  AdminInviteRecord,
  EnquiryRecord,
  LeadRecord,
  PropertyRecord,
  SiteVisitRecord,
} from '../types';

export type CrmAlertCategory = 'enquiries' | 'visits' | 'leads' | 'inventory' | 'team';
export type CrmAlertPriority = 'urgent' | 'action' | 'info';
export type CrmAlertFilterTab = 'all' | 'unread' | 'enquiries' | 'visits' | 'leads' | 'inventory';

export interface CrmAlertQuickAction {
  kind: 'mark-enquiry-contacted' | 'confirm-visit';
  label: string;
  targetId: string;
}

export interface CrmAlert {
  id: string;
  category: CrmAlertCategory;
  kind:
    | 'enquiry'
    | 'access-request'
    | 'owner-mandate'
    | 'newsletter'
    | 'visit-pending'
    | 'visit-today'
    | 'lead-negotiation'
    | 'lead-followup'
    | 'property-negotiation'
    | 'property-draft'
    | 'team-invite';
  priority: CrmAlertPriority;
  title: string;
  summary: string;
  metaLabel: string;
  timeLabel: string;
  route: string;
  quickAction?: CrmAlertQuickAction;
}

export interface BuildCrmAlertsInput {
  enquiries: EnquiryRecord[];
  siteVisits: SiteVisitRecord[];
  leads: LeadRecord[];
  properties: PropertyRecord[];
  adminInvites: AdminInviteRecord[];
}

export interface AlertPrefsState {
  readIds: string[];
  dismissedIds: string[];
}

const PRIORITY_RANK: Record<CrmAlertPriority, number> = {
  urgent: 0,
  action: 1,
  info: 2,
};

const CATEGORY_RANK: Record<CrmAlertCategory, number> = {
  enquiries: 0,
  visits: 1,
  leads: 2,
  inventory: 3,
  team: 4,
};

export function getAlertStorageKey(userId?: string | null): string {
  const scope = userId && userId.trim() ? userId.trim() : 'guest';
  return `aurelia_crm_alerts_v1:${scope}`;
}

export function loadAlertPrefs(storageKey: string): AlertPrefsState {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { readIds: [], dismissedIds: [] };
  }
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return { readIds: [], dismissedIds: [] };
    const parsed = JSON.parse(raw) as Partial<AlertPrefsState>;
    return {
      readIds: Array.isArray(parsed.readIds)
        ? parsed.readIds.filter((v): v is string => typeof v === 'string')
        : [],
      dismissedIds: Array.isArray(parsed.dismissedIds)
        ? parsed.dismissedIds.filter((v): v is string => typeof v === 'string')
        : [],
    };
  } catch {
    return { readIds: [], dismissedIds: [] };
  }
}

export function saveAlertPrefs(storageKey: string, state: AlertPrefsState): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    // Cap stored IDs to prevent unbounded localStorage growth
    const trimmed: AlertPrefsState = {
      readIds: Array.from(new Set(state.readIds)).slice(-400),
      dismissedIds: Array.from(new Set(state.dismissedIds)).slice(-400),
    };
    window.localStorage.setItem(storageKey, JSON.stringify(trimmed));
  } catch {
    // Ignore storage quota or privacy mode errors gracefully
  }
}

function isDueTodayLabel(label?: string): boolean {
  if (!label) return false;
  return label.toLowerCase().includes('today');
}

function classifyEnquiry(enq: EnquiryRecord): {
  kind: CrmAlert['kind'];
  priority: CrmAlertPriority;
  metaLabel: string;
  route: string;
} {
  const purposeLower = (enq.purpose || '').trim().toLowerCase();
  const codeUpper = (enq.propertyCode || '').trim().toUpperCase();

  if (purposeLower.includes('access request') || codeUpper === 'ACCESS') {
    return {
      kind: 'access-request',
      priority: 'urgent',
      metaLabel: 'Access Request',
      route: '/admin/agents',
    };
  }
  if (purposeLower === 'newsletter') {
    return {
      kind: 'newsletter',
      priority: 'info',
      metaLabel: 'Newsletter',
      route: '/admin/enquiries',
    };
  }
  if (enq.source === 'Owner' || purposeLower === 'list property') {
    return {
      kind: 'owner-mandate',
      priority: 'urgent',
      metaLabel: 'Owner Mandate',
      route: '/admin/enquiries',
    };
  }
  const highIntent = purposeLower === 'buy' || purposeLower === 'commercial';
  return {
    kind: 'enquiry',
    priority: highIntent ? 'urgent' : 'action',
    metaLabel: enq.purpose ? `${enq.purpose} Enquiry` : 'Client Enquiry',
    route: '/admin/enquiries',
  };
}

/**
 * Derives live, deduplicated, priority-sorted CRM alerts from real Supabase records.
 * No synthetic or fabricated notifications are emitted.
 */
export function buildCrmAlerts(input: BuildCrmAlertsInput): CrmAlert[] {
  const alerts: CrmAlert[] = [];

  // 1. New Enquiries & Access Requests
  for (const enq of input.enquiries) {
    if (enq.status !== 'New') continue;
    const classified = classifyEnquiry(enq);
    const summaryParts = [enq.propertyTitle, enq.locality].filter(Boolean);
    alerts.push({
      id: `enq:${enq.id}`,
      category: 'enquiries',
      kind: classified.kind,
      priority: classified.priority,
      title: enq.name || 'New Prospect',
      summary: summaryParts.join(' · ') || 'Awaiting advisor review',
      metaLabel: classified.metaLabel,
      timeLabel: enq.receivedLabel || 'New',
      route: classified.route,
      quickAction:
        classified.kind === 'newsletter' || classified.kind === 'access-request'
          ? undefined
          : {
              kind: 'mark-enquiry-contacted',
              label: 'Mark Contacted',
              targetId: enq.id,
            },
    });
  }

  // 2. Pending Site Visits & Confirmed Visits Today
  for (const visit of input.siteVisits) {
    if (visit.status === 'Pending') {
      alerts.push({
        id: `visit:${visit.id}`,
        category: 'visits',
        kind: 'visit-pending',
        priority: 'urgent',
        title: `Confirm visit: ${visit.prospectName}`,
        summary: [visit.propertyTitle, visit.locality, visit.agentName].filter(Boolean).join(' · '),
        metaLabel: 'Pending Visit',
        timeLabel: [visit.dateLabel, visit.timeSlot].filter(Boolean).join(', ') || 'Needs slot',
        route: '/admin/enquiries',
        quickAction: {
          kind: 'confirm-visit',
          label: 'Confirm Visit',
          targetId: visit.id,
        },
      });
    } else if (visit.status === 'Confirmed' && isDueTodayLabel(visit.dateLabel)) {
      alerts.push({
        id: `visit:${visit.id}`,
        category: 'visits',
        kind: 'visit-today',
        priority: 'action',
        title: `Visit today: ${visit.prospectName}`,
        summary: [visit.propertyTitle, visit.tourType, visit.agentName].filter(Boolean).join(' · '),
        metaLabel: 'Today’s Schedule',
        timeLabel: visit.timeSlot || 'Today',
        route: '/admin/enquiries',
      });
    }
  }

  // 3. Active Leads in Negotiation or Follow-Up Due Today
  for (const lead of input.leads) {
    if (lead.stage === 'Converted' || lead.stage === 'Lost') continue;
    if (lead.stage === 'Negotiation') {
      alerts.push({
        id: `lead:${lead.id}`,
        category: 'leads',
        kind: 'lead-negotiation',
        priority: 'action',
        title: `Offer active: ${lead.name}`,
        summary: [lead.configuration, lead.locality, lead.budget].filter(Boolean).join(' · '),
        metaLabel: lead.highlightTag || 'Negotiation',
        timeLabel: lead.nextFollowUp || 'Active deal',
        route: '/admin/leads',
      });
    } else if (isDueTodayLabel(lead.nextFollowUp)) {
      alerts.push({
        id: `lead:${lead.id}`,
        category: 'leads',
        kind: 'lead-followup',
        priority: 'action',
        title: `Follow-up due: ${lead.name}`,
        summary: [lead.stage, lead.configuration, lead.locality].filter(Boolean).join(' · '),
        metaLabel: 'Lead Follow-Up',
        timeLabel: lead.nextFollowUp || 'Today',
        route: '/admin/leads',
      });
    }
  }

  // 4. Listings Requiring Attention (Under Negotiation / Draft)
  for (const prop of input.properties) {
    if (prop.status === 'Under Negotiation') {
      alerts.push({
        id: `prop:${prop.id}`,
        category: 'inventory',
        kind: 'property-negotiation',
        priority: 'info',
        title: `${prop.code} under negotiation`,
        summary: [prop.title, prop.locality, prop.priceDisplay].filter(Boolean).join(' · '),
        metaLabel: 'Under Negotiation',
        timeLabel: prop.updatedLabel || 'Active',
        route: '/admin/properties',
      });
    } else if (prop.status === 'Draft') {
      alerts.push({
        id: `prop:${prop.id}`,
        category: 'inventory',
        kind: 'property-draft',
        priority: 'info',
        title: `Unpublished draft: ${prop.title}`,
        summary: [prop.code, prop.locality].filter(Boolean).join(' · '),
        metaLabel: 'Draft Listing',
        timeLabel: prop.updatedLabel || 'Draft',
        route: `/admin/properties/${prop.id}/edit`,
      });
    }
  }

  // 5. Pending Team Invites
  for (const invite of input.adminInvites) {
    if (invite.status !== 'Pending') continue;
    alerts.push({
      id: `invite:${invite.email.toLowerCase()}`,
      category: 'team',
      kind: 'team-invite',
      priority: 'info',
      title: `Pending invite: ${invite.name}`,
      summary: [invite.role, invite.email].filter(Boolean).join(' · '),
      metaLabel: 'Team Invite',
      timeLabel: 'Awaiting activation',
      route: '/admin/agents',
    });
  }

  return alerts.sort((a, b) => {
    const pDiff = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
    if (pDiff !== 0) return pDiff;
    return CATEGORY_RANK[a.category] - CATEGORY_RANK[b.category];
  });
}

export function getVisibleAlerts(alerts: CrmAlert[], dismissedIds: ReadonlySet<string>): CrmAlert[] {
  return alerts.filter((a) => !dismissedIds.has(a.id));
}

export function countUnreadAlerts(
  alerts: CrmAlert[],
  readIds: ReadonlySet<string>,
  dismissedIds: ReadonlySet<string>
): { totalUnread: number; urgentUnread: number; totalVisible: number } {
  let totalUnread = 0;
  let urgentUnread = 0;
  let totalVisible = 0;

  for (const alert of alerts) {
    if (dismissedIds.has(alert.id)) continue;
    totalVisible += 1;
    if (!readIds.has(alert.id)) {
      totalUnread += 1;
      if (alert.priority === 'urgent') urgentUnread += 1;
    }
  }

  return { totalUnread, urgentUnread, totalVisible };
}

export function filterCrmAlerts(
  alerts: CrmAlert[],
  tab: CrmAlertFilterTab,
  query: string,
  readIds: ReadonlySet<string>,
  dismissedIds: ReadonlySet<string>
): CrmAlert[] {
  const q = query.trim().toLowerCase();

  return alerts.filter((alert) => {
    if (dismissedIds.has(alert.id)) return false;

    if (tab === 'unread' && readIds.has(alert.id)) return false;
    if (tab === 'enquiries' && alert.category !== 'enquiries') return false;
    if (tab === 'visits' && alert.category !== 'visits') return false;
    if (tab === 'leads' && alert.category !== 'leads') return false;
    if (tab === 'inventory' && alert.category !== 'inventory' && alert.category !== 'team') {
      return false;
    }

    if (!q) return true;
    return (
      alert.title.toLowerCase().includes(q) ||
      alert.summary.toLowerCase().includes(q) ||
      alert.metaLabel.toLowerCase().includes(q) ||
      alert.timeLabel.toLowerCase().includes(q)
    );
  });
}

export function getAlertTabCounts(
  alerts: CrmAlert[],
  readIds: ReadonlySet<string>,
  dismissedIds: ReadonlySet<string>
): Record<CrmAlertFilterTab, number> {
  const counts: Record<CrmAlertFilterTab, number> = {
    all: 0,
    unread: 0,
    enquiries: 0,
    visits: 0,
    leads: 0,
    inventory: 0,
  };

  for (const alert of alerts) {
    if (dismissedIds.has(alert.id)) continue;
    counts.all += 1;
    if (!readIds.has(alert.id)) counts.unread += 1;
    if (alert.category === 'enquiries') counts.enquiries += 1;
    if (alert.category === 'visits') counts.visits += 1;
    if (alert.category === 'leads') counts.leads += 1;
    if (alert.category === 'inventory' || alert.category === 'team') counts.inventory += 1;
  }

  return counts;
}
