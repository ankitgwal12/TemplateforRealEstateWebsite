import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { EnquiryRecord, LeadRecord, PropertyRecord, SiteVisitRecord } from '../types';
import {
  mapEnquiryFromDb,
  mapEnquiryToDb,
  mapLeadFromDb,
  mapLeadToDb,
  mapSiteVisitFromDb,
  mapSiteVisitToDb,
} from './supabaseMappers.ts';
import {
  appendStageLogNote,
  canTransitionLeadStage,
  computePipelineMetrics,
  findMatchingEnquiry,
  findMatchingLead,
  findMatchingProperty,
  getPropertyStatusForConvertedLead,
  MAX_NOTES_LENGTH,
  normalizeLeadPurpose,
  parseStageHistory,
} from './pipelineCycle.ts';
import { buildWhatsAppUrl, buildPropertyWhatsAppMessage } from './whatsappHelpers.ts';
import { ENQUIRY_FIELD_LIMITS, isRealPhone } from './enquiryHelpers.ts';

const VALID_ENQUIRY_SOURCES = ['Website', 'WhatsApp', 'Owner', 'Phone', 'Referral', 'Instagram'];
const VALID_ENQUIRY_STATUSES = ['New', 'Contacted', 'Visit Scheduled', 'Converted', 'Closed'];
const VALID_LEAD_PURPOSES = ['Buy', 'Rent', 'PG', 'Commercial'];
const VALID_LEAD_STAGES = [
  'New',
  'Contacted',
  'Qualified',
  'Site Visit',
  'Negotiation',
  'Converted',
  'Lost',
];

const SAMPLE_PROPERTIES: PropertyRecord[] = [
  {
    id: 'prop-ae-vsh-104',
    code: 'AE-VSH-104',
    slug: 'sea-view-sky-villa',
    title: 'Sea View Sky Villa',
    purpose: 'buy',
    category: 'Residential',
    listingType: 'Resale',
    locality: 'Worli',
    sector: 'Sea Face',
    city: 'Mumbai',
    society: 'Aurelia One',
    address: 'Worli Sea Face',
    configuration: '4 BHK',
    bedrooms: 4,
    bathrooms: 5,
    carpetArea: 3600,
    superBuiltUpArea: 4800,
    priceDisplay: '₹18.50 Cr',
    priceNumeric: 185000000,
    maintenanceMonthly: '₹42,000',
    pricePerSqFt: '₹51,389 / sq.ft',
    floorInfo: '38 / 45',
    facing: 'West',
    furnishing: 'Semi-Furnished',
    ownership: 'Freehold',
    propertyAge: '2 Years',
    possession: 'Ready to Move',
    parking: '3 Covered',
    reraId: 'P51900012345',
    ocStatus: 'OC Received',
    status: 'Published',
    isFeatured: true,
    isVerified: true,
    imageUrl: 'https://example.com/villa.jpg',
    galleryUrls: [],
    description: 'Luxury sea-facing villa.',
    amenities: ['Sea View'],
    views: 120,
    enquiriesCount: 4,
    visitsCount: 1,
    createdBy: 'admin-1',
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 'prop-ae-bnd-202',
    code: 'AE-BND-202',
    slug: 'pali-hill-garden-loft',
    title: 'Pali Hill Garden Loft',
    purpose: 'rent',
    category: 'Residential',
    listingType: 'Resale',
    locality: 'Bandra West',
    sector: 'Pali Hill',
    city: 'Mumbai',
    society: 'Hillcrest',
    address: 'Pali Hill',
    configuration: '3 BHK',
    bedrooms: 3,
    bathrooms: 3,
    carpetArea: 2100,
    superBuiltUpArea: 2600,
    priceDisplay: '₹3.20 L/mo',
    priceNumeric: 320000,
    maintenanceMonthly: '₹18,000',
    pricePerSqFt: '₹152 / sq.ft',
    floorInfo: '4 / 8',
    facing: 'East',
    furnishing: 'Fully Furnished',
    ownership: 'Freehold',
    propertyAge: '5 Years',
    possession: 'Ready to Move',
    parking: '2 Covered',
    reraId: 'P51800054321',
    ocStatus: 'OC Received',
    status: 'Published',
    isFeatured: false,
    isVerified: true,
    imageUrl: 'https://example.com/loft.jpg',
    galleryUrls: [],
    description: 'Quiet Pali Hill residence.',
    amenities: ['Garden'],
    views: 80,
    enquiriesCount: 2,
    visitsCount: 0,
    createdBy: 'admin-1',
    createdAt: '2026-12-02T10:00:00.000Z',
    updatedAt: '2026-12-02T10:00:00.000Z',
  },
];

