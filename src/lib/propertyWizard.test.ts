import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCarpetEfficiency,
  computePricePerSqFtDisplay,
  computeStepCompletion,
  getPublishReadinessIssues,
  validateCustomImageUrl,
  type PropertyWizardState,
} from './propertyWizard.ts';

const SAMPLE_STATE: PropertyWizardState = {
  purpose: 'buy',
  category: 'Residential Apartment',
  title: 'Emerald Bay Sea-View 3 BHK',
  configuration: '3 BHK',
  city: 'Navi Mumbai',
  locality: 'Vashi',
  sector: 'Sector 14',
  society: 'Bayview Residences',
  carpetArea: 1200,
  superBuiltUpArea: 1600,
  bedrooms: 3,
  bathrooms: 3,
  priceNumeric: 24000000,
  reraId: 'P51700028491',
  description: 'Corner residence overlooking Palm Beach Road.',
  galleryUrls: ['https://example.com/1.jpg', 'https://example.com/2.jpg', 'https://example.com/3.jpg'],
  amenities: ['Power Backup'],
  code: 'AE-VAS-101',
  slug: 'emerald-bay-sea-view-3-bhk',
};

test('validateCustomImageUrl accepts http/https URLs and rejects invalid inputs', () => {
  assert.equal(validateCustomImageUrl('https://cdn.example.com/room.jpg'), true);
  assert.equal(validateCustomImageUrl('http://cdn.example.com/room.png'), true);
  assert.equal(validateCustomImageUrl('javascript:alert(1)'), false);
  assert.equal(validateCustomImageUrl('not-a-url'), false);
  assert.equal(validateCustomImageUrl('   '), false);
});

test('computePricePerSqFtDisplay formats sale and rental rates cleanly', () => {
  assert.equal(computePricePerSqFtDisplay(24000000, 1200, 'buy'), '₹20,000 / sq. ft.');
  assert.equal(computePricePerSqFtDisplay(60000, 1000, 'rent'), '₹60 / sq. ft. / mo');
  assert.equal(computePricePerSqFtDisplay(0, 1200, 'buy'), '—');
  assert.equal(computePricePerSqFtDisplay(24000000, 0, 'buy'), '—');
});

test('computeCarpetEfficiency returns accurate percentage and null when invalid', () => {
  assert.equal(computeCarpetEfficiency(1200, 1600), 75);
  assert.equal(computeCarpetEfficiency(1800, 1600), null);
  assert.equal(computeCarpetEfficiency(0, 1600), null);
});

test('computeStepCompletion reports honest completion per step', () => {
  const full = computeStepCompletion(SAMPLE_STATE);
  assert.equal(full.length, 7);
  assert.equal(full.every((s) => s.complete), true);

  const partial = computeStepCompletion({
    ...SAMPLE_STATE,
    title: '',
    galleryUrls: ['https://example.com/1.jpg'],
    amenities: [],
  });
  assert.equal(partial[0].complete, false);
  assert.equal(partial[4].complete, false);
  assert.equal(partial[5].complete, false);
  assert.equal(partial[1].complete, true);
});

test('getPublishReadinessIssues detects blocking errors and non-blocking warnings', () => {
  assert.equal(getPublishReadinessIssues(SAMPLE_STATE).length, 0);

  const issues = getPublishReadinessIssues({
    ...SAMPLE_STATE,
    title: '',
    society: '',
    carpetArea: 1800,
    superBuiltUpArea: 1500,
    galleryUrls: ['https://example.com/1.jpg'],
  });
  assert.ok(issues.some((i) => i.id === 'missing-title' && i.severity === 'error'));
  assert.ok(issues.some((i) => i.id === 'missing-society' && i.severity === 'warning'));
  assert.ok(issues.some((i) => i.id === 'carpet-exceeds-builtup' && i.severity === 'warning'));
  assert.ok(issues.some((i) => i.id === 'few-photos' && i.severity === 'warning'));
});
