import type { PropertyPurpose } from '../types';

export interface PropertyWizardState {
  purpose: PropertyPurpose;
  category: string;
  title: string;
  configuration: string;
  city: string;
  locality: string;
  sector: string;
  society: string;
  carpetArea: number;
  superBuiltUpArea: number;
  bedrooms: number;
  bathrooms: number;
  priceNumeric: number;
  reraId: string;
  description: string;
  galleryUrls: string[];
  amenities: string[];
  code: string;
  slug: string;
}

export interface StepCompletion {
  stepIndex: number;
  complete: boolean;
  label: string;
}

export interface ReadinessIssue {
  id: string;
  stepIndex: number;
  severity: 'error' | 'warning';
  message: string;
}

/** Validates that a manually pasted image URL uses http(s) and parses cleanly. */
export function validateCustomImageUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/** Formats price per square foot from asking price, carpet area, and listing purpose. */
export function computePricePerSqFtDisplay(
  priceNumeric: number,
  carpetArea: number,
  purpose: PropertyPurpose
): string {
  if (!Number.isFinite(priceNumeric) || !Number.isFinite(carpetArea) || priceNumeric <= 0 || carpetArea <= 0) {
    return '—';
  }
  const rate = Math.round(priceNumeric / carpetArea);
  const formatted = `₹${rate.toLocaleString('en-IN')}`;
  if (purpose === 'buy') return `${formatted} / sq. ft.`;
  return `${formatted} / sq. ft. / mo`;
}

/** Computes carpet-to-super-built-up area efficiency ratio as a clamped percentage, or null if invalid. */
export function computeCarpetEfficiency(
  carpetArea: number,
  superBuiltUpArea: number
): number | null {
  if (
    !Number.isFinite(carpetArea) ||
    !Number.isFinite(superBuiltUpArea) ||
    carpetArea <= 0 ||
    superBuiltUpArea <= 0
  ) {
    return null;
  }
  if (carpetArea > superBuiltUpArea) return null;
  return Math.round((carpetArea / superBuiltUpArea) * 100);
}

/** Evaluates honest completion state for each of the 7 property wizard steps. */
export function computeStepCompletion(state: PropertyWizardState): StepCompletion[] {
  return [
    {
      stepIndex: 0,
      label: 'Basic Info',
      complete: Boolean(state.title.trim().length >= 4 && state.category.trim() && state.configuration.trim()),
    },
    {
      stepIndex: 1,
      label: 'Location',
      complete: Boolean(state.city.trim() && state.locality.trim() && state.sector.trim()),
    },
    {
      stepIndex: 2,
      label: 'Specs',
      complete: Boolean(
        state.carpetArea > 0 &&
          state.superBuiltUpArea >= state.carpetArea &&
          state.bathrooms >= 0 &&
          state.bedrooms >= 0
      ),
    },
    {
      stepIndex: 3,
      label: 'Pricing',
      complete: Boolean(state.priceNumeric > 0),
    },
    {
      stepIndex: 4,
      label: 'Media',
      complete: state.galleryUrls.length >= 3,
    },
    {
      stepIndex: 5,
      label: 'Amenities',
      complete: state.amenities.length >= 1,
    },
    {
      stepIndex: 6,
      label: 'SEO & Publish',
      complete: Boolean(state.code.trim().length >= 3 && state.slug.trim().length >= 3),
    },
  ];
}

/** Lists actionable errors (blocking publish) and warnings (recommended improvements). */
export function getPublishReadinessIssues(state: PropertyWizardState): ReadinessIssue[] {
  const issues: ReadinessIssue[] = [];

  if (!state.title.trim()) {
    issues.push({
      id: 'missing-title',
      stepIndex: 0,
      severity: 'error',
      message: 'Add a property title before publishing.',
    });
  }
  if (!state.society.trim()) {
    issues.push({
      id: 'missing-society',
      stepIndex: 1,
      severity: 'warning',
      message: 'Add the building or society name for map pin accuracy.',
    });
  }
  if (state.carpetArea <= 0) {
    issues.push({
      id: 'invalid-carpet',
      stepIndex: 2,
      severity: 'error',
      message: 'Carpet area must be greater than 0 sq. ft.',
    });
  } else if (state.superBuiltUpArea > 0 && state.carpetArea > state.superBuiltUpArea) {
    issues.push({
      id: 'carpet-exceeds-builtup',
      stepIndex: 2,
      severity: 'warning',
      message: 'Carpet area exceeds super built-up area.',
    });
  }
  if (state.priceNumeric <= 0) {
    issues.push({
      id: 'invalid-price',
      stepIndex: 3,
      severity: 'error',
      message: 'Set an asking price greater than ₹0.',
    });
  }
  if (!state.description.trim()) {
    issues.push({
      id: 'missing-description',
      stepIndex: 3,
      severity: 'warning',
      message: 'Write a brief description (or insert a starter draft).',
    });
  }
  if (state.galleryUrls.length < 3) {
    issues.push({
      id: 'few-photos',
      stepIndex: 4,
      severity: 'warning',
      message: `Add ${3 - state.galleryUrls.length} more photo${3 - state.galleryUrls.length === 1 ? '' : 's'} for a full carousel.`,
    });
  }
  if (state.amenities.length === 0) {
    issues.push({
      id: 'no-amenities',
      stepIndex: 5,
      severity: 'warning',
      message: 'Select at least one society amenity.',
    });
  }
  if (!state.code.trim()) {
    issues.push({
      id: 'missing-code',
      stepIndex: 6,
      severity: 'error',
      message: 'Property ID code is required.',
    });
  }
  return issues;
}