describe('WhatsApp enquiry -> Supabase schema round-trip', () => {
  it('validates WhatsApp enquiry constraints and preserves source on round-trip', () => {
    const enquiry: EnquiryRecord = {
      id: 'enq-wa-1',
      name: 'Riya Mehta',
      phone: '+91 98200 11223',
      email: 'Riya.Mehta@Example.com',
      purpose: 'Buy',
      source: 'WhatsApp',
      propertyId: 'prop-ae-vsh-104',
      propertyCode: 'AE-VSH-104',
      propertyTitle: 'Sea View Sky Villa',
      locality: 'Worli',
      budget: '₹18.50 Cr',
      message: 'Interested in Sunday viewing via WhatsApp.',
      status: 'New',
      createdAt: '2026-12-30T08:00:00.000Z',
    };

    const dbRow = mapEnquiryToDb(enquiry);
    assert.ok(VALID_ENQUIRY_SOURCES.includes(String(dbRow.source)));
    assert.ok(VALID_ENQUIRY_STATUSES.includes(String(dbRow.status)));
    assert.ok(String(dbRow.phone).length >= 6 && String(dbRow.phone).length <= 40);
    assert.ok(String(dbRow.message).length <= ENQUIRY_FIELD_LIMITS.message);
    assert.equal(dbRow.property_code, 'AE-VSH-104');
    assert.equal('created_at' in dbRow, false);

    const restored = mapEnquiryFromDb({
      ...dbRow,
      created_at: '2026-12-30T08:00:00.000Z',
    });
    assert.equal(restored.source, 'WhatsApp');
    assert.equal(restored.propertyId, 'prop-ae-vsh-104');
    assert.equal(restored.propertyCode, 'AE-VSH-104');
    assert.equal(isRealPhone(restored.phone), true);

    const waMsg = buildPropertyWhatsAppMessage({
      companyName: 'Aurelia Estates',
      title: restored.propertyTitle,
      code: restored.propertyCode || '',
      locality: restored.locality || '',
      priceDisplay: restored.budget || '',
      name: restored.name,
      phone: restored.phone,
      message: restored.message,
    });
    const waUrl = buildWhatsAppUrl(restored.phone, waMsg);
    assert.ok(waUrl.startsWith('https://wa.me/919820011223?text='));
  });
});

