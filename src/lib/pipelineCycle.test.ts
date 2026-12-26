import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_NOTES_LENGTH,
  appendStageLogNote,
  canTransitionEnquiryStatus,
  canTransitionLeadStage,
  canTransitionVisitStatus,
  computePipelineMetrics,
  findMatchingLead,
  findMatchingProperty,
  getNextLeadStage,
  getPropertyStatusForConvertedLead,
  isBrokerageRegistrationEnquiry,
  normalizeLeadPurpose,
  parseStageHistory,
  validateSafeAdminNextRoute,
} from './pipelineCycle';
import type { LeadRecord, PropertyRecord } from '../types';

test('lead pipeline cycle enforces valid forward, rollback, lost, and reopen transitions', () => {
  assert.equal(canTransitionLeadStage('New', 'Contacted'), true);
  assert.equal(canTransitionLeadStage('Contacted', 'Qualified'), true);
  assert.equal(canTransitionLeadStage('Qualified', 'Site Visit'), true);
  assert.equal(canTransitionLeadStage('Site Visit', 'Negotiation'), true);
  assert.equal(canTransitionLeadStage('Negotiation', 'Converted'), true);

  // Disallow illogical direct jumps (e.g. skipping straight from New to Converted)
  assert.equal(canTransitionLeadStage('New', 'Converted'), false);
  assert.equal(canTransitionLeadStage('New', 'Negotiation'), false);
  assert.equal(canTransitionLeadStage('Contacted', 'Converted'), false);
  assert.equal(canTransitionLeadStage('New', 'New'), false);

  // Lost can happen from any active stage and can reopen back into the cycle
  assert.equal(canTransitionLeadStage('Qualified', 'Lost'), true);
  assert.equal(canTransitionLeadStage('Negotiation', 'Lost'), true);
  assert.equal(canTransitionLeadStage('Lost', 'Contacted'), true);
  assert.equal(canTransitionLeadStage('Lost', 'New'), true);
  assert.equal(canTransitionLeadStage('Lost', 'Converted'), false);

  // Converted can only reopen to Negotiation if deal falls through
  assert.equal(canTransitionLeadStage('Converted', 'Negotiation'), true);
  assert.equal(canTransitionLeadStage('Converted', 'Lost'), false);

  assert.equal(getNextLeadStage('New'), 'Contacted');
  assert.equal(getNextLeadStage('Negotiation'), 'Converted');
  assert.equal(getNextLeadStage('Converted'), null);
  assert.equal(getNextLeadStage('Lost'), null);
});

test('enquiry and visit transitions follow logical workflow order', () => {
  assert.equal(canTransitionEnquiryStatus('New', 'Contacted'), true);
  assert.equal(canTransitionEnquiryStatus('New', 'Visit Scheduled'), true);
  assert.equal(canTransitionEnquiryStatus('New', 'Converted'), false);
  assert.equal(canTransitionEnquiryStatus('Closed', 'Contacted'), true);

  assert.equal(canTransitionVisitStatus('Pending', 'Confirmed'), true);
  assert.equal(canTransitionVisitStatus('Confirmed', 'Completed'), true);
  assert.equal(canTransitionVisitStatus('Completed', 'Cancelled'), false);
  assert.equal(canTransitionVisitStatus('Cancelled', 'Confirmed'), true);
});

test('property conversion mapping and purpose normalization work for all types', () => {
  assert.equal(getPropertyStatusForConvertedLead('Buy'), 'Sold');
  assert.equal(getPropertyStatusForConvertedLead('Commercial'), 'Sold');
  assert.equal(getPropertyStatusForConvertedLead('Rent'), 'Rented');
  assert.equal(getPropertyStatusForConvertedLead('PG'), 'Rented');

  assert.equal(normalizeLeadPurpose('Buy 3 BHK'), 'Buy');
  assert.equal(normalizeLeadPurpose('Rental Enquiry'), 'Rent');
  assert.equal(normalizeLeadPurpose('Co-living studio'), 'PG');
  assert.equal(normalizeLeadPurpose('Commercial office'), 'Commercial');

  assert.equal(
    isBrokerageRegistrationEnquiry({
      purpose: 'Brokerage Registration',
      propertyTitle: 'New Brokerage Console Request',
    }),
    true
  );
  assert.equal(
    isBrokerageRegistrationEnquiry({
      purpose: 'Buy',
      propertyTitle: 'Bayview 3 BHK',
    }),
    false
  );
});

