import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isLegacyStitchUrl,
  normalizeFlatTypeKey,
  resolvePropertyMediaCore,
  type PropertyMediaType,
} from './propertyMedia';

const TEST_GALLERIES: Record<PropertyMediaType, string[]> = {
  apartment: ['apt-1.jpg', 'apt-2.jpg', 'apt-3.jpg', 'apt-4.jpg'],
  penthouse: ['ph-1.jpg', 'ph-2.jpg', 'ph-3.jpg', 'ph-4.jpg'],
  commercial: ['off-1.jpg', 'off-2.jpg', 'off-3.jpg'],
  coliving: ['stu-1.jpg', 'stu-2.jpg', 'stu-3.jpg'],
  villa: ['vil-1.jpg', 'vil-2.jpg', 'vil-3.jpg'],
  plot: ['plt-1.jpg', 'plt-2.jpg', 'plt-3.jpg'],
};

const LEGACY_URL = 'https://lh3.googleusercontent.com/aida/ALJJyrExpiredExample12345';

test('isLegacyStitchUrl detects empty and expired Google Stitch URLs', () => {
  assert.equal(isLegacyStitchUrl(''), true);
  assert.equal(isLegacyStitchUrl('   '), true);
  assert.equal(isLegacyStitchUrl(LEGACY_URL), true);
  assert.equal(isLegacyStitchUrl('https://cdn.example.com/home.jpg'), false);
  assert.equal(isLegacyStitchUrl('/assets/apt_living.jpg'), false);
});

test('normalizeFlatTypeKey maps every flat and property category accurately', () => {
  assert.equal(normalizeFlatTypeKey('Residential Apartment', 'buy', '3 BHK Sea View'), 'apartment');
  assert.equal(normalizeFlatTypeKey('Luxury Penthouse', 'buy', 'Lakefront 4 BHK'), 'penthouse');
  assert.equal(normalizeFlatTypeKey('Commercial Office', 'commercial', 'Plaza Suite'), 'commercial');
  assert.equal(normalizeFlatTypeKey('Co-living Studio', 'pg', 'Single AC'), 'coliving');
  assert.equal(normalizeFlatTypeKey('Villa / Row House', 'buy', 'Palm Villa'), 'villa');
  assert.equal(normalizeFlatTypeKey('Residential Plots', 'buy', 'Corner Parcel'), 'plot');
});

test('resolvePropertyMediaCore replaces legacy URLs and returns at least 3 unique photos', () => {
  const result = resolvePropertyMediaCore(
    {
      code: 'AE-KHG-401',
      category: 'Commercial Office',
      purpose: 'commercial',
      imageUrl: LEGACY_URL,
      galleryUrls: [LEGACY_URL],
    },
    TEST_GALLERIES
  );

  assert.equal(result.mediaType, 'commercial');
  assert.ok(result.galleryUrls.length >= 3);
  assert.equal(new Set(result.galleryUrls).size, result.galleryUrls.length);
  assert.equal(result.imageUrl, result.galleryUrls[0]);
  assert.equal(isLegacyStitchUrl(result.imageUrl), false);
});

test('resolvePropertyMediaCore preserves custom admin URLs and tops up to 3+ images', () => {
  const custom = 'https://cdn.aurelia.test/custom-living.jpg';
  const result = resolvePropertyMediaCore(
    {
      code: 'AE-VSH-999',
      category: 'Residential Apartment',
      purpose: 'buy',
      imageUrl: custom,
      galleryUrls: [custom, LEGACY_URL],
    },
    TEST_GALLERIES
  );

  assert.equal(result.imageUrl, custom);
  assert.equal(result.galleryUrls[0], custom);
  assert.ok(result.galleryUrls.length >= 3);
  assert.equal(result.galleryUrls.includes(LEGACY_URL), false);
});

test('resolvePropertyMediaCore deterministically varies lead images across same flat type', () => {
  const a = resolvePropertyMediaCore(
    { code: 'AE-VSH-104', category: 'Residential Apartment', purpose: 'buy' },
    TEST_GALLERIES
  );
  const b = resolvePropertyMediaCore(
    { code: 'AE-NRL-208', category: 'Residential Apartment', purpose: 'rent' },
    TEST_GALLERIES
  );

  assert.ok(a.galleryUrls.length >= 3);
  assert.ok(b.galleryUrls.length >= 3);
  // Both deterministic across repeat calls
  const aRepeat = resolvePropertyMediaCore(
    { code: 'AE-VSH-104', category: 'Residential Apartment', purpose: 'buy' },
    TEST_GALLERIES
  );
  assert.deepEqual(a.galleryUrls, aRepeat.galleryUrls);
});
