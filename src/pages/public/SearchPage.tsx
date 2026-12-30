import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  BedDouble,
  Building,
  Building2,
  Home,
  IndianRupee,
  KeyRound,
  Layers,
  LayoutGrid,
  List,
  Map as MapIcon,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sofa,
  Users,
  X,
} from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { PropertyCard } from '../../components/PropertyCard';
import { InteractiveMap } from '../../components/InteractiveMap';
import { useApp } from '../../context/AppContext';
import {
  useStaggeredText,
  useMaskReveal,
  usePanelTransition,
  useParallax,
} from '../../hooks/useAnimations';

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'area-desc';
type ViewMode = 'grid' | 'list' | 'map';

const PURPOSE_OPTIONS = [
  { id: 'all', label: 'All', icon: Layers },
  { id: 'buy', label: 'Buy', icon: Home },
  { id: 'rent', label: 'Rent', icon: KeyRound },
  { id: 'pg', label: 'Co-living', icon: Users },
  { id: 'commercial', label: 'Commercial', icon: Building2 },
] as const;

const BHK_OPTIONS = [
  { value: '', label: 'Any' },
  { value: '1', label: '1+' },
  { value: '2', label: '2+' },
  { value: '3', label: '3+' },
  { value: '4', label: '4+' },
];

function readParams(route: string) {
  const qs = route.split('?')[1] || '';
  return new URLSearchParams(qs);
}

const SIDEBAR_LABEL =
  'flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.07em] text-[#57534E]';

const SIDEBAR_SELECT =
  'h-10 px-3 bg-[#FAF8F4] border border-[#E8E3DA] rounded-[4px] text-xs text-[#171717] focus:outline-none focus:bg-white focus:border-[#B99A68] transition-colors';

