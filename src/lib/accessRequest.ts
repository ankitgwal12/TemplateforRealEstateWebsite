export interface BrokerAccessRequestInput {
  fullName: string;
  agencyName: string;
  email: string;
  phone: string;
  localities: string;
  reraId: string;
  notes?: string;
}

export interface BrokerAccessValidationResult {
  ok: boolean;
  error?: string;
  normalized?: BrokerAccessRequestInput;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateBrokerAccessRequest(
  raw: BrokerAccessRequestInput
): BrokerAccessValidationResult {
  const fullName = raw.fullName.trim().slice(0, 120);
  const agencyName = raw.agencyName.trim().slice(0, 80);
  const email = raw.email.trim().toLowerCase().slice(0, 160);
  const phone = raw.phone.trim().slice(0, 40);
  const localities = raw.localities.trim().slice(0, 100) || 'Navi Mumbai & Mumbai';
  const reraId = raw.reraId.trim().toUpperCase().slice(0, 40);
  const notes = (raw.notes || '').trim().slice(0, 600);

  if (fullName.length < 2) {
    return { ok: false, error: 'Please enter your full name (at least 2 characters).' };
  }
  if (!EMAIL_REGEX.test(email)) {
    return { ok: false, error: 'Please enter a valid Google email address that you will sign in with.' };
  }
  const phoneDigits = phone.replace(/\D/g, '');
  if (phoneDigits.length < 7 || phone.length < 6) {
    return { ok: false, error: 'Please enter a valid phone or WhatsApp number (at least 7 digits).' };
  }
  if (reraId && !/^[A-Z0-9\-\s/]{4,40}$/.test(reraId)) {
    return { ok: false, error: 'MahaRERA ID should contain only letters, numbers, or dashes.' };
  }

  return {
    ok: true,
    normalized: { fullName, agencyName, email, phone, localities, reraId, notes },
  };
}

export function buildBrokerAccessEnquiryPayload(input: BrokerAccessRequestInput) {
  const details = [
    input.agencyName ? `Agency: ${input.agencyName}` : 'Agency: Independent / Internal Team',
    `MahaRERA: ${input.reraId || 'Pending'}`,
    `Google Email: ${input.email}`,
    input.notes ? `Note: ${input.notes}` : '',
  ]
    .filter(Boolean)
    .join(' · ')
    .slice(0, 1200);

  return {
    name: input.fullName,
    phone: input.phone,
    email: input.email,
    propertyTitle: 'New Brokerage Console Request',
    propertyCode: input.reraId || 'ONBOARD',
    locality: input.localities || 'Navi Mumbai & Mumbai',
    purpose: 'Brokerage Registration',
    source: 'Website' as const,
    message: details,
  };
}

export function parseBrokerRequestAgency(message?: string): string {
  if (!message) return 'Internal / Partner Broker';
  const match = message.match(/Agency:\s*([^·\n]+)/i);
  return match ? match[1].trim() : 'Internal / Partner Broker';
}

export function formatAccessRequestRef(enquiryId: string): string {
  const clean = enquiryId.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  return `REQ-${clean.slice(-6) || 'PENDING'}`;
}
