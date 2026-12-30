export const MY_ENQUIRIES_KEY = 'aurelia_my_enquiries_v1';
export const CLIENT_PREFS_KEY = 'aurelia_client_prefs_v1';

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const ENQUIRY_FIELD_LIMITS = {
  name: 120,
  phone: 40,
  email: 160,
  locality: 100,
  budget: 60,
  propertyTitle: 140,
  propertyCode: 40,
  message: 1200,
} as const;

export interface LocalEnquirySummary {
  title: string;
  locality: string;
  purpose: string;
  date: string;
}

/** Returns true when phone contains a realistic 8–15 digit phone number (rejects placeholders/dashes). */
export function isValidPhoneNumber(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 8 && digits.length <= 15;
}

/** Returns true when a stored enquiry phone is a real callable number (not a newsletter placeholder). */
export function isRealPhone(phone?: string): boolean {
  if (!phone) return false;
  if (/not\s*provided/i.test(phone)) return false;
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 8) return false;
  // Treat all-zero dummy numbers as non-real
  if (/^0+$/.test(digits.slice(-10))) return false;
  return true;
}

/** Maps a listing purpose or contact dropdown label to the canonical CRM purpose string. */
export function mapCanonicalPropertyPurpose(
  rawPurpose?: string
): 'Buy' | 'Rent' | 'PG' | 'Commercial' {
  const value = (rawPurpose || '').trim().toLowerCase();
  if (value.includes('commercial') || value.includes('office')) return 'Commercial';
  if (value === 'pg' || value.includes('co-living') || value.includes('coliving')) return 'PG';
  if (value.includes('rent') || value.includes('lease')) return 'Rent';
  return 'Buy';
}

/** Returns a truthful, intent-matched confirmation toast for every submitEnquiry flow. */
export function getEnquiryConfirmationMessage(purpose: string): string {
  const lower = purpose.trim().toLowerCase();
  if (lower.includes('brokerage registration')) {
    return 'Broker access request sent to the Principal Broker for approval.';
  }
  if (lower.includes('newsletter')) {
    return 'Subscribed! You will receive quiet updates on off-market releases.';
  }
  if (lower.includes('list property')) {
    return 'Property mandate received! Our advisory desk will reach out shortly.';
  }
  if (lower.includes('consultation') || lower.includes('visit')) {
    return 'Thank you! Your consultation request has been logged with our advisory desk.';
  }
  return 'Thank you! Our advisor will reach out within 15 minutes.';
}

/** Returns today's date formatted as YYYY-MM-DD in local time for `<input type="date" min>`. */
export function todayIsoDate(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Appends a local enquiry receipt for the Customer Dashboard without failing if storage is blocked. */
export function saveLocalEnquirySummary(
  entry: Omit<LocalEnquirySummary, 'date'> & { date?: string }
): void {
  try {
    const existing = JSON.parse(localStorage.getItem(MY_ENQUIRIES_KEY) || '[]') as LocalEnquirySummary[];
    const list = Array.isArray(existing) ? existing : [];
    const next: LocalEnquirySummary = {
      title: entry.title,
      locality: entry.locality,
      purpose: entry.purpose,
      date:
        entry.date ||
        new Date().toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        }),
    };
    localStorage.setItem(MY_ENQUIRIES_KEY, JSON.stringify([next, ...list].slice(0, 20)));
  } catch {
    // ignore storage errors
  }
}
