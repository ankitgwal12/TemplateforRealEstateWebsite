import test from 'node:test';
import assert from 'node:assert/strict';
import {
  camelToSnakeKey,
  mapAgentFromDb,
  mapPropertyFromDb,
  mapPropertyToDb,
  mapSettingsFromDb,
  mapSettingsToDb,
  snakeToCamelKey,
  toCamelCaseRecord,
  toSnakeCaseRow,
} from './supabaseMappers.ts';

test('camelToSnakeKey and snakeToCamelKey handle standard fields and overrides', () => {
  assert.equal(camelToSnakeKey('pricePerSqFt'), 'price_per_sq_ft');
  assert.equal(snakeToCamelKey('price_per_sq_ft'), 'pricePerSqFt');
  assert.equal(camelToSnakeKey('superBuiltUpArea'), 'super_built_up_area');
  assert.equal(snakeToCamelKey('super_built_up_area'), 'superBuiltUpArea');
  assert.equal(camelToSnakeKey('mahareraId'), 'maharera_id');
  assert.equal(snakeToCamelKey('maharera_id'), 'mahareraId');
});

test('toSnakeCaseRow omits undefined values and explicit omitKeys while keeping falsy values', () => {
  const row = toSnakeCaseRow(
    {
      title: 'Sea-View 3 BHK',
      isFeatured: false,
      bedrooms: 0,
      description: '',
      optionalNote: undefined,
      createdAt: 'ignore-me',
    },
    { omitKeys: ['createdAt'] }
  );

  assert.deepEqual(row, {
    title: 'Sea-View 3 BHK',
    is_featured: false,
    bedrooms: 0,
    description: '',
  });
});

test('mapPropertyToDb and mapPropertyFromDb round-trip cleanly with numeric/array defaults', () => {
  const dbRow = mapPropertyToDb({
    id: 'prop-1',
    code: 'AE-KHG-415',
    title: 'Paradise Sai World Empire',
    priceNumeric: 24500000,
    pricePerSqFt: '₹18,200 / sq. ft.',
    isFeatured: true,
    isVerified: true,
    galleryUrls: ['https://example.com/1.jpg', 'https://example.com/2.jpg'],
    amenities: ['Pool', 'Gym'],
    createdAt: '2026-01-01',
    updatedAt: '2026-01-02',
  });

  assert.equal('created_at' in dbRow, false);
  assert.equal(dbRow.price_per_sq_ft, '₹18,200 / sq. ft.');
  assert.equal(dbRow.price_numeric, 24500000);

  const hydrated = mapPropertyFromDb({
    ...dbRow,
    price_numeric: '24500000',
    gallery_urls: null,
    amenities: null,
  });

  assert.equal(hydrated.priceNumeric, 24500000);
  assert.equal(hydrated.pricePerSqFt, '₹18,200 / sq. ft.');
  assert.deepEqual(hydrated.galleryUrls, []);
  assert.deepEqual(hydrated.amenities, []);
});

test('mapSettingsToDb pins id to brand and mapSettingsFromDb strips id', () => {
  const dbRow = mapSettingsToDb({
    companyName: 'Aurelia Estates',
    mahareraId: 'A51700001021',
    sectionsEnabled: {
      categories: true,
      featured: true,
      localities: true,
      listProperty: true,
      testimonials: true,
    },
    updatedAt: 'ignored',
  });

  assert.equal(dbRow.id, 'brand');
  assert.equal(dbRow.maharera_id, 'A51700001021');
  assert.equal('updated_at' in dbRow, false);

  const record = mapSettingsFromDb(dbRow);
  assert.equal('id' in record, false);
  assert.equal(record.companyName, 'Aurelia Estates');
  assert.equal(record.mahareraId, 'A51700001021');
});

test('toCamelCaseRecord skips null columns and mapAgentFromDb normalizes numeric fields', () => {
  const obj = toCamelCaseRecord<{ name: string; notes?: string }>({
    name: 'Rohan',
    notes: null,
  });
  assert.deepEqual(obj, { name: 'Rohan' });

  const agent = mapAgentFromDb({
    id: 'ag-1',
    name: 'Rohan Kulkarni',
    active_leads: '4',
    deals_count: '12',
    avg_sla_minutes: '15',
    routing_active: 1,
  });
  assert.equal(agent.activeLeads, 4);
  assert.equal(agent.dealsCount, 12);
  assert.equal(agent.avgSlaMinutes, 15);
  assert.equal(agent.routingActive, true);
});