export const SearchPage: React.FC = () => {
  const { route, navigate, publishedProperties } = useApp();
  const params = readParams(route);

  const [purpose, setPurpose] = useState(params.get('purpose') || 'all');
  const [locality, setLocality] = useState(params.get('locality') || '');
  const [category, setCategory] = useState(params.get('category') || '');
  const [searchText, setSearchText] = useState(params.get('q') || '');
  const [bedrooms, setBedrooms] = useState(params.get('bedrooms') || '');
  const [furnishing, setFurnishing] = useState(params.get('furnishing') || '');
  const [maxPrice, setMaxPrice] = useState(params.get('maxPrice') || '');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const initialView = params.get('view');
  const [viewMode, setViewMode] = useState<ViewMode>(
    initialView === 'map' || initialView === 'list' || initialView === 'grid'
      ? initialView
      : 'grid'
  );
  const [drawerOpen, setDrawerOpen] = useState(false);

  const headerTextRef = useStaggeredText<HTMLDivElement>('.search-reveal', 0.04);
  const headerGlowRef = useParallax<HTMLDivElement>(40);
  const sidebarRef = useMaskReveal<HTMLElement>('left', 0.05);
  const resultsRef = usePanelTransition<HTMLDivElement>(
    `${viewMode}-${purpose}-${locality}-${category}-${bedrooms}-${sortBy}`,
    { y: 12, duration: 0.42, blur: 4 }
  );

  const localities = useMemo(
    () => Array.from(new Set(publishedProperties.map((p) => p.locality))).sort(),
    [publishedProperties]
  );

  const categories = useMemo(
    () => Array.from(new Set(publishedProperties.map((p) => p.category))).sort(),
    [publishedProperties]
  );

  const purposeCounts = useMemo(() => {
    const counts: Record<string, number> = { all: publishedProperties.length };
    for (const p of publishedProperties) {
      counts[p.purpose] = (counts[p.purpose] || 0) + 1;
    }
    return counts;
  }, [publishedProperties]);

  const featuredCount = useMemo(
    () => publishedProperties.filter((p) => p.isFeatured).length,
    [publishedProperties]
  );

  const filtered = useMemo(() => {
    let list = [...publishedProperties];
    if (purpose !== 'all') list = list.filter((p) => p.purpose === purpose);
    if (locality) list = list.filter((p) => p.locality.toLowerCase() === locality.toLowerCase());
    if (category) list = list.filter((p) => p.category === category);
    if (furnishing) list = list.filter((p) => p.furnishing === furnishing);
    if (bedrooms) {
      const minBeds = Number(bedrooms);
      if (minBeds > 0) list = list.filter((p) => p.bedrooms >= minBeds);
    }
    if (maxPrice) {
      const cap = Number(maxPrice);
      if (cap > 0) list = list.filter((p) => p.priceNumeric <= cap);
    }
    if (searchText.trim()) {
      const q = searchText.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.society.toLowerCase().includes(q) ||
          p.address.toLowerCase().includes(q) ||
          p.locality.toLowerCase().includes(q) ||
          p.sector.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.code.toLowerCase().includes(q)
      );
    }

    if (sortBy === 'price-asc') list.sort((a, b) => a.priceNumeric - b.priceNumeric);
    if (sortBy === 'price-desc') list.sort((a, b) => b.priceNumeric - a.priceNumeric);
    if (sortBy === 'area-desc') list.sort((a, b) => b.carpetArea - a.carpetArea);
    if (sortBy === 'featured') {
      list.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
    }
    return list;
  }, [publishedProperties, purpose, locality, category, furnishing, bedrooms, maxPrice, searchText, sortBy]);

  const activeFilters = [
    purpose !== 'all'
      ? {
          label: PURPOSE_OPTIONS.find((o) => o.id === purpose)?.label || purpose.toUpperCase(),
          clear: () => setPurpose('all'),
        }
      : null,
    locality ? { label: locality, clear: () => setLocality('') } : null,
    category ? { label: category, clear: () => setCategory('') } : null,
    bedrooms ? { label: `${bedrooms}+ BHK`, clear: () => setBedrooms('') } : null,
    furnishing ? { label: furnishing, clear: () => setFurnishing('') } : null,
    maxPrice
      ? {
          label: `Max ₹${(
            Number(maxPrice) / (Number(maxPrice) >= 10000000 ? 10000000 : 100000)
          ).toFixed(1)}${Number(maxPrice) >= 10000000 ? ' Cr' : ' L'}`,
          clear: () => setMaxPrice(''),
        }
      : null,
    searchText ? { label: `"${searchText}"`, clear: () => setSearchText('') } : null,
  ].filter(Boolean) as { label: string; clear: () => void }[];

  const resetAll = () => {
    setPurpose('all');
    setLocality('');
    setCategory('');
    setSearchText('');
    setBedrooms('');
    setFurnishing('');
    setMaxPrice('');
    navigate('/properties');
  };

  const filterControls = (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <span className={SIDEBAR_LABEL}>
          <Layers className="w-3.5 h-3.5 text-[#967641]" aria-hidden="true" />
          Purpose
        </span>
        <div className="flex flex-col gap-1.5">
          {PURPOSE_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = purpose === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPurpose(opt.id)}
                className={`py-2 px-3 text-xs font-medium rounded-[4px] border inline-flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#171717] text-white border-[#171717]'
                    : 'bg-[#FAF8F4] text-[#57534E] border-[#E8E3DA] hover:text-[#171717] hover:border-[#B99A68]'
                }`}
              >
                <span className="inline-flex items-center gap-2 whitespace-nowrap">
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-[#D4BE98]' : 'text-[#967641]'}`}
                    aria-hidden="true"
                  />
                  {opt.label}
                </span>
                <span
                  className={`text-[10px] font-mono tabular-nums ${
                    active ? 'text-white/75' : 'text-[#8E8880]'
                  }`}
                >
                  {purposeCounts[opt.id] || 0}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <label className="flex flex-col gap-1.5">
        <span className={SIDEBAR_LABEL}>
          <MapPin className="w-3.5 h-3.5 text-[#967641]" aria-hidden="true" />
          Locality
        </span>
        <select
          value={locality}
          onChange={(e) => setLocality(e.target.value)}
          className={SIDEBAR_SELECT}
        >
          <option value="">All Localities</option>
          {localities.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1.5">
        <span className={SIDEBAR_LABEL}>
          <Building className="w-3.5 h-3.5 text-[#967641]" aria-hidden="true" />
          Property Type
        </span>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className={SIDEBAR_SELECT}
        >
          <option value="">All Types</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </label>

      <div className="flex flex-col gap-2">
        <span className={SIDEBAR_LABEL}>
          <BedDouble className="w-3.5 h-3.5 text-[#967641]" aria-hidden="true" />
          Bedrooms (BHK)
        </span>
        <div className="grid grid-cols-5 gap-1">
          {BHK_OPTIONS.map((opt) => {
            const active = bedrooms === opt.value;
            return (
              <button
                key={opt.label}
                type="button"
                onClick={() => setBedrooms(opt.value)}
                className={`h-9 rounded-[4px] border text-xs font-medium transition-colors tabular-nums cursor-pointer ${
                  active
                    ? 'bg-[#171717] text-white border-[#171717]'
                    : 'bg-[#FAF8F4] text-[#57534E] border-[#E8E3DA] hover:border-[#B99A68] hover:text-[#171717]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <label className="flex flex-col gap-1.5">
        <span className={SIDEBAR_LABEL}>
          <Sofa className="w-3.5 h-3.5 text-[#967641]" aria-hidden="true" />
          Furnishing
        </span>
        <select
          value={furnishing}
          onChange={(e) => setFurnishing(e.target.value)}
          className={SIDEBAR_SELECT}
        >
          <option value="">Any Furnishing</option>
          <option value="Fully Furnished">Fully Furnished</option>
          <option value="Semi-Furnished">Semi-Furnished</option>
          <option value="Unfurnished">Unfurnished</option>
        </select>
      </label>

      <label className="flex flex-col gap-1.5">
        <span className={SIDEBAR_LABEL}>
          <IndianRupee className="w-3.5 h-3.5 text-[#967641]" aria-hidden="true" />
          Max Budget
        </span>
        <select
          value={maxPrice}
          onChange={(e) => setMaxPrice(e.target.value)}
          className={SIDEBAR_SELECT}
        >
          <option value="">No Limit</option>
          <option value="100000">Up to ₹1 L/mo</option>
          <option value="25000000">Up to ₹2.5 Cr</option>
          <option value="40000000">Up to ₹4 Cr</option>
          <option value="80000000">Up to ₹8 Cr</option>
        </select>
      </label>

      <button
        type="button"
        onClick={resetAll}
        className="py-2.5 border border-[#E8E3DA] text-xs font-medium text-[#57534E] hover:text-[#171717] hover:border-[#171717] transition-colors rounded-[4px] inline-flex items-center justify-center gap-1.5 cursor-pointer"
      >
        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
        Reset All Filters
      </button>
    </div>
  );

  return (
    <PublicLayout>
      {/* Editorial Header */}
      <section className="relative pt-32 pb-12 bg-[#171717] text-white border-b border-white/10 overflow-hidden">
        <div
          ref={headerGlowRef}
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 w-[520px] h-[340px] rounded-full opacity-35"
          style={{
            background:
              'radial-gradient(circle, rgba(185,154,104,0.28) 0%, rgba(23,23,23,0) 70%)',
          }}
        />
        <div
          ref={headerTextRef}
          className="relative z-10 max-w-[1380px] mx-auto px-6 lg:px-10 flex flex-col md:flex-row md:items-end justify-between gap-6"
        >
          <div>
            <p className="search-reveal text-xs font-medium tracking-[0.18em] uppercase text-[#B99A68] mb-2">
              Property Portfolio
            </p>
            <h1 className="search-reveal font-display text-4xl sm:text-5xl font-medium tracking-[-0.02em] text-white">
              Discover Residences
            </h1>
            <p className="search-reveal text-sm text-white/65 mt-2 max-w-xl">
              Curated luxury apartments, penthouses, and Grade-A commercial mandates across Mumbai and Navi Mumbai.
            </p>
          </div>

          <div className="search-reveal flex flex-wrap items-center gap-5 sm:gap-6 border-t md:border-t-0 md:border-l border-white/15 pt-4 md:pt-0 md:pl-6 shrink-0">
            <div>
              <p className="font-display text-2xl font-medium text-white leading-none tabular-nums">
                {filtered.length}
              </p>
              <p className="text-[11px] uppercase tracking-[0.08em] text-white/60 mt-1">
                Matching
              </p>
            </div>
            <div>
              <p className="font-display text-2xl font-medium text-[#D4BE98] leading-none tabular-nums">
                {featuredCount}
              </p>
              <p className="text-[11px] uppercase tracking-[0.08em] text-white/60 mt-1">
                Featured
              </p>
            </div>
            <div>
              <p className="font-display text-2xl font-medium text-white leading-none tabular-nums">
                {localities.length}
              </p>
              <p className="text-[11px] uppercase tracking-[0.08em] text-white/60 mt-1">
                Enclaves
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-10 lg:py-12 flex flex-col lg:flex-row gap-8 items-start">
        {/* Desktop Filter Sidebar */}
        <aside
          ref={sidebarRef}
          className="hidden lg:block w-72 shrink-0 sticky top-28 bg-white border border-[#E8E3DA] rounded-[6px] p-6"
        >
          <div className="flex items-center justify-between gap-2 mb-5 pb-3 border-b border-[#EFECE6]">
            <p className="font-display text-lg font-medium text-[#171717] inline-flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-[#967641]" aria-hidden="true" />
              Refine Search
            </p>
            {activeFilters.length > 0 && (
              <span className="text-[11px] font-mono font-semibold text-[#755928] tabular-nums">
                {activeFilters.length} active
              </span>
            )}
          </div>
          {filterControls}
        </aside>

        {/* Main Results Column */}
        <div className="flex-1 min-w-0 w-full flex flex-col gap-5">
          {/* Quick Purpose Segmented Bar (Desktop & Mobile) */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {PURPOSE_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = purpose === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPurpose(opt.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-[4px] border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#171717] text-white border-[#171717]'
                      : 'bg-white text-[#57534E] border-[#E8E3DA] hover:border-[#B99A68] hover:text-[#171717]'
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 ${active ? 'text-[#D4BE98]' : 'text-[#967641]'}`}
                    aria-hidden="true"
                  />
                  <span>{opt.label}</span>
                  <span
                    className={`text-[10px] font-mono tabular-nums ${
                      active ? 'text-white/75' : 'text-[#8E8880]'
                    }`}
                  >
                    {purposeCounts[opt.id] || 0}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search & View Toolbar */}
          <div className="bg-white border border-[#E8E3DA] rounded-[6px] p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-0 w-full sm:min-w-[220px]">
              <Search
                className="w-4 h-4 text-[#8E8880] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Search tower, title, locality, sector, or code..."
                className="w-full h-10 pl-9 pr-9 bg-[#FAF8F4] border border-[#E8E3DA] rounded-[4px] text-xs text-[#171717] placeholder:text-[#969087] focus:outline-none focus:bg-white focus:border-[#B99A68] transition-colors"
              />
              {searchText && (
                <button
                  type="button"
                  onClick={() => setSearchText('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8E8880] hover:text-[#171717] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="lg:hidden h-10 px-3 border border-[#E8E3DA] bg-[#FAF8F4] rounded-[4px] text-xs font-medium text-[#171717] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#967641]" aria-hidden="true" />
                Filters
                {activeFilters.length > 0 && (
                  <span className="font-mono text-[10px] text-[#755928] tabular-nums">
                    ({activeFilters.length})
                  </span>
                )}
              </button>

              <div className="relative flex-1 sm:flex-initial min-w-0">
                <ArrowUpDown
                  className="w-3.5 h-3.5 text-[#967641] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  aria-label="Sort properties"
                  className="w-full h-10 pl-8 pr-3 bg-[#FAF8F4] border border-[#E8E3DA] rounded-[4px] text-xs text-[#171717] focus:outline-none focus:bg-white focus:border-[#B99A68] transition-colors"
                >
                  <option value="featured">Sort: Featured</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="area-desc">Area: Largest First</option>
                </select>
              </div>

              <div className="flex border border-[#E8E3DA] rounded-[4px] overflow-hidden shrink-0">
                {(
                  [
                    { id: 'grid', icon: LayoutGrid, label: 'Grid view' },
                    { id: 'list', icon: List, label: 'List view' },
                    { id: 'map', icon: MapIcon, label: 'Map view' },
                  ] as const
                ).map((m) => {
                  const Icon = m.icon;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setViewMode(m.id)}
                      title={m.label}
                      aria-label={m.label}
                      className={`w-10 h-10 flex items-center justify-center transition-colors cursor-pointer ${
                        viewMode === m.id
                          ? 'bg-[#171717] text-[#D4BE98]'
                          : 'bg-white text-[#77736D] hover:text-[#171717]'
                      }`}
                    >
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Active removable filter tags */}
          {activeFilters.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {activeFilters.map((f) => (
                <button
                  key={f.label}
                  type="button"
                  onClick={f.clear}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#E8E3DA] text-xs font-medium text-[#171717] hover:border-[#B99A68] rounded-[4px] transition-colors cursor-pointer"
                >
                  {f.label}
                  <X className="w-3 h-3 text-[#77736D]" aria-hidden="true" />
                </button>
              ))}
              <button
                type="button"
                onClick={resetAll}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#755928] hover:text-[#171717] ml-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                Clear all
              </button>
            </div>
          )}

          {/* Results */}
          <div ref={resultsRef}>
            {filtered.length === 0 ? (
              <div className="bg-white border border-[#E8E3DA] rounded-[6px] p-16 text-center flex flex-col items-center gap-4">
                <span className="w-12 h-12 rounded-[6px] bg-[#FAF8F4] border border-[#E8E3DA] flex items-center justify-center">
                  <Building2 className="w-6 h-6 text-[#967641]" aria-hidden="true" />
                </span>
                <p className="font-display text-2xl text-[#171717]">No matching residences found</p>
                <p className="text-sm text-[#77736D] max-w-md">
                  Try clearing a filter or broadening your locality search to view more available mandates.
                </p>
                <button
                  type="button"
                  onClick={resetAll}
                  className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#171717] text-white text-xs font-semibold uppercase tracking-[0.06em] rounded-[4px] hover:bg-[#B99A68] hover:text-[#171717] transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  Reset Filters
                </button>
              </div>
            ) : viewMode === 'map' ? (
              <InteractiveMap
                properties={filtered}
                selectedLocality={locality}
                onSelectLocality={setLocality}
              />
            ) : (
              <div
                className={
                  viewMode === 'grid'
                    ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6'
                    : 'flex flex-col gap-5'
                }
              >
                {filtered.map((p) => (
                  <PropertyCard key={p.id} property={p} layout={viewMode} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 lg:hidden flex justify-end"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            data-lenis-prevent
            className="w-80 max-w-[88vw] h-full bg-white p-6 overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6 pb-3 border-b border-[#EFECE6]">
              <h2 className="font-display text-xl inline-flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#967641]" aria-hidden="true" />
                Refine Search
              </h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close filters"
                className="cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            {filterControls}
          </div>
        </div>
      )}
    </PublicLayout>
  );
};
