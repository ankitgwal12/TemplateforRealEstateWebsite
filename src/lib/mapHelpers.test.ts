import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFallbackLocalityQuery,
  buildGoogleMapsLink,
  buildPropertyPlaceQuery,
  extractLatLng,
  getPlacesRequestKey,
  isQuotaError,
} from './mapHelpers.ts';

const khargharSample = {
  id: 'prop-ae-khg-415',
  title: 'Sai World Empire Royal 3 BHK',
  society: 'Paradise Sai World Empire',
  sector: 'Sector 36, Kharghar',
  locality: 'Kharghar',
  city: 'Navi Mumbai',
  address: 'Paradise Sai World Empire, Sector 36, Kharghar, Navi Mumbai, Maharashtra 410210',
};

test('buildPropertyPlaceQuery prioritizes building name, sector, locality, and city', () => {
  const query = buildPropertyPlaceQuery(khargharSample);
  assert.equal(
    query,
    'Paradise Sai World Empire, Sector 36, Kharghar, Navi Mumbai, Maharashtra, India'
  );
});

test('buildFallbackLocalityQuery omits building name and deduplicates locality', () => {
  const fallback = buildFallbackLocalityQuery(khargharSample);
  assert.equal(fallback, 'Sector 36, Kharghar, Navi Mumbai, Maharashtra, India');
});

test('buildGoogleMapsLink prefers official googleMapsURI when resolved', () => {
  const url = buildGoogleMapsLink(khargharSample, {
    placeId: 'ChIJ_TEST_ID',
    googleMapsURI: 'https://maps.google.com/?cid=123456',
    location: { lat: 19.0, lng: 73.0 },
    source: 'building',
  });
  assert.equal(url, 'https://maps.google.com/?cid=123456');
});

test('buildGoogleMapsLink falls back to query URL with encoded placeId when URI missing', () => {
  const url = buildGoogleMapsLink(khargharSample, {
    placeId: 'ChIJ_TEST_ID',
    formattedAddress: 'Sector 36, Kharghar, Navi Mumbai',
    location: { lat: 19.0, lng: 73.0 },
    source: 'locality',
  });
  assert.equal(
    url,
    'https://www.google.com/maps/search/?api=1&query=Sector%2036%2C%20Kharghar%2C%20Navi%20Mumbai&query_place_id=ChIJ_TEST_ID'
  );
});

test('extractLatLng handles both literal objects and LatLng function accessors', () => {
  assert.deepEqual(extractLatLng({ lat: 19.05, lng: 73.07 }), { lat: 19.05, lng: 73.07 });
  assert.deepEqual(
    extractLatLng({ lat: () => 19.05, lng: () => 73.07 }),
    { lat: 19.05, lng: 73.07 }
  );
  assert.equal(extractLatLng(null), null);
  assert.equal(extractLatLng({ lat: Number.NaN, lng: 73.07 }), null);
});

test('getPlacesRequestKey is deterministic regardless of array order', () => {
  const a = khargharSample;
  const b = {
    id: 'prop-ae-vsh-104',
    title: 'Palm Beach Sea-View 3 BHK',
    society: 'Bayview Residences Phase II',
    sector: 'Sector 14, Palm Beach Road',
    locality: 'Vashi',
    city: 'Navi Mumbai',
  };
  assert.equal(getPlacesRequestKey([a, b]), getPlacesRequestKey([b, a]));
});

test('isQuotaError flags real quota signals without false positives', () => {
  assert.equal(isQuotaError({ status: 429 }), true);
  assert.equal(isQuotaError({ status: 'RESOURCE_EXHAUSTED' }), true);
  assert.equal(isQuotaError(new Error('OVER_QUERY_LIMIT reached')), true);
  assert.equal(isQuotaError('OverQuotaMapError'), true);
  assert.equal(isQuotaError(new Error('Zero results found')), false);
  assert.equal(isQuotaError({ status: 404, message: 'Not found' }), false);
});
