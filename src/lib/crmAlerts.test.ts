import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCrmAlerts,
  countUnreadAlerts,
  filterCrmAlerts,
  getAlertStorageKey,
  getAlertTabCounts,
} from './crmAlerts';
import type {
  AdminInviteRecord,
  EnquiryRecord,
  LeadRecord,
  PropertyRecord,
  SiteVisitRecord,
} from '../types';

const makeEnquiry = (overrides: Partial<EnquiryRecord>): EnquiryRecord => ({
  id: 'e1',
  name: 'Ananya Deshmukh',
  phone: '+91 98201 44510',
  propertyTitle: 'Palm Beach Sea-View 3 BHK',
  locality: 'Vashi',
  purpose: 'Buy',
  source: 'Website',
  status: 'New',
  receivedLabel: '12 min ago',
  ...overrides,
});

const makeVisit = (overrides: Partial<SiteVisitRecord>): SiteVisitRecord => ({
  id: 'v1',
  prospectName: 'Sameer Verma',
  propertyTitle: 'Courtyard Garden 2 BHK',
  locality: 'Nerul',
  dateLabel: 'Today',
  timeSlot: '06:00 PM',
  tourType: 'In-Person Tour',
  agentName: 'Meera Nair',
  status: 'Pending',
  createdBy: 'seed',
  ...overrides,
});

const makeLead = (overrides: Partial<LeadRecord>): LeadRecord => ({
  id: 'l1',
  name: 'Priya Joshi',
  phone: '+91 97690 33120',
  purpose: 'Buy',
  configuration: '4 BHK',
  locality: 'Powai',
  budget: '₹6.80 Cr',
  source: 'Referral',
  agentName: 'Rohan Kulkarni',
  stage: 'Negotiation',
  nextFollowUp: 'Today, 6:30 PM',
  createdBy: 'seed',
  ...overrides,
});

const makeProperty = (overrides: Partial<PropertyRecord>): PropertyRecord =>
  ({
    id: 'p1',
    code: 'AE-VSH-104',
    title: 'Palm Beach Sea-View 3 BHK',
    locality: 'Vashi',
    priceDisplay: '₹3.45 Cr',
    status: 'Draft',
    ...overrides,
  }) as PropertyRecord;

const makeInvite = (overrides: Partial<AdminInviteRecord>): AdminInviteRecord => ({
  email: 'advisor@aureliaestates.in',
  name: 'Riya Kapoor',
  role: 'Senior Advisor',
  accessRole: 'Admin',
  inviteCode: 'ABC123',
  status: 'Pending',
  invitedBy: 'principal',
  ...overrides,
});