test('cross-entity matching finds leads by phone/email/name and properties by code', () => {
  const leads = [
    {
      id: 'l1',
      name: 'Meera Shah',
      phone: '+91 98201 44556',
      email: 'meera@example.com',
      purpose: 'Buy',
      configuration: '3 BHK',
      locality: 'Vashi',
      budget: '₹3 Cr',
      source: 'Website',
      agentName: 'Rohan',
      stage: 'Contacted',
      createdBy: 'u1',
    },
  ] as LeadRecord[];

  assert.equal(findMatchingLead(leads, { phone: '9820144556' })?.id, 'l1');
  assert.equal(findMatchingLead(leads, { email: 'MEERA@EXAMPLE.COM' })?.id, 'l1');
  assert.equal(findMatchingLead(leads, { name: '  meera   shah ' })?.id, 'l1');
  assert.equal(findMatchingLead(leads, { phone: '9999999999' }), undefined);

  const props = [
    {
      id: 'p1',
      code: 'AE-VSH-104',
      title: 'Bayview Sky 3 BHK',
    },
  ] as PropertyRecord[];

  assert.equal(findMatchingProperty(props, { notes: 'Interested in AE-VSH-104 unit' })?.id, 'p1');
  assert.equal(findMatchingProperty(props, { propertyCode: 'ae-vsh-104' })?.id, 'p1');
});

test('appendStageLogNote appends audit entries and stays within Firestore 1500 char cap', () => {
  let note = 'Client prefers high floor';
  note = appendStageLogNote(note, 'New', 'Contacted', 'Rohan', 'Called buyer', '25 Dec');
  note = appendStageLogNote(note, 'Contacted', 'Qualified', 'Rohan', undefined, '26 Dec');
  const history = parseStageHistory(note);
  assert.equal(history.length, 2);
  assert.equal(history[0].timestamp, '26 Dec');
  assert.match(history[0].summary, /Contacted → Qualified/);

  const huge = 'x'.repeat(1600);
  const clamped = appendStageLogNote(huge, 'Site Visit', 'Negotiation', 'Admin', 'Offer sent', '27 Dec');
  assert.ok(clamped.length <= MAX_NOTES_LENGTH);
  assert.match(clamped, /Site Visit → Negotiation/);
});

test('computePipelineMetrics calculates win rate, stage counts, and reach accurately', () => {
  const metrics = computePipelineMetrics(
    [{ status: 'New' }, { status: 'Contacted' }, { status: 'Converted' }],
    [
      { stage: 'New' },
      { stage: 'Contacted' },
      { stage: 'Qualified' },
      { stage: 'Site Visit' },
      { stage: 'Negotiation' },
      { stage: 'Converted' },
      { stage: 'Converted' },
      { stage: 'Lost' },
    ],
    [{ status: 'Confirmed' }, { status: 'Completed' }],
    [{ status: 'Under Negotiation' }, { status: 'Published' }]
  );

  assert.equal(metrics.totalLeads, 8);
  assert.equal(metrics.activeLeads, 5);
  assert.equal(metrics.convertedCount, 2);
  assert.equal(metrics.lostCount, 1);
  assert.equal(metrics.winRatePct, 67);
  assert.equal(metrics.openEnquiries, 2);
  assert.equal(metrics.scheduledVisits, 1);
  assert.equal(metrics.completedVisits, 1);
  assert.equal(metrics.underNegotiationProperties, 1);
  assert.equal(metrics.stageReach[0].reachCount, 7);
  assert.equal(metrics.stageReach[5].reachCount, 2);
});

test('validateSafeAdminNextRoute blocks open redirects and login loops', () => {
  assert.equal(validateSafeAdminNextRoute('/admin/leads'), '/admin/leads');
  assert.equal(validateSafeAdminNextRoute('/admin/enquiries?tab=visits'), '/admin/enquiries?tab=visits');
  assert.equal(validateSafeAdminNextRoute('/admin/login'), '/admin');
  assert.equal(validateSafeAdminNextRoute('https://evil.com/admin'), '/admin');
  assert.equal(validateSafeAdminNextRoute('//evil.com'), '/admin');
  assert.equal(validateSafeAdminNextRoute('/properties'), '/admin');
  assert.equal(validateSafeAdminNextRoute(null), '/admin');
});
