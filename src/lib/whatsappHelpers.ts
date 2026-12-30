import { isRealPhone } from './enquiryHelpers';

export interface PropertyWhatsAppParams {
  companyName: string;
  title: string;
  code: string;
  locality: string;
  priceDisplay: string;
  purpose?: string;
  configuration?: string;
  name?: string;
  phone?: string;
  message?: string;
}

export interface ContactWhatsAppParams {
  companyName: string;
  mode: 'enquiry' | 'list' | 'visit';
  propertyType?: string;
  locality?: string;
  budget?: string;
  name?: string;
  phone?: string;
  preferredDate?: string;
  tourFormat?: string;
  message?: string;
}

/**
 * Normalizes a phone number into digits suitable for `https://wa.me/<digits>`.
 * Handles null/undefined, `00` international prefixes, leading `0` on 11-digit Indian
 * mobile numbers (`09820011223` -> `919820011223`), and bare 10-digit Indian numbers.
 * Rejects placeholders (`Not provided`), all-zero numbers, and lengths outside 8-15 digits.
 */
export function normalizeWhatsAppPhone(phone?: string | null): string {
  if (!phone) return '';
  const trimmed = String(phone).trim();
  if (!trimmed || !isRealPhone(trimmed)) return '';

  let digits = trimmed.replace(/\D/g, '');
  if (!digits) return '';

  // Strip international `00` exit code (e.g., 00919820011223 -> 919820011223)
  if (digits.startsWith('00') && digits.length >= 10) {
    digits = digits.slice(2);
  }

  // Strip domestic trunk leading `0` on 11-digit Indian mobile numbers (09820011223 -> 919820011223)
  if (digits.length === 11 && digits.startsWith('0')) {
    digits = `91${digits.slice(1)}`;
  } else if (digits.length === 10) {
    digits = `91${digits}`;
  }

  if (digits.length < 8 || digits.length > 15) return '';
  if (/^0+$/.test(digits)) return '';
  return digits;
}

/**
 * Builds a verified `https://wa.me/...` deep link.
 * Returns `''` when neither `phone` nor `fallbackPhone` yields a valid callable number,
 * preventing accidental fallback links to the wrong agency number inside CRM views.
 */
export function buildWhatsAppUrl(
  phone: string | null | undefined,
  message: string,
  fallbackPhone?: string | null
): string {
  const normalized =
    normalizeWhatsAppPhone(phone) || (fallbackPhone ? normalizeWhatsAppPhone(fallbackPhone) : '');
  if (!normalized) return '';
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

/**
 * Resolves the best contact phone between a preferred advisor/lead number and a fallback desk number.
 */
export function resolveCallablePhone(
  preferred?: string | null,
  fallback?: string | null
): string {
  if (preferred && isRealPhone(preferred)) return preferred.trim();
  if (fallback && isRealPhone(fallback)) return fallback.trim();
  return '';
}

/**
 * Formats a `tel:` href safely, returning `''` for invalid/placeholder phone values.
 */
export function buildTelHref(phone?: string | null): string {
  if (!phone || !isRealPhone(phone)) return '';
  const cleaned = phone.trim().replace(/[^\d+]/g, '');
  if (!cleaned) return '';
  return `tel:${cleaned}`;
}

/**
 * Builds a rich structured WhatsApp message for a property listing enquiry.
 */
export function buildPropertyWhatsAppMessage(params: PropertyWhatsAppParams): string {
  const parts: string[] = [];
  const purposeLabel = params.purpose
    ? params.purpose === 'buy'
      ? 'Purchase'
      : params.purpose === 'rent'
      ? 'Rental'
      : params.purpose === 'pg'
      ? 'PG / Co-living'
      : params.purpose === 'commercial'
      ? 'Commercial'
      : params.purpose
    : '';

  parts.push(
    `Hi ${params.companyName}, I am interested in ${params.title} (ID: ${params.code}) in ${params.locality} listed at ${params.priceDisplay}.`
  );
  const details: string[] = [];
  if (purposeLabel) details.push(`Purpose: ${purposeLabel}`);
  if (params.configuration) details.push(`Config: ${params.configuration}`);
  if (params.name?.trim()) details.push(`Name: ${params.name.trim()}`);
  if (params.phone?.trim() && isRealPhone(params.phone)) {
    details.push(`Phone: ${params.phone.trim()}`);
  }
  if (details.length > 0) parts.push(details.join(' | '));
  if (params.message?.trim()) parts.push(`Note: ${params.message.trim()}`);
  parts.push('Please share availability and viewing slots.');
  return parts.join('\n');
}

/**
 * Builds a rich structured WhatsApp message carrying every query field filled on ContactPage.
 */
export function buildContactWhatsAppMessage(params: ContactWhatsAppParams): string {
  const intent =
    params.mode === 'list'
      ? 'list my property'
      : params.mode === 'visit'
      ? 'schedule a private consultation'
      : 'enquire about a property';

  const lines: string[] = [`Hi ${params.companyName}, I would like to ${intent}.`];
  const meta: string[] = [];
  if (params.name?.trim()) meta.push(`Name: ${params.name.trim()}`);
  if (params.phone?.trim() && isRealPhone(params.phone)) {
    meta.push(`Phone: ${params.phone.trim()}`);
  }
  if (params.propertyType?.trim()) meta.push(`Type: ${params.propertyType.trim()}`);
  if (params.locality?.trim()) meta.push(`Locality: ${params.locality.trim()}`);
  if (params.budget?.trim()) meta.push(`Budget: ${params.budget.trim()}`);
  if (params.mode === 'visit' && params.tourFormat?.trim()) {
    meta.push(`Format: ${params.tourFormat.trim()}`);
  }
  if (params.mode === 'visit' && params.preferredDate?.trim()) {
    meta.push(`Preferred Date: ${params.preferredDate.trim()}`);
  }
  if (meta.length > 0) lines.push(meta.join(' | '));
  if (params.message?.trim()) lines.push(`Details: ${params.message.trim()}`);
  return lines.join('\n');
}