describe('Cross-entity matching across phone formats, email, and property tags', () => {
  const leads: LeadRecord[] = [
    {
      id: 'lead-1',
      name: 'Riya Mehta',
      phone: '09820011223',
      email: 'riya.mehta@example.com',
      purpose: 'Buy',
      configuration: '4 BHK',
      source: 'WhatsApp',
      budget: '₹18.50 Cr',
      locality: 'Worli',
      stage: 'New',
      agentName: 'Arjun Verma',
      notes: 'Enquired about [AE-VSH-104]',
      nextFollowUp: 'Today, 4 PM',
      createdBy: 'admin-1',
      createdAt: '2026-12-30T08:05:00.000Z',
    },
  ];

  const enquiries: EnquiryRecord[] = [
    {
      id: 'enq-1',
      name: 'Riya Mehta',
      phone: '+91 98200 11223',
      email: 'RIYA.MEHTA@example.com',
      purpose: 'Buy',
      source: 'WhatsApp',
      propertyId: 'prop-ae-vsh-104',
      propertyCode: 'AE-VSH-104',
      propertyTitle: 'Sea View Sky Villa',
      locality: 'Worli',
      message: 'WhatsApp inquiry',
      status: 'New',
      createdAt: '2026-12-30T08:00:00.000Z',
    },
  ];

  it('matches leads and enquiries across +91, leading-0, and bare 10-digit phones', () => {
    assert.equal(findMatchingLead(leads, { phone: '+91 98200-11223' })?.id, 'lead-1');
    assert.equal(findMatchingLead(leads, { phone: '9820011223' })?.id, 'lead-1');
    assert.equal(findMatchingEnquiry(enquiries, { phone: '09820011223' })?.id, 'enq-1');
  });

  it('falls back to case-insensitive email and normalized name when phone is missing', () => {
    assert.equal(findMatchingLead(leads, { email: '  RIYA.MEHTA@EXAMPLE.COM  ' })?.id, 'lead-1');
    assert.equal(findMatchingLead(leads, { name: '  riya   mehta ' })?.id, 'lead-1');
    assert.equal(findMatchingEnquiry(enquiries, { email: 'riya.mehta@example.com' })?.id, 'enq-1');
  });

  it('resolves properties via id, code, title, or [AE-...] note tag', () => {
    assert.equal(findMatchingProperty(SAMPLE_PROPERTIES, { propertyId: 'prop-ae-vsh-104' })?.code, 'AE-VSH-104');
    assert.equal(findMatchingProperty(SAMPLE_PROPERTIES, { propertyCode: 'ae-bnd-202' })?.id, 'prop-ae-bnd-202');
    assert.equal(findMatchingProperty(SAMPLE_PROPERTIES, { propertyTitle: 'pali hill garden loft' })?.id, 'prop-ae-bnd-202');
    assert.equal(findMatchingProperty(SAMPLE_PROPERTIES, { notes: 'Client asked for [AE-VSH-104] tour' })?.id, 'prop-ae-vsh-104');
  });
});

