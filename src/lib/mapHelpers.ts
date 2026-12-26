export interface LatLngPoint {
  lat: number;
  lng: number;
}

export interface PlaceQuerySource {
  id: string;
  title: string;
  society?: string;
  sector?: string;
  locality: string;
  city: string;
  address?: string;
}

export interface ResolvedPlaceSummary {
  placeId?: string;
  displayName?: string;
  formattedAddress?: string;
  location: LatLngPoint;
  googleMapsURI?: string;
  attributions?: Array<{
    provider?: string | null;
    providerURI?: string | null;
  }>;
  source: 'building' | 'locality';
}

/**
 * Builds the primary Places API (New) text query prioritizing the real
 * building / society name and sector for pinpoint geocoding accuracy.
 */
export function buildPropertyPlaceQuery(property: PlaceQuerySource): string {
  const parts: string[] = [];
  const building = (property.society || '').trim();
  const sector = (property.sector || '').trim();
  const locality = (property.locality || '').trim();
  const city = (property.city || '').trim();

  if (building) parts.push(building);
  if (sector && !building.toLowerCase().includes(sector.toLowerCase())) {
    parts.push(sector);
  }
  if (locality && !parts.some((p) => p.toLowerCase().includes(locality.toLowerCase()))) {
    parts.push(locality);
  }
  if (city && !parts.some((p) => p.toLowerCase().includes(city.toLowerCase()))) {
    parts.push(city);
  }

  parts.push('Maharashtra, India');
  return parts.join(', ');
}

/**
 * Builds a broader fallback query if the exact tower or society name
 * is not indexed yet on Google Maps.
 */
export function buildFallbackLocalityQuery(property: PlaceQuerySource): string {
  const parts: string[] = [];
  const sector = (property.sector || '').trim();
  const locality = (property.locality || '').trim();
  const city = (property.city || '').trim();

  if (sector) parts.push(sector);
  if (locality && !parts.some((p) => p.toLowerCase().includes(locality.toLowerCase()))) {
    parts.push(locality);
  }
  if (city && !parts.some((p) => p.toLowerCase().includes(city.toLowerCase()))) {
    parts.push(city);
  }
  parts.push('Maharashtra, India');
  return parts.join(', ');
}

/**
 * Returns a Google Maps link for opening the exact building pin or directions.
 * Prefers the official googleMapsURI returned by Places API (New).
 */
export function buildGoogleMapsLink(
  property: PlaceQuerySource,
  resolved?: ResolvedPlaceSummary | null
): string {
  if (resolved?.googleMapsURI) {
    return resolved.googleMapsURI;
  }
  const query = encodeURIComponent(
    resolved?.formattedAddress || buildPropertyPlaceQuery(property)
  );
  const placeParam = resolved?.placeId
    ? `&query_place_id=${encodeURIComponent(resolved.placeId)}`
    : '';
  return `https://www.google.com/maps/search/?api=1&query=${query}${placeParam}`;
}

/**
 * Safely normalizes a google.maps.LatLng instance or literal into a POJO { lat, lng }.
 */
export function extractLatLng(
  loc:
    | { lat: number | (() => number); lng: number | (() => number) }
    | null
    | undefined
): LatLngPoint | null {
  if (!loc) return null;
  const lat = typeof loc.lat === 'function' ? loc.lat() : loc.lat;
  const lng = typeof loc.lng === 'function' ? loc.lng() : loc.lng;
  if (typeof lat !== 'number' || typeof lng !== 'number' || Number.isNaN(lat) || Number.isNaN(lng)) {
    return null;
  }
  return { lat, lng };
}

/**
 * Deterministic primitive dependency key for React effects so Places lookups
 * never loop on recreated arrays or object literals.
 */
export function getPlacesRequestKey(properties: PlaceQuerySource[]): string {
  return properties
    .map((p) => `${p.id}::${buildPropertyPlaceQuery(p)}`)
    .sort()
    .join('|');
}

/**
 * Detects Google Maps Platform quota / rate-limit errors without triggering
 * false positives on normal empty search results or generic network errors.
 */
export function isQuotaError(error: unknown): boolean {
  if (!error) return false;
  if (typeof error === 'object') {
    const record = error as { status?: unknown; code?: unknown; message?: unknown };
    const status = String(record.status ?? '');
    const code = String(record.code ?? '');
    const msg = String(record.message ?? '');
    const combined = `${status} ${code} ${msg}`;
    return (
      status === '429' ||
      combined.includes('RESOURCE_EXHAUSTED') ||
      combined.includes('OVER_QUERY_LIMIT') ||
      combined.includes('OverQuotaMapError') ||
      combined.includes('QuotaExceededError')
    );
  }
  const text = String(error);
  return (
    text.includes('RESOURCE_EXHAUSTED') ||
    text.includes('OVER_QUERY_LIMIT') ||
    text.includes('OverQuotaMapError') ||
    text.includes('QuotaExceededError')
  );
}
