import test from 'node:test';
import assert from 'node:assert/strict';
import { matchAmenityIconKey } from './amenityMatcher';

test('matchAmenityIconKey matches all 16 standard CRM amenities', () => {
  assert.equal(matchAmenityIconKey('Lift / High-Speed Elevators'), 'elevator');
  assert.equal(matchAmenityIconKey('24×7 Security'), 'security');
  assert.equal(matchAmenityIconKey('CCTV Surveillance'), 'cctv');
  assert.equal(matchAmenityIconKey('Power Backup'), 'power');
  assert.equal(matchAmenityIconKey('Covered Stilt Parking'), 'parking');
  assert.equal(matchAmenityIconKey('Fire Safety Systems'), 'fire');
  assert.equal(matchAmenityIconKey('Equipped Clubhouse Gym'), 'gym');
  assert.equal(matchAmenityIconKey('Infinity Podium Pool'), 'pool');
  assert.equal(matchAmenityIconKey('EV Charging Bays'), 'ev');
  assert.equal(matchAmenityIconKey('Landscaped Zen Garden'), 'garden');
  assert.equal(matchAmenityIconKey('Concierge Lobby'), 'concierge');
  assert.equal(matchAmenityIconKey('Private Sky Deck'), 'deck');
  assert.equal(matchAmenityIconKey("Children's Play Area"), 'play');
  assert.equal(matchAmenityIconKey('Private Screening Lounge'), 'lounge');
  assert.equal(matchAmenityIconKey('Rainwater Harvesting'), 'water');
  assert.equal(matchAmenityIconKey('Video Door Intercom'), 'intercom');
});

test('matchAmenityIconKey handles legacy and fuzzy synonyms accurately', () => {
  assert.equal(matchAmenityIconKey('Private Swimming Pool'), 'pool');
  assert.equal(matchAmenityIconKey('High-speed lift'), 'elevator');
  assert.equal(matchAmenityIconKey('Gated 3-tier security'), 'security');
  assert.equal(matchAmenityIconKey('EV Charger in Basement'), 'ev');
  assert.equal(matchAmenityIconKey('Video Door Phone'), 'intercom');
  assert.equal(matchAmenityIconKey('Mini Theatre'), 'lounge');
  assert.equal(matchAmenityIconKey('High-Speed Wi-Fi'), 'wifi');
  assert.equal(matchAmenityIconKey('Rooftop Sky Deck'), 'deck');
  assert.equal(matchAmenityIconKey('2 Covered Car Bays'), 'parking');
});

test('matchAmenityIconKey falls back safely for empty or unknown strings', () => {
  assert.equal(matchAmenityIconKey(''), 'default');
  assert.equal(matchAmenityIconKey('   '), 'default');
  assert.equal(matchAmenityIconKey('Private Helipad'), 'default');
});
