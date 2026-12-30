import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeWhatsAppPhone,
  buildWhatsAppUrl,
  resolveCallablePhone,
  buildTelHref,
  buildPropertyWhatsAppMessage,
  buildContactWhatsAppMessage,
} from './whatsappHelpers.ts';
import { formatWhatsAppUrl } from './utils.ts';

describe('normalizeWhatsAppPhone', () => {
  it('returns empty string for null, undefined, empty, and placeholders', () => {
    assert.equal(normalizeWhatsAppPhone(null), '');
    assert.equal(normalizeWhatsAppPhone(undefined), '');
    assert.equal(normalizeWhatsAppPhone(''), '');
    assert.equal(normalizeWhatsAppPhone('   '), '');
    assert.equal(normalizeWhatsAppPhone('Not provided'), '');
    assert.equal(normalizeWhatsAppPhone('0000000000'), '');
    assert.equal(normalizeWhatsAppPhone('+91 00000 00000'), '');
  });

  it('rejects too-short and too-long numbers', () => {
    assert.equal(normalizeWhatsAppPhone('12345'), '');
    assert.equal(normalizeWhatsAppPhone('1234567'), '');
    assert.equal(normalizeWhatsAppPhone('1234567890123456'), '');
  });

  it('normalizes 10-digit Indian numbers by prepending 91', () => {
    assert.equal(normalizeWhatsAppPhone('9820011223'), '919820011223');
    assert.equal(normalizeWhatsAppPhone('98200 11223'), '919820011223');
    assert.equal(normalizeWhatsAppPhone('98200-11223'), '919820011223');
  });

  it('converts 11-digit trunk leading-0 Indian numbers to 91 prefix', () => {
    assert.equal(normalizeWhatsAppPhone('09820011223'), '919820011223');
    assert.equal(normalizeWhatsAppPhone('0 98200 11223'), '919820011223');
  });

  it('strips 00 international exit code and preserves international country codes', () => {
    assert.equal(normalizeWhatsAppPhone('00919820011223'), '919820011223');
    assert.equal(normalizeWhatsAppPhone('+91 98200 11223'), '919820011223');
    assert.equal(normalizeWhatsAppPhone('+1 (415) 555-2671'), '14155552671');
    assert.equal(normalizeWhatsAppPhone('+44 7911 123456'), '447911123456');
  });
});

describe('buildWhatsAppUrl', () => {
  it('builds encoded wa.me URL with normalized phone and message', () => {
    const url = buildWhatsAppUrl('+91 98200 11223', 'Hello & welcome\nLine 2');
    assert.equal(
      url,
      `https://wa.me/919820011223?text=${encodeURIComponent('Hello & welcome\nLine 2')}`
    );
  });

  it('returns empty string when phone is invalid and no fallback is provided', () => {
    assert.equal(buildWhatsAppUrl('Not provided', 'Hi'), '');
    assert.equal(buildWhatsAppUrl(null, 'Hi'), '');
    assert.equal(buildWhatsAppUrl('0000000000', 'Hi'), '');
  });

  it('uses valid fallbackPhone when primary phone is missing or invalid', () => {
    const url = buildWhatsAppUrl('Not provided', 'Test', '09811223344');
    assert.equal(url, 'https://wa.me/919811223344?text=Test');
  });

  it('returns empty string when both primary and fallback are invalid', () => {
    assert.equal(buildWhatsAppUrl('', 'Hi', '0000000000'), '');
  });
});

describe('formatWhatsAppUrl', () => {
  it('handles null, undefined, and leading-0 numbers safely', () => {
    assert.equal(formatWhatsAppUrl('09820099887', 'Hi'), 'https://wa.me/919820099887?text=Hi');
    assert.equal(
      formatWhatsAppUrl(null, 'Hi', '+91 98111 22334'),
      'https://wa.me/919811122334?text=Hi'
    );
    assert.equal(formatWhatsAppUrl(undefined, 'Hi'), 'https://wa.me/919820011223?text=Hi');
  });
});

describe('resolveCallablePhone & buildTelHref', () => {
  it('picks first valid real phone and skips placeholders', () => {
    assert.equal(resolveCallablePhone('Not provided', '+91 98200 11223'), '+91 98200 11223');
    assert.equal(resolveCallablePhone('0000000000', '9820011223'), '9820011223');
    assert.equal(resolveCallablePhone('  +91 98111 00001  ', '9820011223'), '+91 98111 00001');
    assert.equal(resolveCallablePhone('Not provided', '0000000000'), '');
  });

  it('formats tel: href cleanly and rejects invalid numbers', () => {
    assert.equal(buildTelHref('+91 98200-11223'), 'tel:+919820011223');
    assert.equal(buildTelHref('098200 11223'), 'tel:09820011223');
    assert.equal(buildTelHref('Not provided'), '');
    assert.equal(buildTelHref('0000000000'), '');
    assert.equal(buildTelHref(null), '');
  });
});

