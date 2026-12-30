import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EMAIL_REGEX,
  getEnquiryConfirmationMessage,
  isRealPhone,
  isValidPhoneNumber,
  mapCanonicalPropertyPurpose,
} from './enquiryHelpers';

test('isValidPhoneNumber enforces real 8-15 digit phone numbers', () => {
  assert.equal(isValidPhoneNumber('+91 98200 11223'), true);
  assert.equal(isValidPhoneNumber('9820011223'), true);
  assert.equal(isValidPhoneNumber('--------'), false);
  assert.equal(isValidPhoneNumber('12345'), false);
  assert.equal(isValidPhoneNumber('1234567890123456'), false);
});

test('isRealPhone rejects newsletter placeholders and dummy zero numbers', () => {
  assert.equal(isRealPhone('Not provided'), false);
  assert.equal(isRealPhone('+91 00000 00000'), false);
  assert.equal(isRealPhone(''), false);
  assert.equal(isRealPhone('+91 98200 11223'), true);
});

test('mapCanonicalPropertyPurpose maps pg, rent, commercial, and buy accurately', () => {
  assert.equal(mapCanonicalPropertyPurpose('pg'), 'PG');
  assert.equal(mapCanonicalPropertyPurpose('Rental / Co-Living'), 'PG');
  assert.equal(mapCanonicalPropertyPurpose('rent'), 'Rent');
  assert.equal(mapCanonicalPropertyPurpose('Rent / Lease a Home'), 'Rent');
  assert.equal(mapCanonicalPropertyPurpose('commercial'), 'Commercial');
  assert.equal(mapCanonicalPropertyPurpose('Commercial Office Suite'), 'Commercial');
  assert.equal(mapCanonicalPropertyPurpose('buy'), 'Buy');
  assert.equal(mapCanonicalPropertyPurpose('3 BHK Residence'), 'Buy');
});

test('getEnquiryConfirmationMessage returns distinct intent-matched messages', () => {
  assert.match(getEnquiryConfirmationMessage('Newsletter'), /subscribed/i);
  assert.match(getEnquiryConfirmationMessage('List Property'), /mandate/i);
  assert.match(getEnquiryConfirmationMessage('Private Consultation'), /consultation/i);
  assert.match(getEnquiryConfirmationMessage('Brokerage Registration'), /principal broker/i);
  assert.match(getEnquiryConfirmationMessage('Buy'), /15 minutes/i);
});

test('EMAIL_REGEX validates standard email formats cleanly', () => {
  assert.equal(EMAIL_REGEX.test('buyer@aurelia.in'), true);
  assert.equal(EMAIL_REGEX.test('bad@'), false);
  assert.equal(EMAIL_REGEX.test('no-at.com'), false);
  assert.equal(EMAIL_REGEX.test('space user@domain.com'), false);
});
