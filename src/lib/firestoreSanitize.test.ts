import test from 'node:test';
import assert from 'node:assert/strict';
import {
  prepareDocForCreate,
  prepareDocForUpdate,
  stripUndefinedFields,
} from './firestoreSanitize.ts';

test('stripUndefinedFields removes undefined keys while keeping falsy values', () => {
  const result = stripUndefinedFields({
    a: 'ok',
    b: undefined,
    c: '',
    d: 0,
    e: false,
    f: null,
  });
  assert.deepEqual(result, { a: 'ok', c: '', d: 0, e: false, f: null });
});

test('prepareDocForCreate strips id and timestamps and enforces createdBy for leads', () => {
  const lead = {
    id: 'lead-4',
    name: 'Rakesh Sharma',
    phone: '+91 98332 71024',
    email: undefined,
    purpose: 'Buy',
    configuration: '2 BHK',
    locality: 'Kharghar',
    budget: '₹1.85 Cr',
    source: 'WhatsApp',
    agentName: 'Rohan Kulkarni',
    stage: 'Qualified',
    nextFollowUp: 'Thu, 4:00 PM',
    notes: 'Pre-approved home loan.',
    createdBy: 'seed',
    createdAt: 'old-ts',
    updatedAt: 'old-ts',
  };

  const payload = prepareDocForCreate(lead, 'user-123', true);
  assert.equal('id' in payload, false);
  assert.equal('email' in payload, false);
  assert.equal('createdAt' in payload, false);
  assert.equal('updatedAt' in payload, false);
  assert.equal(payload.createdBy, 'user-123');
  assert.equal(payload.stage, 'Qualified');
});

test('prepareDocForCreate removes createdBy when includeCreatedBy is false (enquiries)', () => {
  const enquiry = {
    id: 'enq-1',
    name: 'Asha Rao',
    phone: '+91 98200 11223',
    purpose: 'Buy',
    source: 'Website',
    status: 'New',
    createdBy: 'seed',
    createdAt: 1,
    updatedAt: 2,
  };

  const payload = prepareDocForCreate(enquiry, 'user-123', false);
  assert.equal('id' in payload, false);
  assert.equal('createdBy' in payload, false);
  assert.equal('createdAt' in payload, false);
  assert.equal('updatedAt' in payload, false);
  assert.equal(payload.name, 'Asha Rao');
});

test('prepareDocForUpdate strips id, createdBy, createdAt, updatedAt, and undefined fields', () => {
  const updates = prepareDocForUpdate({
    id: 'lead-4',
    stage: 'Site Visit',
    notes: 'Scheduled viewing',
    highlightTag: undefined,
    createdBy: 'attacker',
    createdAt: 'fake',
    updatedAt: 'fake',
  });
  assert.deepEqual(updates, {
    stage: 'Site Visit',
    notes: 'Scheduled viewing',
  });
});