test('buildCrmAlerts classifies enquiries, visits, leads, inventory, and invites accurately with priority sorting', () => {
  const alerts = buildCrmAlerts({
    enquiries: [
      makeEnquiry({ id: 'e-buy', purpose: 'Buy', status: 'New' }),
      makeEnquiry({ id: 'e-access', purpose: 'Broker Access Request', propertyCode: 'ACCESS', name: 'New Broker' }),
      makeEnquiry({ id: 'e-news', purpose: 'Newsletter', name: 'subscriber@test.com' }),
      makeEnquiry({ id: 'e-done', status: 'Contacted' }),
    ],
    siteVisits: [
      makeVisit({ id: 'v-pending', status: 'Pending' }),
      makeVisit({ id: 'v-today', status: 'Confirmed', dateLabel: 'Today', prospectName: 'Neha D' }),
      makeVisit({ id: 'v-tomorrow', status: 'Confirmed', dateLabel: 'Tomorrow' }),
      makeVisit({ id: 'v-cancel', status: 'Cancelled', dateLabel: 'Today' }),
    ],
    leads: [
      makeLead({ id: 'l-neg', stage: 'Negotiation' }),
      makeLead({ id: 'l-due', stage: 'New', nextFollowUp: 'Today, 5:00 PM' }),
      makeLead({ id: 'l-conv', stage: 'Converted', nextFollowUp: 'Today, 5:00 PM' }),
      makeLead({ id: 'l-later', stage: 'Qualified', nextFollowUp: 'Fri, 4:00 PM' }),
    ],
    properties: [
      makeProperty({ id: 'p-draft', status: 'Draft' }),
      makeProperty({ id: 'p-neg', status: 'Under Negotiation', code: 'AE-POW-312' }),
      makeProperty({ id: 'p-pub', status: 'Published' }),
    ],
    adminInvites: [
      makeInvite({ email: 'pending@example.com', status: 'Pending' }),
      makeInvite({ email: 'accepted@example.com', status: 'Accepted' }),
    ],
  });

  // Excluded: e-done, v-tomorrow, v-cancel, l-conv, l-later, p-pub, accepted invite
  assert.equal(alerts.length, 10);

  // Urgent alerts come first
  assert.equal(alerts[0].priority, 'urgent');
  const accessAlert = alerts.find((a) => a.id === 'enq:e-access');
  assert.equal(accessAlert?.route, '/admin/agents');
  assert.equal(accessAlert?.quickAction, undefined);

  const buyAlert = alerts.find((a) => a.id === 'enq:e-buy');
  assert.equal(buyAlert?.quickAction?.kind, 'mark-enquiry-contacted');

  const newsAlert = alerts.find((a) => a.id === 'enq:e-news');
  assert.equal(newsAlert?.priority, 'info');
  assert.equal(newsAlert?.quickAction, undefined);

  const pendingVisit = alerts.find((a) => a.id === 'visit:v-pending');
  assert.equal(pendingVisit?.priority, 'urgent');
  assert.equal(pendingVisit?.quickAction?.kind, 'confirm-visit');

  const draftAlert = alerts.find((a) => a.id === 'prop:p-draft');
  assert.equal(draftAlert?.route, '/admin/properties/p-draft/edit');
});

test('countUnreadAlerts, getAlertTabCounts, and filterCrmAlerts respect read and dismissed sets', () => {
  const alerts = buildCrmAlerts({
    enquiries: [makeEnquiry({ id: 'e1', name: 'Ananya', locality: 'Vashi' })],
    siteVisits: [makeVisit({ id: 'v1', status: 'Pending', prospectName: 'Sameer' })],
    leads: [makeLead({ id: 'l1', stage: 'Negotiation', name: 'Priya' })],
    properties: [makeProperty({ id: 'p1', status: 'Draft', title: 'Crown Loft' })],
    adminInvites: [],
  });

  const readIds = new Set(['enq:e1']);
  const dismissedIds = new Set(['prop:p1']);

  const unread = countUnreadAlerts(alerts, readIds, dismissedIds);
  assert.equal(unread.totalVisible, 3);
  assert.equal(unread.totalUnread, 2);
  assert.equal(unread.urgentUnread, 1);

  const counts = getAlertTabCounts(alerts, readIds, dismissedIds);
  assert.deepEqual(counts, {
    all: 3,
    unread: 2,
    enquiries: 1,
    visits: 1,
    leads: 1,
    inventory: 0,
  });

  assert.equal(filterCrmAlerts(alerts, 'unread', '', readIds, dismissedIds).length, 2);
  assert.equal(filterCrmAlerts(alerts, 'all', 'sameer', readIds, dismissedIds).length, 1);
  assert.equal(filterCrmAlerts(alerts, 'all', 'crown', readIds, dismissedIds).length, 0);
});

test('getAlertStorageKey scopes persistence per user ID cleanly', () => {
  assert.equal(getAlertStorageKey('uid-42'), 'aurelia_crm_alerts_v1:uid-42');
  assert.equal(getAlertStorageKey(''), 'aurelia_crm_alerts_v1:guest');
  assert.equal(getAlertStorageKey(null), 'aurelia_crm_alerts_v1:guest');
});