describe('buildPropertyWhatsAppMessage', () => {
  it('includes property metadata, purpose label, visitor details, and note', () => {
    const msg = buildPropertyWhatsAppMessage({
      companyName: 'Aurelia Estates',
      title: 'Sea View Sky Villa',
      code: 'AE-VSH-104',
      locality: 'Worli',
      priceDisplay: '₹18.50 Cr',
      purpose: 'buy',
      configuration: '4 BHK',
      name: 'Riya Mehta',
      phone: '+91 98200 11223',
      message: 'Prefer Sunday morning tour',
    });

    assert.match(msg, /Aurelia Estates/);
    assert.match(msg, /Sea View Sky Villa/);
    assert.match(msg, /AE-VSH-104/);
    assert.match(msg, /Worli/);
    assert.match(msg, /₹18\.50 Cr/);
    assert.match(msg, /Purpose: Purchase/);
    assert.match(msg, /Config: 4 BHK/);
    assert.match(msg, /Name: Riya Mehta/);
    assert.match(msg, /Phone: \+91 98200 11223/);
    assert.match(msg, /Note: Prefer Sunday morning tour/);
  });

  it('maps rental, pg, and commercial purpose labels and omits invalid phone', () => {
    const rentMsg = buildPropertyWhatsAppMessage({
      companyName: 'Aurelia Estates',
      title: 'Bandra Terrace Loft',
      code: 'AE-BND-201',
      locality: 'Bandra West',
      priceDisplay: '₹3.20 L/mo',
      purpose: 'rent',
      phone: 'Not provided',
    });
    assert.match(rentMsg, /Purpose: Rental/);
    assert.doesNotMatch(rentMsg, /Phone:/);

    const pgMsg = buildPropertyWhatsAppMessage({
      companyName: 'Aurelia Estates',
      title: 'Powai Studio',
      code: 'AE-PW-301',
      locality: 'Powai',
      priceDisplay: '₹45,000/mo',
      purpose: 'pg',
    });
    assert.match(pgMsg, /Purpose: PG \/ Co-living/);

    const commMsg = buildPropertyWhatsAppMessage({
      companyName: 'Aurelia Estates',
      title: 'BKC Glass Floorplate',
      code: 'AE-BKC-401',
      locality: 'BKC',
      priceDisplay: '₹28.00 Cr',
      purpose: 'commercial',
    });
    assert.match(commMsg, /Purpose: Commercial/);
  });
});

describe('buildContactWhatsAppMessage', () => {
  it('carries all enquiry, listing, and visit consultation fields', () => {
    const visitMsg = buildContactWhatsAppMessage({
      companyName: 'Aurelia Estates',
      mode: 'visit',
      name: 'Kabir Sharma',
      phone: '9820011223',
      propertyType: 'Luxury Villa',
      locality: 'Juhu',
      budget: '₹15 Cr - ₹25 Cr',
      tourFormat: 'In-Person Tour',
      preferredDate: '2026-12-31',
      message: 'Looking for sea-facing options',
    });

    assert.match(visitMsg, /schedule a private consultation/);
    assert.match(visitMsg, /Name: Kabir Sharma/);
    assert.match(visitMsg, /Phone: 9820011223/);
    assert.match(visitMsg, /Type: Luxury Villa/);
    assert.match(visitMsg, /Locality: Juhu/);
    assert.match(visitMsg, /Budget: ₹15 Cr - ₹25 Cr/);
    assert.match(visitMsg, /Format: In-Person Tour/);
    assert.match(visitMsg, /Preferred Date: 2026-12-31/);
    assert.match(visitMsg, /Details: Looking for sea-facing options/);
  });

  it('omits tour-only fields for general enquiry and list modes', () => {
    const listMsg = buildContactWhatsAppMessage({
      companyName: 'Aurelia Estates',
      mode: 'list',
      propertyType: 'Penthouse',
      preferredDate: '2026-12-31',
      tourFormat: 'Video Walkthrough',
    });
    assert.match(listMsg, /list my property/);
    assert.match(listMsg, /Type: Penthouse/);
    assert.doesNotMatch(listMsg, /Format:/);
    assert.doesNotMatch(listMsg, /Preferred Date:/);

    const enqMsg = buildContactWhatsAppMessage({
      companyName: 'Aurelia Estates',
      mode: 'enquiry',
      locality: 'Malabar Hill',
    });
    assert.match(enqMsg, /enquire about a property/);
    assert.match(enqMsg, /Locality: Malabar Hill/);
  });
});
