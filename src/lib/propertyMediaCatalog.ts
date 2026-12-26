import { PROPERTY_TYPE_GALLERIES } from '../assets/luxuryImages';
import type { PropertyRecord } from '../types';
import {
  isLegacyStitchUrl,
  normalizeFlatTypeKey,
  resolvePropertyMediaCore,
  type PropertyMediaInput,
  type ResolvedPropertyMedia,
} from './propertyMedia';

export { isLegacyStitchUrl, normalizeFlatTypeKey };

export function resolvePropertyMedia(property: PropertyMediaInput): ResolvedPropertyMedia {
  return resolvePropertyMediaCore(property, PROPERTY_TYPE_GALLERIES);
}

export function getGalleryForType(
  category?: string,
  purpose?: string,
  title?: string
): string[] {
  const key = normalizeFlatTypeKey(category, purpose, title);
  return [...PROPERTY_TYPE_GALLERIES[key]];
}

export function hydratePropertyMedia(property: PropertyRecord): PropertyRecord {
  const resolved = resolvePropertyMedia(property);
  return {
    ...property,
    imageUrl: resolved.imageUrl,
    galleryUrls: resolved.galleryUrls,
  };
}
