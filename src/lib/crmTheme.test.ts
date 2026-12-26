import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AGENT_ROLE_TONE,
  CRM_CHART_COLORS,
  ENQUIRY_STATUS_TONE,
  INVITE_STATUS_TONE,
  LEAD_STAGE_TONE,
  LISTING_STATUS_TONE,
  LUX_PALETTE,
  TESTIMONIAL_STATUS_TONE,
  VISIT_STATUS_TONE,
  getPurposeTone,
  getSourceTone,
} from './crmTheme.ts';

const HEX_RE = /^#[0-9A-Fa-f]{6}$/;

function assertValidToneMap(name: string, map: Record<string, { label: string; text: string; bg: string; border: string; accent: string }>) {
  for (const [key, tone] of Object.entries(map)) {
    assert.ok(tone.label.length > 0, `${name}.${key} label missing`);
    assert.match(tone.text, HEX_RE, `${name}.${key}.text invalid hex`);
    assert.match(tone.bg, HEX_RE, `${name}.${key}.bg invalid hex`);
    assert.match(tone.border, HEX_RE, `${name}.${key}.border invalid hex`);
    assert.match(tone.accent, HEX_RE, `${name}.${key}.accent invalid hex`);
  }
}

test('all CRM status, stage, role, and invite tone maps define valid luxury hex colors', () => {
  assertValidToneMap('LEAD_STAGE_TONE', LEAD_STAGE_TONE);
  assertValidToneMap('ENQUIRY_STATUS_TONE', ENQUIRY_STATUS_TONE);
  assertValidToneMap('VISIT_STATUS_TONE', VISIT_STATUS_TONE);
  assertValidToneMap('LISTING_STATUS_TONE', LISTING_STATUS_TONE);
  assertValidToneMap('TESTIMONIAL_STATUS_TONE', TESTIMONIAL_STATUS_TONE);
  assertValidToneMap('INVITE_STATUS_TONE', INVITE_STATUS_TONE);
  assertValidToneMap('AGENT_ROLE_TONE', AGENT_ROLE_TONE);
  assert.equal(CRM_CHART_COLORS.primarySeries, LUX_PALETTE.obsidian);
  assert.equal(CRM_CHART_COLORS.accentSeries, LUX_PALETTE.gold);
});

test('source and purpose helpers resolve distinct tones for key real estate channels', () => {
  assert.equal(getSourceTone('WhatsApp').accent, '#216E4E');
  assert.equal(getSourceTone('Website').accent, '#171717');
  assert.equal(getSourceTone('Owner').accent, '#B99A68');
  assert.equal(getSourceTone('Instagram').accent, '#9E466A');
  assert.equal(getPurposeTone('Buy').accent, '#B99A68');
  assert.equal(getPurposeTone('Rent').accent, '#2B6E9B');
  assert.equal(getPurposeTone('PG').accent, '#5C549F');
  assert.equal(getPurposeTone('Commercial').accent, '#171717');
});
