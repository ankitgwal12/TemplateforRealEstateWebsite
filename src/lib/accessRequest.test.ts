import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBrokerAccessEnquiryPayload,
  formatAccessRequestRef,
  parseBrokerRequestAgency,
  validateBrokerAccessRequest,
} from './accessRequest';

test('validateBrokerAccessRequest accepts valid input and normalizes casing/whitespace', () => {
  const result = validateBrokerAccessRequest({
    fullName: '  Ananya Deshmukh  ',
    agencyName: '  Crestline Realty ',
    email: '  ANANYA@CRESTLINE.IN ',
    phone: '+91 98200 11223',
    localities: 'Vashi, Nerul',
    reraId: ' a51700001234 ',
    notes: 'Joining sales desk',
  });

  assert.equal(result.ok, true);
  assert.equal(result.normalized?.fullName, 'Ananya Deshmukh');
  assert.equal(result.normalized?.email, 'ananya@crestline.in');
  assert.equal(result.normalized?.reraId, 'A51700001234');
});

test('validateBrokerAccessRequest rejects invalid name, email, phone, and RERA format', () => {
  assert.equal(
    validateBrokerAccessRequest({
      fullName: 'A',
      agencyName: '',
      email: 'ok@example.com',
      phone: '9820011223',
      localities: 'Vashi',
      reraId: '',
    }).ok,
    false
  );
  assert.equal(
    validateBrokerAccessRequest({
      fullName: 'Valid Name',
      agencyName: '',
      email: 'not-an-email',
      phone: '9820011223',
      localities: 'Vashi',
      reraId: '',
    }).ok,
    false
  );
  assert.equal(
    validateBrokerAccessRequest({
      fullName: 'Valid Name',
      agencyName: '',
      email: 'valid@example.com',
      phone: '123',
      localities: 'Vashi',
      reraId: '',
    }).ok,
    false
  );
  assert.equal(
    validateBrokerAccessRequest({
      fullName: 'Valid Name',
      agencyName: '',
      email: 'valid@example.com',
      phone: '9820011223',
      localities: 'Vashi',
      reraId: 'BAD@ID!',
    }).ok,
    false
  );
});

test('buildBrokerAccessEnquiryPayload creates Firestore-compatible enquiry and agency parses cleanly', () => {
  const payload = buildBrokerAccessEnquiryPayload({
    fullName: 'Karan Mehta',
    agencyName: 'Harbor Estates',
    email: 'karan@harbor.in',
    phone: '+91 98201 22334',
    localities: 'Seawoods, Belapur',
    reraId: 'A51700008899',
    notes: 'Commercial leasing advisor',
  });

  assert.equal(payload.purpose, 'Brokerage Registration');
  assert.equal(payload.source, 'Website');
  assert.equal(payload.propertyCode, 'A51700008899');
  assert.equal(payload.locality, 'Seawoods, Belapur');
  assert.ok(payload.message.length <= 1200);
  assert.equal(parseBrokerRequestAgency(payload.message), 'Harbor Estates');
  assert.equal(formatAccessRequestRef('enq-m9ab12-xyz987'), 'REQ-XYZ987');
});
