import type {
  AdminInviteRecord,
  AdminUserRecord,
  AgentRecord,
  EnquiryRecord,
  LeadRecord,
  PropertyRecord,
  SiteSettings,
  SiteVisitRecord,
  TestimonialRecord,
} from '../types';

export type DbRow = Record<string, unknown>;

const CAMEL_TO_SNAKE_OVERRIDES: Record<string, string> = {
  pricePerSqFt: 'price_per_sq_ft',
  mahareraId: 'maharera_id',
};

const SNAKE_TO_CAMEL_OVERRIDES: Record<string, string> = Object.fromEntries(
  Object.entries(CAMEL_TO_SNAKE_OVERRIDES).map(([camel, snake]) => [snake, camel])
);

export function camelToSnakeKey(key: string): string {
  if (CAMEL_TO_SNAKE_OVERRIDES[key]) return CAMEL_TO_SNAKE_OVERRIDES[key];
  return key.replace(/([A-Z])/g, '_$1').toLowerCase();
}

export function snakeToCamelKey(key: string): string {
  if (SNAKE_TO_CAMEL_OVERRIDES[key]) return SNAKE_TO_CAMEL_OVERRIDES[key];
  return key.replace(/_([a-z0-9])/g, (_, ch: string) => ch.toUpperCase());
}

/**
 * Converts a camelCase TypeScript object into a flat snake_case Supabase payload,
 * stripping undefined values so partial updates never overwrite existing columns.
 */
export function toSnakeCaseRow(
  input: Record<string, unknown>,
  options: { omitKeys?: string[] } = {}
): DbRow {
  const omit = new Set(options.omitKeys || []);
  const out: DbRow = {};
  for (const [key, value] of Object.entries(input)) {
    if (value === undefined || omit.has(key)) continue;
    out[camelToSnakeKey(key)] = value;
  }
  return out;
}

/**
 * Converts a snake_case Supabase row into a camelCase TypeScript object.
 */
export function toCamelCaseRecord<T>(row: DbRow): T {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    if (value === null) continue;
    out[snakeToCamelKey(key)] = value;
  }
  return out as T;
}

export const SUPABASE_TABLES = {
  properties: 'properties',
  enquiries: 'enquiries',
  leads: 'leads',
  siteVisits: 'site_visits',
  agents: 'agents',
  testimonials: 'testimonials',
  siteSettings: 'site_settings',
  admins: 'admins',
  adminInvites: 'admin_invites',
} as const;

export const mapPropertyFromDb = (row: DbRow): PropertyRecord => {
  const base = toCamelCaseRecord<PropertyRecord>(row);
  return {
    ...base,
    bedrooms: Number(base.bedrooms ?? 0),
    bathrooms: Number(base.bathrooms ?? 0),
    carpetArea: Number(base.carpetArea ?? 0),
    superBuiltUpArea: Number(base.superBuiltUpArea ?? 0),
    priceNumeric: Number(base.priceNumeric ?? 0),
    views: Number(base.views ?? 0),
    enquiriesCount: Number(base.enquiriesCount ?? 0),
    visitsCount: Number(base.visitsCount ?? 0),
    isFeatured: Boolean(base.isFeatured),
    isVerified: Boolean(base.isVerified),
    galleryUrls: Array.isArray(base.galleryUrls) ? base.galleryUrls : [],
    amenities: Array.isArray(base.amenities) ? base.amenities : [],
  };
};

export const mapPropertyToDb = (
  record: Partial<PropertyRecord>,
  omitKeys: string[] = ['createdAt', 'updatedAt']
): DbRow => toSnakeCaseRow(record as Record<string, unknown>, { omitKeys });

export const mapEnquiryFromDb = (row: DbRow): EnquiryRecord =>
  toCamelCaseRecord<EnquiryRecord>(row);

export const mapEnquiryToDb = (
  record: Partial<EnquiryRecord>,
  omitKeys: string[] = ['createdAt', 'updatedAt']
): DbRow => toSnakeCaseRow(record as Record<string, unknown>, { omitKeys });

export const mapLeadFromDb = (row: DbRow): LeadRecord =>
  toCamelCaseRecord<LeadRecord>(row);

export const mapLeadToDb = (
  record: Partial<LeadRecord>,
  omitKeys: string[] = ['createdAt', 'updatedAt']
): DbRow => toSnakeCaseRow(record as Record<string, unknown>, { omitKeys });

export const mapSiteVisitFromDb = (row: DbRow): SiteVisitRecord =>
  toCamelCaseRecord<SiteVisitRecord>(row);

export const mapSiteVisitToDb = (
  record: Partial<SiteVisitRecord>,
  omitKeys: string[] = ['createdAt', 'updatedAt']
): DbRow => toSnakeCaseRow(record as Record<string, unknown>, { omitKeys });

export const mapAgentFromDb = (row: DbRow): AgentRecord => {
  const base = toCamelCaseRecord<AgentRecord>(row);
  return {
    ...base,
    activeLeads: Number(base.activeLeads ?? 0),
    dealsCount: Number(base.dealsCount ?? 0),
    avgSlaMinutes: Number(base.avgSlaMinutes ?? 0),
    routingActive: Boolean(base.routingActive),
  };
};

export const mapAgentToDb = (
  record: Partial<AgentRecord>,
  omitKeys: string[] = ['createdAt', 'updatedAt']
): DbRow => toSnakeCaseRow(record as Record<string, unknown>, { omitKeys });

export const mapTestimonialFromDb = (row: DbRow): TestimonialRecord =>
  toCamelCaseRecord<TestimonialRecord>(row);

export const mapTestimonialToDb = (
  record: Partial<TestimonialRecord>,
  omitKeys: string[] = ['createdAt', 'updatedAt']
): DbRow => toSnakeCaseRow(record as Record<string, unknown>, { omitKeys });

export const mapSettingsFromDb = (row: DbRow): SiteSettings => {
  const raw = { ...row };
  delete raw.id;
  return toCamelCaseRecord<SiteSettings>(raw);
};

export const mapSettingsToDb = (record: Partial<SiteSettings>): DbRow => ({
  id: 'brand',
  ...toSnakeCaseRow(record as Record<string, unknown>, { omitKeys: ['updatedAt'] }),
});

export const mapAdminFromDb = (row: DbRow): AdminUserRecord =>
  toCamelCaseRecord<AdminUserRecord>(row);

export const mapAdminInviteFromDb = (row: DbRow): AdminInviteRecord =>
  toCamelCaseRecord<AdminInviteRecord>(row);

export const mapAdminInviteToDb = (
  record: Partial<AdminInviteRecord>,
  omitKeys: string[] = ['createdAt', 'updatedAt']
): DbRow => toSnakeCaseRow(record as Record<string, unknown>, { omitKeys });
