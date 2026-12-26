/**
 * RESTful API client architecture layer for Aurelia Estates.
 * Active persistence runs through Firebase Firestore in AppContext;
 * this typed service module defines the canonical REST contract if
 * connecting an external Node.js/Express + MongoDB backend (VITE_API_BASE_URL).
 */

const API_BASE =
  (typeof import.meta !== 'undefined' &&
    (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_BASE_URL) ||
  '/api';

export const API_ENDPOINTS = {
  auth: {
    register: `${API_BASE}/auth/register`,
    login: `${API_BASE}/auth/login`,
    logout: `${API_BASE}/auth/logout`,
    me: `${API_BASE}/auth/me`,
  },
  properties: {
    list: `${API_BASE}/properties`,
    detail: (slug: string) => `${API_BASE}/properties/${encodeURIComponent(slug)}`,
    create: `${API_BASE}/properties`,
    update: (id: string) => `${API_BASE}/properties/${encodeURIComponent(id)}`,
    remove: (id: string) => `${API_BASE}/properties/${encodeURIComponent(id)}`,
  },
  favorites: {
    list: `${API_BASE}/favorites`,
    add: (propertyId: string) => `${API_BASE}/favorites/${encodeURIComponent(propertyId)}`,
    remove: (propertyId: string) => `${API_BASE}/favorites/${encodeURIComponent(propertyId)}`,
  },
  enquiries: {
    create: `${API_BASE}/enquiries`,
    list: `${API_BASE}/enquiries`,
    updateStatus: (id: string) => `${API_BASE}/enquiries/${encodeURIComponent(id)}/status`,
  },
  appointments: {
    create: `${API_BASE}/appointments`,
    list: `${API_BASE}/appointments`,
  },
  agents: {
    profile: `${API_BASE}/agents/profile`,
    properties: `${API_BASE}/agents/properties`,
    analytics: `${API_BASE}/agents/analytics`,
  },
} as const;

export function hasCustomRestBackend(): boolean {
  return Boolean(
    typeof import.meta !== 'undefined' &&
      (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_BASE_URL
  );
}
