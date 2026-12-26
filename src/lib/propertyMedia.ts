export type PropertyMediaType =
  | 'apartment'
  | 'penthouse'
  | 'commercial'
  | 'coliving'
  | 'villa'
  | 'plot';

export interface PropertyMediaInput {
  id?: string;
  code?: string;
  title?: string;
  category?: string;
  purpose?: string;
  imageUrl?: string;
  galleryUrls?: string[];
}

export interface ResolvedPropertyMedia {
  imageUrl: string;
  galleryUrls: string[];
  mediaType: PropertyMediaType;
}

export const MIN_PROPERTY_IMAGES = 3;
export const MAX_PROPERTY_IMAGES = 10;

/**
 * Returns true if a URL is empty or belongs to the legacy expired Google Stitch image host
 * that no longer loads reliably in browsers.
 */
export function isLegacyStitchUrl(url?: string | null): boolean {
  if (!url) return true;
  const trimmed = url.trim();
  if (!trimmed) return true;
  return /lh3\.googleusercontent\.com\/aida\//i.test(trimmed);
}

/**
 * Maps any property category, purpose, or title to its canonical media collection type.
 */
export function normalizeFlatTypeKey(
  category?: string,
  purpose?: string,
  title?: string
): PropertyMediaType {
  const cat = (category || '').toLowerCase();
  const purp = (purpose || '').toLowerCase();
  const ttl = (title || '').toLowerCase();
  const combined = `${cat} ${ttl}`;

  if (cat.includes('penthouse') || ttl.includes('penthouse')) return 'penthouse';
  if (cat.includes('plot') || cat.includes('land') || ttl.includes('plot')) return 'plot';
  if (
    cat.includes('villa') ||
    cat.includes('row house') ||
    cat.includes('independent house') ||
    cat.includes('bungalow') ||
    ttl.includes('villa')
  ) {
    return 'villa';
  }
  if (
    cat.includes('commercial') ||
    cat.includes('office') ||
    purp === 'commercial' ||
    combined.includes('business plaza') ||
    combined.includes('executive suite')
  ) {
    return 'commercial';
  }
  if (
    cat.includes('co-living') ||
    cat.includes('coliving') ||
    cat.includes('studio') ||
    cat.includes('pg') ||
    purp === 'pg'
  ) {
    return 'coliving';
  }
  return 'apartment';
}

function hashSeed(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash;
}

/**
 * Rotates a gallery deterministically based on property code/id so listings
 * of the same flat type showcase varied lead photography.
 */
export function rotateGallery(images: string[], seedKey?: string): string[] {
  if (images.length <= 1 || !seedKey) return [...images];
  const offset = hashSeed(seedKey) % images.length;
  return [...images.slice(offset), ...images.slice(0, offset)];
}

/**
 * Resolves a property's cover image and gallery, keeping any valid custom URLs
 * while replacing legacy broken Stitch links and ensuring at least 3 distinct
 * type-appropriate photographs.
 */
export function resolvePropertyMediaCore(
  property: PropertyMediaInput,
  galleriesByType: Record<PropertyMediaType, string[]>,
  minImages = MIN_PROPERTY_IMAGES
): ResolvedPropertyMedia {
  const mediaType = normalizeFlatTypeKey(property.category, property.purpose, property.title);
  const rawDefaults = galleriesByType[mediaType] || galleriesByType.apartment || [];
  const seedKey = property.code || property.id || property.title || '';
  const rotatedDefaults = rotateGallery(rawDefaults, seedKey);

  const unique: string[] = [];
  const pushUnique = (candidate?: string | null) => {
    if (!candidate || isLegacyStitchUrl(candidate)) return;
    const clean = candidate.trim();
    if (!unique.includes(clean)) unique.push(clean);
  };

  pushUnique(property.imageUrl);
  if (Array.isArray(property.galleryUrls)) {
    for (const url of property.galleryUrls) {
      pushUnique(url);
    }
  }

  for (const fallbackUrl of rotatedDefaults) {
    if (unique.length >= Math.max(minImages, rawDefaults.length)) break;
    pushUnique(fallbackUrl);
  }

  const finalGallery = (unique.length > 0 ? unique : [...rotatedDefaults]).slice(0, MAX_PROPERTY_IMAGES);
  return {
    imageUrl: finalGallery[0] || '',
    galleryUrls: finalGallery,
    mediaType,
  };
}
