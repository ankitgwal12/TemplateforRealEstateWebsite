import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  HERO_BG_PRESETS,
  isValidHeroBackgroundValue,
  normalizeHeroPresetKey,
  resolveHeroBackgroundUrl,
  resolveSectionsEnabled,
  splitHeroHeadlineLines,
} from './heroContent.ts';

const PRESET_URLS: Record<string, string> = {
  'preset:twilight': '/assets/luxury_hero_mansion-abc123.jpg',
  'preset:seaview': '/assets/apt_living_seaview-def456.jpg',
  'preset:penthouse': '/assets/penthouse_sky_lounge-ghi789.jpg',
  'preset:panorama': '/assets/luxury_penthouse_panorama-jkl012.jpg',
};

describe('splitHeroHeadlineLines', () => {
  it('falls back to default editorial two-line headline when empty', () => {
    assert.deepEqual(splitHeroHeadlineLines(''), ['Find a Place That', 'Feels Like Home.']);
    assert.deepEqual(splitHeroHeadlineLines('   '), ['Find a Place That', 'Feels Like Home.']);
    assert.deepEqual(splitHeroHeadlineLines(null), ['Find a Place That', 'Feels Like Home.']);
  });

  it('keeps short headlines (3 words or fewer) on a single line', () => {
    assert.deepEqual(splitHeroHeadlineLines('Luxury Living Redefined'), ['Luxury Living Redefined']);
  });

  it('balances longer headlines across two lines', () => {
    const lines = splitHeroHeadlineLines('Discover a Place That Feels Like Home.');
    assert.equal(lines.length, 2);
    assert.equal(lines.join(' '), 'Discover a Place That Feels Like Home.');
  });

  it('respects explicit newline breaks up to 3 lines', () => {
    assert.deepEqual(splitHeroHeadlineLines('Private Villas.\nTimeless Views.\nMumbai.'), [
      'Private Villas.',
      'Timeless Views.',
      'Mumbai.',
    ]);
  });
});

describe('hero background preset resolution', () => {
  it('resolves stable preset keys to current build URLs', () => {
    assert.equal(
      resolveHeroBackgroundUrl('preset:seaview', PRESET_URLS, PRESET_URLS['preset:twilight']),
      PRESET_URLS['preset:seaview']
    );
  });

  it('accepts custom https and http URLs verbatim', () => {
    const url = 'https://cdn.example.com/hero.jpg';
    assert.equal(isValidHeroBackgroundValue(url), true);
    assert.equal(resolveHeroBackgroundUrl(url, PRESET_URLS, PRESET_URLS['preset:twilight']), url);
  });

  it('remaps stale dev or old hashed Vite asset paths back to current build URL', () => {
    assert.equal(
      resolveHeroBackgroundUrl(
        '/src/assets/images/penthouse_sky_lounge_1798256637369.jpg',
        PRESET_URLS,
        PRESET_URLS['preset:twilight']
      ),
      PRESET_URLS['preset:penthouse']
    );
    assert.equal(
      resolveHeroBackgroundUrl(
        '/assets/apt_living_seaview-oldhash.jpg',
        PRESET_URLS,
        PRESET_URLS['preset:twilight']
      ),
      PRESET_URLS['preset:seaview']
    );
  });

  it('falls back safely when stored URL is invalid or empty', () => {
    assert.equal(isValidHeroBackgroundValue('javascript:alert(1)'), false);
    assert.equal(isValidHeroBackgroundValue('not-a-url'), false);
    assert.equal(isValidHeroBackgroundValue(HERO_BG_PRESETS[0].key), true);
    assert.equal(
      resolveHeroBackgroundUrl('broken/path.jpg', PRESET_URLS, PRESET_URLS['preset:twilight']),
      PRESET_URLS['preset:twilight']
    );
  });

  it('normalizes bundled URLs back to stable preset keys for editing', () => {
    assert.equal(
      normalizeHeroPresetKey('/src/assets/images/luxury_penthouse_panorama_123.jpg', PRESET_URLS),
      'preset:panorama'
    );
    assert.equal(
      normalizeHeroPresetKey(PRESET_URLS['preset:seaview'], PRESET_URLS),
      'preset:seaview'
    );
    assert.equal(
      normalizeHeroPresetKey('https://cdn.example.com/custom.jpg', PRESET_URLS),
      'https://cdn.example.com/custom.jpg'
    );
  });
});

describe('resolveSectionsEnabled', () => {
  it('defaults missing keys to true while respecting explicit false flags', () => {
    assert.deepEqual(resolveSectionsEnabled(undefined), {
      categories: true,
      featured: true,
      localities: true,
      listProperty: true,
      testimonials: true,
    });
    assert.deepEqual(resolveSectionsEnabled({ testimonials: false, categories: false }), {
      categories: false,
      featured: true,
      localities: true,
      listProperty: true,
      testimonials: false,
    });
  });
});