describe('Full pipeline lifecycle & DB mapper integration', () => {
  it('supports forward progression, deal conversion, reopen, and lost revival while clamping notes <= 1500', () => {
    const lifecycle: LeadRecord['stage'][] = [
      'New',
      'Contacted',
      'Qualified',
      'Site Visit',
      'Negotiation',
      'Converted',
      'Negotiation',
      'Lost',
      'Contacted',
    ];

    let notes = '';
    for (let i = 0; i < lifecycle.length - 1; i++) {
      const from = lifecycle[i];
      const to = lifecycle[i + 1];
      assert.equal(canTransitionLeadStage(from, to), true, `Expected ${from} -> ${to} allowed`);
      notes = appendStageLogNote(notes, from, to, 'Arjun Verma', `Step ${i + 1}`, '30 Dec');
      assert.ok(notes.length <= MAX_NOTES_LENGTH);
    }

    const history = parseStageHistory(notes);
    assert.equal(history.length, lifecycle.length - 1);
    assert.match(history[0].summary, /Lost → Contacted/);

    // Verify long history is strictly clamped <= 1500 chars
    let hugeNotes = notes;
    for (let i = 0; i < 40; i++) {
      hugeNotes = appendStageLogNote(
        hugeNotes,
        'Contacted',
        'Qualified',
        'Advisor Name Long',
        'Detailed buyer requirement discussion and WhatsApp brochure follow-up note',
        '30 Dec'
      );
    }
    assert.ok(hugeNotes.length <= MAX_NOTES_LENGTH);

    // Property status mapping on Converted
    assert.equal(getPropertyStatusForConvertedLead('Buy'), 'Sold');
    assert.equal(getPropertyStatusForConvertedLead('Commercial'), 'Sold');
    assert.equal(getPropertyStatusForConvertedLead('Rent'), 'Rented');
    assert.equal(getPropertyStatusForConvertedLead('PG'), 'Rented');

    assert.equal(normalizeLeadPurpose('Lease / Rent'), 'Rent');
    assert.equal(normalizeLeadPurpose('Co-living PG'), 'PG');
    assert.equal(normalizeLeadPurpose('Commercial Office'), 'Commercial');
    assert.equal(normalizeLeadPurpose('Buy Villa'), 'Buy');
  });

  it('round-trips leads and site visits through Supabase mappers respecting schema enums', () => {
    const lead: LeadRecord = {
      id: 'lead-wa-10',
      name: 'Kabir Sharma',
      phone: '9820011223',
      email: 'kabir@example.com',
      purpose: 'Rent',
      configuration: '3 BHK',
      source: 'WhatsApp',
      budget: '₹3.20 L/mo',
      locality: 'Bandra West',
      stage: 'Site Visit',
      agentName: 'Meera Nair',
      notes: '[30 Dec] New → Site Visit (Meera Nair)',
      nextFollowUp: 'Tomorrow, 11 AM',
      createdBy: 'admin-1',
      createdAt: '2026-12-30T08:10:00.000Z',
    };

    const leadRow = mapLeadToDb(lead);
    assert.ok(VALID_LEAD_PURPOSES.includes(String(leadRow.purpose)));
    assert.ok(VALID_LEAD_STAGES.includes(String(leadRow.stage)));
    assert.equal(leadRow.next_follow_up, 'Tomorrow, 11 AM');
    assert.equal(leadRow.agent_name, 'Meera Nair');
    const restoredLead = mapLeadFromDb(leadRow);
    assert.equal(restoredLead.source, 'WhatsApp');
    assert.equal(restoredLead.nextFollowUp, 'Tomorrow, 11 AM');

    const visit: SiteVisitRecord = {
      id: 'visit-wa-10',
      propertyId: 'prop-ae-bnd-202',
      propertyTitle: 'Pali Hill Garden Loft',
      locality: 'Bandra West',
      prospectName: 'Kabir Sharma',
      prospectPhone: '9820011223',
      agentName: 'Meera Nair',
      dateLabel: '31 Dec 2026',
      timeSlot: '11:00 AM',
      tourType: 'In-Person Tour',
      status: 'Confirmed',
      createdBy: 'admin-1',
      createdAt: '2026-12-30T08:15:00.000Z',
    };

    const visitRow = mapSiteVisitToDb(visit);
    assert.equal(visitRow.prospect_phone, '9820011223');
    assert.equal(visitRow.tour_type, 'In-Person Tour');
    assert.equal(visitRow.date_label, '31 Dec 2026');
    const restoredVisit = mapSiteVisitFromDb(visitRow);
    assert.equal(restoredVisit.propertyTitle, 'Pali Hill Garden Loft');
    assert.equal(restoredVisit.status, 'Confirmed');
  });

  it('computes accurate pipeline metrics and supports normalized WhatsApp source filtering', () => {
    const metrics = computePipelineMetrics(
      [{ status: 'New' }, { status: 'Contacted' }, { status: 'Converted' }],
      [
        { stage: 'New' },
        { stage: 'Negotiation' },
        { stage: 'Converted' },
        { stage: 'Lost' },
      ],
      [{ status: 'Pending' }, { status: 'Confirmed' }, { status: 'Completed' }],
      [{ status: 'Published' }, { status: 'Under Negotiation' }]
    );

    assert.equal(metrics.totalLeads, 4);
    assert.equal(metrics.activeLeads, 2);
    assert.equal(metrics.convertedCount, 1);
    assert.equal(metrics.lostCount, 1);
    assert.equal(metrics.winRatePct, 50);
    assert.equal(metrics.openEnquiries, 2);
    assert.equal(metrics.scheduledVisits, 2);
    assert.equal(metrics.completedVisits, 1);
    assert.equal(metrics.underNegotiationProperties, 1);

    const sources = ['WhatsApp', ' whatsapp ', 'Website', 'Phone'];
    const sourceFilter = '  whatsapp  '.trim().toLowerCase();
    const matched = sources.filter((s) => s.trim().toLowerCase() === sourceFilter);
    assert.equal(matched.length, 2);
  });
});
