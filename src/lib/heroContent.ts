import type { SiteSettings } from '../types';

export interface HeroPresetMeta {
  key: string;
  label: string;
  matchHint: string;
}

/**
 * Stable logical keys stored in `site_settings.hero_background_url` so preset hero
 * backgrounds never break when Vite re-hashes asset filenames between dev and production builds.
 */
export const HERO_BG_PRESETS: readonly HeroPresetMeta[] = [
  { key: 'preset:twilight', label: 'Architectural Pavilion Dusk', matchHint: 'luxury_hero_mansion' },
  { key: 'preset:seaview', label: 'Sea-View 3 BHK Living', matchHint: 'apt_living_seaview' },
  { key: 'preset:penthouse', label: 'Duplex Sky Penthouse', matchHint: 'penthouse_sky_lounge' },
  { key: 'preset:panorama', label: 'Twilight Skyline Panorama', matchHint: 'luxury_penthouse_panorama' },
] as const;

export const DEFAULT_SECTIONS_ENABLED: SiteSettings['sectionsEnabled'] = {
  categories: true,
  featured: true,
  localities: true,
  listProperty: true,
  testimonials: true,
};

/**
 * Splits a single admin-editable hero headline into balanced display lines for the
 * masked editorial line-reveal animation. Respects explicit newlines first.
 */
export function splitHeroHeadlineLines(headline?: string | null): string[] {
  const raw = (headline || '').trim();
  if (!raw) return ['Find a Place That', 'Feels Like Home.'];

  if (raw.includes('\n')) {
    const manual = raw
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 3);
    if (manual.length > 0) return manual;
  }

  const words = raw.split(/\s+/).filter(Boolean);
  if (words.length <= 3) return [raw];

  const target = raw.length / 2;
  let bestIdx = 1;
  let bestDiff = Infinity;
  let running = 0;

  for (let i = 0; i < words.length - 1; i += 1) {
    running += words[i].length + (i > 0 ? 1 : 0);
    const diff = Math.abs(running - target);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestIdx = i + 1;
    }
  }

  return [words.slice(0, bestIdx).join(' '), words.slice(bestIdx).join(' ')];
}

/**
 * Returns true when `value` is a safe hero background image reference:
 * either one of our stable `preset:*` keys or a valid `http(s)` image URL.
 */
export function isValidHeroBackgroundValue(value?: string | null): boolean {
  const trimmed = (value || '').trim();
  if (!trimmed) return false;
  if (HERO_BG_PRESETS.some((p) => p.key === trimmed)) return true;
  if (/^https?:\/\/\S+$/i.test(trimmed)) return true;
  return false;
}

/**
 * Resolves a stored `heroBackgroundUrl` (preset key, custom https URL, or legacy bundled
 * asset path) into a live image URL using the provided map of preset key -> imported asset.
 */
export function resolveHeroBackgroundUrl(
  storedValue: string | null | undefined,
  presetUrls: Record<string, string>,
  fallbackUrl: string
): string {
  const trimmed = (storedValue || '').trim();
  if (!trimmed) return fallbackUrl;

  if (presetUrls[trimmed]) return presetUrls[trimmed];

  if (/^https?:\/\/\S+$/i.test(trimmed)) {
    return trimmed;
  }

  // Remap previously saved dev/hashed Vite asset paths to the current build's imported URL.
  const lower = trimmed.toLowerCase();
  for (const preset of HERO_BG_PRESETS) {
    if (lower.includes(preset.matchHint) && presetUrls[preset.key]) {
      return presetUrls[preset.key];
    }
  }

  return fallbackUrl;
}

/**
 * Normalizes a stored `heroBackgroundUrl` to its stable `preset:*` key when it matches
 * a bundled asset, keeping preset selection active in the admin editor across builds.
 */
export function normalizeHeroPresetKey(
  storedValue: string | null | undefined,
  presetUrls: Record<string, string>
): string {
  const trimmed = (storedValue || '').trim();
  if (!trimmed) return HERO_BG_PRESETS[0].key;
  if (presetUrls[trimmed]) return trimmed;

  const lower = trimmed.toLowerCase();
  for (const preset of HERO_BG_PRESETS) {
    if (trimmed === presetUrls[preset.key] || lower.includes(preset.matchHint)) {
      return preset.key;
    }
  }

  return trimmed;
}

/**
 * Merges potentially partial `sections_enabled` JSON from Supabase with safe defaults.
 */
export function resolveSectionsEnabled(
  partial?: Partial<SiteSettings['sectionsEnabled']> | null
): SiteSettings['sectionsEnabled'] {
  return {
    categories: partial?.categories ?? DEFAULT_SECTIONS_ENABLED.categories,
    featured: partial?.featured ?? DEFAULT_SECTIONS_ENABLED.featured,
    localities: partial?.localities ?? DEFAULT_SECTIONS_ENABLED.localities,
    listProperty: partial?.listProperty ?? DEFAULT_SECTIONS_ENABLED.listProperty,
    testimonials: partial?.testimonials ?? DEFAULT_SECTIONS_ENABLED.testimonials,
  };
}
