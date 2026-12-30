import { normalizeWhatsAppPhone } from './whatsappHelpers';

export function formatWhatsAppUrl(
  phone: string | null | undefined,
  message: string,
  fallbackPhone?: string | null
): string {
  const normalized =
    normalizeWhatsAppPhone(phone) ||
    (fallbackPhone ? normalizeWhatsAppPhone(fallbackPhone) : '') ||
    '919820011223';
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 120);
}

export function exportToCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '');
    const escaped = str.replace(/"/g, '""');
    return `"${escaped}"`;
  };
  const csvContent = [
    headers.map(escapeCell).join(','),
    ...rows.map((r) => r.map(escapeCell).join(',')),
  ].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function formatINR(amount: number): string {
  if (amount >= 10000000) {
    return `₹${(amount / 10000000).toFixed(2)} Cr`;
  }
  if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(2)} L`;
  }
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

export function applyBrandCssVariables(tokens: {
  primaryColor: string;
  secondaryColor?: string;
  accentColor: string;
  surfaceColor: string;
  textColor?: string;
}): void {
  const root = document.documentElement;
  if (/^#[0-9A-Fa-f]{6}$/.test(tokens.primaryColor)) {
    root.style.setProperty('--brand-primary', tokens.primaryColor);
  }
  if (tokens.secondaryColor && /^#[0-9A-Fa-f]{6}$/.test(tokens.secondaryColor)) {
    root.style.setProperty('--brand-secondary', tokens.secondaryColor);
  }
  if (/^#[0-9A-Fa-f]{6}$/.test(tokens.accentColor)) {
    root.style.setProperty('--brand-accent', tokens.accentColor);
  }
  if (/^#[0-9A-Fa-f]{6}$/.test(tokens.surfaceColor)) {
    root.style.setProperty('--brand-surface', tokens.surfaceColor);
  }
  if (tokens.textColor && /^#[0-9A-Fa-f]{6}$/.test(tokens.textColor)) {
    root.style.setProperty('--brand-on-surface', tokens.textColor);
  }
}

export function formatPriceFromNumeric(price: number, purpose: string): string {
  if (purpose === 'rent' || purpose === 'pg') {
    if (price >= 100000) return `₹${(price / 100000).toFixed(2)} L/mo`;
    return `₹${Math.round(price).toLocaleString('en-IN')}/mo`;
  }
  if (purpose === 'commercial' && price < 5000000) {
    if (price >= 100000) return `₹${(price / 100000).toFixed(2)} L/mo`;
    return `₹${Math.round(price).toLocaleString('en-IN')}/mo`;
  }
  return formatINR(price);
}

export function safeId(prefix = 'doc'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}
