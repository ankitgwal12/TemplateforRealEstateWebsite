import React, { useEffect, useMemo, useState } from 'react';
import { PublicLayout } from '../../components/PublicLayout';
import { PropertyCard } from '../../components/PropertyCard';
import { useApp } from '../../context/AppContext';

export const SearchPage: React.FC = () => {
  const { route, publishedProperties } = useApp();

  const initialParams = useMemo(() => {
    const q = route.includes('?') ? route.split('?')[1] : '';
    return new URLSearchParams(q);
  }, [route]);

  const [purpose, setPurpose] = useState<string>(initialParams.get('purpose') || 'all');
  const [locality, setLocality] = useState<string>(initialParams.get('locality') || '');
  const [config, setConfig] = useState<string>(initialParams.get('config') || '');
  const [budget, setBudget] = useState<string>(initialParams.get('budget') || '');
  const [furnishing, setFurnishing] = useState<string>('');
  const [reraOnly, setReraOnly] = useState<boolean>(true);
  const [readyOnly, setReadyOnly] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<string>('relevance');

  useEffect(() => {
    setPurpose(initialParams.get('purpose') || 'all');
    setLocality(initialParams.get('locality') || '');
    setConfig(initialParams.get('config') || '');
    setBudget(initialParams.get('budget') || '');
  }, [initialParams]);

  const filtered = useMemo(() => {
    let list = [...publishedProperties];
    if (purpose !== 'all') {
      list = list.filter((p) => p.purpose === purpose);
    }
    if (locality) {
      list = list.filter((p) => p.locality.toLowerCase() === locality.toLowerCase());
    }
    if (config) {
      list = list.filter((p) => p.configuration.toLowerCase().includes(config.toLowerCase()));
    }
    if (furnishing) {
      list = list.filter((p) => p.furnishing === furnishing);
    }
    if (budget === 'under-1cr') {
      list = list.filter((p) => p.priceNumeric < 10000000);
    } else if (budget === '1cr-3cr') {
      list = list.filter((p) => p.priceNumeric >= 10000000 && p.priceNumeric <= 30000000);
    } else if (budget === 'above-3cr') {
      list = list.filter((p) => p.priceNumeric > 30000000);
    }
    if (reraOnly) {
      list = list.filter((p) => p.isVerified);
    }
    if (readyOnly) {
      list = list.filter(
        (p) =>
          p.possession.toLowerCase().includes('immediate') ||
          p.possession.toLowerCase().includes('ready')
      );
    }
    if (sortBy === 'price-asc') {
      list.sort((a, b) => a.priceNumeric - b.priceNumeric);
    } else if (sortBy === 'price-desc') {
      list.sort((a, b) => b.priceNumeric - a.priceNumeric);
    } else if (sortBy === 'recent') {
      list.sort((a, b) => b.views - a.views);
    }
    return list;
  }, [publishedProperties, purpose, locality, config, furnishing, budget, reraOnly, readyOnly, sortBy]);

  const clearAll = () => {
    setPurpose('all');
    setLocality('');
    setConfig('');
    setBudget('');
    setFurnishing('');
    setReraOnly(false);
    setReadyOnly(false);
    setSortBy('relevance');
  };

  const activeFiltersCount = [
    purpose !== 'all',
    Boolean(locality),
    Boolean(config),
    Boolean(budget),
    Boolean(furnishing),
    reraOnly,
    readyOnly,
  ].filter(Boolean).length;

  return (
    <PublicLayout>
      <div className="bg-surface-container-low border-b border-outline-variant/60">
        <div className="max-w-7xl mx-auto px-6 py-6 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-surface-container border border-outline-variant">
              {[
                { id: 'all', label: 'All' },
                { id: 'buy', label: 'Buy' },
                { id: 'rent', label: 'Rent' },
                { id: 'pg', label: 'PG' },
                { id: 'commercial', label: 'Commercial' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setPurpose(t.id)}
                  className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    purpose === t.id
                      ? 'bg-primary text-on-primary'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {activeFiltersCount > 0 && (
              <button
                type="button"
                onClick={clearAll}
                className="text-xs font-medium text-primary hover:underline"
              >
                Clear all ({activeFiltersCount})
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
            <select
              value={locality}
              onChange={(e) => setLocality(e.target.value)}
              aria-label="Locality"
              className="rounded-lg bg-surface-container-lowest border border-outline-variant px-3 py-2 text-xs text-on-surface focus:outline-none focus:border-primary"
            >
              <option value="">All Localities</option>
              <option value="Vashi">Vashi</option>
              <option value="Nerul">Nerul</option>
              <option value="Seawoods">Seawoods</option>
              <option value="Powai">Powai</option>
              <option value="Kharghar">Kharghar</option>
              <option value="Ghansoli">Ghansoli</option>
            </select>

            <select
              value={config}
              onChange={(e) => setConfig(e.target.value)}
              aria-label="Configuration"
              className="rounded-lg bg-surface-container-lowest border border-outline-variant px-3 py-2 text-xs text-on-surface focus:outline-none focus:border-primary"
            >
              <option value="">Any BHK</option>
              <option value="Single">Studio / Single AC</option>
              <option value="2 BHK">2 BHK</option>
              <option value="3 BHK">3 BHK</option>
              <option value="4 BHK">4 BHK</option>
              <option value="Office">Office</option>
            </select>

            <select
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              aria-label="Budget"
              className="rounded-lg bg-surface-container-lowest border border-outline-variant px-3 py-2 text-xs text-on-surface focus:outline-none focus:border-primary"
            >
              <option value="">Any Budget</option>
              <option value="under-1cr">Under ₹1 Cr / Rent</option>
              <option value="1cr-3cr">₹1 Cr – ₹3 Cr</option>
              <option value="above-3cr">₹3 Cr+</option>
            </select>

            <select
              value={furnishing}
              onChange={(e) => setFurnishing(e.target.value)}
              aria-label="Furnishing"
              className="rounded-lg bg-surface-container-lowest border border-outline-variant px-3 py-2 text-xs text-on-surface focus:outline-none focus:border-primary"
            >
              <option value="">Any Furnishing</option>
              <option value="Fully Furnished">Fully Furnished</option>
              <option value="Semi-Furnished">Semi-Furnished</option>
              <option value="Unfurnished">Unfurnished</option>
            </select>

            <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant text-xs cursor-pointer select-none">
              <input
                type="checkbox"
                checked={reraOnly}
                onChange={(e) => setReraOnly(e.target.checked)}
                className="accent-primary rounded"
              />
              <span>RERA Verified</span>
            </label>

            <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant text-xs cursor-pointer select-none">
              <input
                type="checkbox"
                checked={readyOnly}
                onChange={(e) => setReadyOnly(e.target.checked)}
                className="accent-primary rounded"
              />
              <span>Ready to Move</span>
            </label>
          </div>
        </div>
      </div>

      <section className="max-w-7xl mx-auto px-6 py-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h1 className="font-headline text-2xl sm:text-3xl font-semibold text-on-surface tracking-tight">
              Properties in Navi Mumbai &amp; Mumbai
            </h1>
            <p className="text-sm text-on-surface-variant mt-1 tabular-nums">
              Showing {filtered.length} verified {filtered.length === 1 ? 'listing' : 'listings'}
            </p>
          </div>

          <label className="flex items-center gap-2 text-xs text-on-surface-variant">
            <span>Sort:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded-lg bg-surface-container-lowest border border-outline-variant px-3 py-2 text-xs text-on-surface focus:outline-none focus:border-primary"
            >
              <option value="relevance">Relevance</option>
              <option value="recent">Most Viewed</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </label>
        </div>

        {filtered.length === 0 ? (
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-12 text-center flex flex-col items-center gap-3">
            <span className="material-symbols-outlined text-[40px] text-on-surface-variant">
              search_off
            </span>
            <h2 className="font-headline text-xl font-semibold text-on-surface">
              No exact matches for these filters
            </h2>
            <p className="text-sm text-on-surface-variant max-w-md">
              Try clearing one or two filters, or explore nearby localities like Vashi, Nerul, and
              Seawoods.
            </p>
            <button
              type="button"
              onClick={clearAll}
              className="mt-2 px-5 py-2.5 rounded-lg bg-primary text-on-primary text-xs font-medium hover:bg-primary-container transition-colors"
            >
              Clear All Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((p) => (
              <PropertyCard key={p.id} property={p} />
            ))}
          </div>
        )}
      </section>
    </PublicLayout>
  );
};
