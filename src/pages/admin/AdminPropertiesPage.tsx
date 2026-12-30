import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  Archive,
  ArrowUpDown,
  BedDouble,
  Building2,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileEdit,
  Handshake,
  IndianRupee,
  LayoutGrid,
  List,
  MapPin,
  Maximize2,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { CrmKpiCard } from '../../components/CrmKpiCard';
import { SafeImage } from '../../components/SafeImage';
import { StatusTag } from '../../components/StatusTag';
import { ListingStatusSelect } from '../../components/ListingStatusSelect';
import { useApp } from '../../context/AppContext';
import { exportToCsv } from '../../lib/utils';
import { usePanelTransition } from '../../hooks/useAnimations';
import {
  LISTING_STATUS_OPTIONS,
  LUX_PALETTE,
  getPurposeTone,
} from '../../lib/crmTheme';
import type { ListingStatus } from '../../types';

type SortOption = 'default' | 'price-desc' | 'price-asc' | 'area-desc';
type ViewMode = 'table' | 'grid';

function formatCompactCr(rupees: number): string {
  if (rupees <= 0) return '₹0';
  if (rupees >= 10000000) return `₹${(rupees / 10000000).toFixed(1)} Cr`;
  if (rupees >= 100000) return `₹${(rupees / 100000).toFixed(1)} L`;
  return `₹${Math.round(rupees).toLocaleString('en-IN')}`;
}

function getPurposeLabel(purpose: string): string {
  if (purpose === 'buy') return 'Sale';
  if (purpose === 'rent') return 'Rent';
  if (purpose === 'pg') return 'PG';
  return 'Commercial';
}

export const AdminPropertiesPage: React.FC = () => {
  const {
    properties,
    navigate,
    saveProperty,
    updatePropertyStatus,
    deleteProperty,
    bulkUpdateProperties,
    bulkDeleteProperties,
    showToast,
    route,
  } = useApp();

  const initialQ = useMemo(() => {
    const q = route.includes('?') ? new URLSearchParams(route.split('?')[1]).get('q') : '';
    return q || '';
  }, [route]);

  const [statusTab, setStatusTab] = useState<string>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [localityFilter, setLocalityFilter] = useState<string>('All');
  const [sortBy, setSortBy] = useState<SortOption>('default');
  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [search, setSearch] = useState<string>(initialQ);
  const [selected, setSelected] = useState<string[]>([]);
  const [confirmDeleteIds, setConfirmDeleteIds] = useState<string[] | null>(null);
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);
  const tablePanelRef = usePanelTransition<HTMLDivElement>(
    `${statusTab}-${categoryFilter}-${localityFilter}-${viewMode}-${sortBy}`,
    { y: 8, duration: 0.28, blur: 1 }
  );

  const localityOptions = useMemo(() => {
    const base = ['Vashi', 'Nerul', 'Seawoods', 'Powai', 'Kharghar', 'Thane', 'Ghansoli'];
    const set = new Set<string>(base);
    for (const p of properties) {
      if (p.locality?.trim()) set.add(p.locality.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [properties]);

  const inventoryStats = useMemo(() => {
    let published = 0;
    let draft = 0;
    let negotiating = 0;
    let closed = 0;
    let buyCount = 0;
    let otherCount = 0;
    let saleVolume = 0;
    let pricedSales = 0;

    for (const p of properties) {
      if (p.status === 'Published') published += 1;
      else if (p.status === 'Draft') draft += 1;
      else if (p.status === 'Under Negotiation') negotiating += 1;
      else if (p.status === 'Sold' || p.status === 'Rented') closed += 1;

      if (p.purpose === 'buy') {
        buyCount += 1;
        if (Number.isFinite(p.priceNumeric) && p.priceNumeric > 0) {
          saleVolume += p.priceNumeric;
          pricedSales += 1;
        }
      } else {
        otherCount += 1;
      }
    }

    return {
      published,
      draft,
      negotiating,
      closed,
      buyCount,
      otherCount,
      saleVolume,
      pricedSales,
    };
  }, [properties]);

  const filtered = useMemo(() => {
    const list = properties.filter((p) => {
      if (statusTab !== 'All' && p.status !== statusTab) {
        return false;
      }
      if (categoryFilter !== 'All' && p.purpose !== categoryFilter) return false;
      if (localityFilter !== 'All' && p.locality !== localityFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          p.title.toLowerCase().includes(q) ||
          p.code.toLowerCase().includes(q) ||
          p.locality.toLowerCase().includes(q) ||
          p.configuration.toLowerCase().includes(q)
        );
      }
      return true;
    });

    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => (b.priceNumeric || 0) - (a.priceNumeric || 0));
    }
    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => (a.priceNumeric || 0) - (b.priceNumeric || 0));
    }
    if (sortBy === 'area-desc') {
      return [...list].sort((a, b) => (b.carpetArea || 0) - (a.carpetArea || 0));
    }
    return list;
  }, [properties, statusTab, categoryFilter, localityFilter, search, sortBy]);

  const hasActiveFilters =
    statusTab !== 'All' ||
    categoryFilter !== 'All' ||
    localityFilter !== 'All' ||
    sortBy !== 'default' ||
    search.trim().length > 0;

  const resetFilters = () => {
    setStatusTab('All');
    setCategoryFilter('All');
    setLocalityFilter('All');
    setSortBy('default');
    setSearch('');
  };

  const handleStatusChange = async (id: string, nextStatus: ListingStatus) => {
    setUpdatingStatusId(id);
    try {
      await updatePropertyStatus(id, nextStatus);
    } finally {
      setUpdatingStatusId((prev) => (prev === id ? null : prev));
    }
  };

  const toggleSelect = (id: string) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleSelectAll = () => {
    if (filtered.length > 0 && selected.length === filtered.length) setSelected([]);
    else setSelected(filtered.map((p) => p.id));
  };

  const handleDuplicate = async (id: string) => {
    const orig = properties.find((p) => p.id === id);
    if (!orig) return;
    const { id: _id, createdBy: _cb, createdAt: _ca, updatedAt: _ua, ...rest } = orig;
    await saveProperty({
      ...rest,
      code: `${orig.code}-COPY`,
      title: `${orig.title} (Copy)`,
      slug: `${orig.slug}-copy-${Date.now().toString(36)}`,
      status: 'Draft',
    });
  };

  const handleExportCsv = () => {
    exportToCsv(
      'aurelia-properties.csv',
      ['Code', 'Title', 'Purpose', 'Locality', 'Price', 'Config', 'Carpet Area', 'Status'],
      filtered.map((p) => [
        p.code,
        p.title,
        p.purpose,
        p.locality,
        p.priceDisplay,
        p.configuration,
        p.carpetArea,
        p.status,
      ])
    );
    showToast('Properties CSV exported.');
  };

  const tabs = useMemo(
    () => [
      { id: 'All', label: 'All', count: properties.length, dot: '#171717', ring: false },
      ...LISTING_STATUS_OPTIONS.map((opt) => ({
        id: opt.value,
        label: opt.label,
        count: properties.filter((p) => p.status === opt.value).length,
        dot: opt.tabDot,
        ring: opt.value === 'Sold',
      })),
    ],
    [properties]
  );

  const handleConfirmDelete = async () => {
    if (!confirmDeleteIds) return;
    if (confirmDeleteIds.length === 1) {
      await deleteProperty(confirmDeleteIds[0]);
    } else {
      await bulkDeleteProperties(confirmDeleteIds);
    }
    setSelected([]);
    setConfirmDeleteIds(null);
  };

  return (
    <AdminLayout
      title="Properties Management"
      subtitle="Manage live mandates, drafts, pricing, availability status, and bulk publishing."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="lux-btn-ghost inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[4px] text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => navigate('/admin/properties/new')}
            className="lux-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-[4px] text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Add Property
          </button>
        </div>
      }
    >
      {/* 4 KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <CrmKpiCard
          label="Total Mandates"
          value={String(properties.length)}
          subtitle={`${inventoryStats.buyCount} sale · ${inventoryStats.otherCount} rent / comm.`}
          icon={Building2}
          accentColor={LUX_PALETTE.obsidian}
          subtitleColor="#57534E"
          onClick={() => {
            setStatusTab('All');
            setSelected([]);
          }}
        />
        <CrmKpiCard
          label="Published Live"
          value={String(inventoryStats.published)}
          subtitle={`${inventoryStats.draft} draft${inventoryStats.draft === 1 ? '' : 's'} queued`}
          icon={ShieldCheck}
          accentColor="#216E4E"
          subtitleColor="#1A593D"
          onClick={() => {
            setStatusTab('Published');
            setSelected([]);
          }}
        />
        <CrmKpiCard
          label="Under Negotiation"
          value={String(inventoryStats.negotiating)}
          subtitle={`${inventoryStats.closed} sold / rented`}
          icon={Handshake}
          accentColor="#5C549F"
          subtitleColor="#463F80"
          onClick={() => {
            setStatusTab('Under Negotiation');
            setSelected([]);
          }}
        />
        <CrmKpiCard
          label="Sale Volume"
          value={formatCompactCr(inventoryStats.saleVolume)}
          subtitle={`${inventoryStats.pricedSales} priced sale mandates`}
          icon={IndianRupee}
          accentColor={LUX_PALETTE.gold}
          subtitleColor={LUX_PALETTE.goldDeep}
          onClick={() => {
            setCategoryFilter('buy');
            setStatusTab('All');
            setSelected([]);
          }}
        />
      </div>

      <div className="bg-white border border-[#E8E3DA] rounded-[6px] overflow-hidden">
        {/* Status Tabs with sliding gold underline */}
        <div className="px-5 pt-2.5 border-b border-[#E8E3DA] flex items-center gap-0.5 overflow-x-auto">
          {tabs.map((tab) => {
            const active = statusTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setStatusTab(tab.id);
                  setSelected([]);
                }}
                className={`relative shrink-0 px-3 py-2.5 text-xs font-medium transition-colors whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer ${
                  active ? 'text-[#171717]' : 'text-[#77736D] hover:text-[#171717]'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    tab.ring ? 'ring-1 ring-[#B99A68]' : ''
                  }`}
                  style={{ backgroundColor: tab.dot }}
                  aria-hidden="true"
                />
                <span>{tab.label}</span>
                <span
                  className={`text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded-[3px] leading-none ${
                    active
                      ? 'bg-[#F7F1E5] text-[#755928]'
                      : 'bg-[#F4F2EE] text-[#77736D]'
                  }`}
                >
                  {tab.count}
                </span>
                {active && (
                  <motion.span
                    layoutId="props-tab-underline"
                    transition={{ type: 'spring', stiffness: 440, damping: 36 }}
                    className="absolute bottom-0 inset-x-0 h-[2px] bg-[#B99A68]"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Filters, Sort & View Toggle */}
        <div className="p-4 border-b border-[#EFECE6] flex flex-wrap items-center gap-2.5 bg-[#FAF8F4]">
          <div className="relative flex-1 min-w-0 w-full sm:min-w-[220px]">
            <Search
              className="w-3.5 h-3.5 text-[#8E8880] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, ID, locality, or BHK..."
              aria-label="Search properties"
              className="w-full pl-9 pr-8 py-2 rounded-[4px] bg-white border border-[#E8E3DA] text-xs text-[#171717] placeholder:text-[#8E8880] focus:outline-none focus:border-[#B99A68] transition-colors"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear property search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8E8880] hover:text-[#171717] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="px-3 py-2 rounded-[4px] bg-white border border-[#E8E3DA] text-xs text-[#171717] focus:outline-none focus:border-[#B99A68] cursor-pointer"
          >
            <option value="All">All Categories</option>
            <option value="buy">Residential Sale</option>
            <option value="rent">Residential Rent</option>
            <option value="pg">PG / Co-living</option>
            <option value="commercial">Commercial</option>
          </select>

          <select
            value={localityFilter}
            onChange={(e) => setLocalityFilter(e.target.value)}
            aria-label="Filter by locality"
            className="px-3 py-2 rounded-[4px] bg-white border border-[#E8E3DA] text-xs text-[#171717] focus:outline-none focus:border-[#B99A68] cursor-pointer"
          >
            <option value="All">All Localities</option>
            {localityOptions.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>

          <div className="relative">
            <ArrowUpDown
              className="w-3.5 h-3.5 text-[#8E8880] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort properties"
              className="pl-8 pr-3 py-2 rounded-[4px] bg-white border border-[#E8E3DA] text-xs text-[#171717] focus:outline-none focus:border-[#B99A68] cursor-pointer"
            >
              <option value="default">Default Order</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="area-desc">Area: Largest First</option>
            </select>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-[4px] text-xs font-medium text-[#755928] hover:text-[#171717] hover:bg-[#EFECE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              Reset
            </button>
          )}

          <div className="ml-auto inline-flex p-0.5 rounded-[4px] bg-[#EFECE6] border border-[#E8E3DA] shrink-0">
            {(
              [
                { id: 'table', label: 'Table', Icon: List },
                { id: 'grid', label: 'Cards', Icon: LayoutGrid },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = viewMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setViewMode(id)}
                  aria-label={`${label} view`}
                  aria-pressed={active}
                  className={`relative inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[3px] text-[11px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                    active ? 'text-[#F7F5F0]' : 'text-[#57534E] hover:text-[#171717]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="props-view-pill"
                      transition={{ type: 'spring', stiffness: 440, damping: 36 }}
                      className="absolute inset-0 rounded-[3px] bg-[#171717]"
                    />
                  )}
                  <Icon className="w-3.5 h-3.5 relative z-10" aria-hidden="true" />
                  <span className="relative z-10 hidden sm:inline">{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bulk Actions Bar */}
        <AnimatePresence>
          {selected.length > 0 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden border-b border-[#DAC69E] bg-[#F7F1E5]"
            >
              <div className="px-5 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                <span className="inline-flex items-center gap-3 font-semibold text-[#755928] tabular-nums">
                  <span>
                    {selected.length} {selected.length === 1 ? 'property' : 'properties'} selected
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelected([])}
                    className="inline-flex items-center gap-1 font-medium text-[#77736D] hover:text-[#171717] underline underline-offset-2 cursor-pointer"
                  >
                    <X className="w-3 h-3" aria-hidden="true" />
                    Clear
                  </button>
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      void bulkUpdateProperties(selected, 'Published');
                      setSelected([]);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] bg-[#216E4E] text-white font-medium hover:bg-[#1A593D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Bulk Publish
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void bulkUpdateProperties(selected, 'Draft');
                      setSelected([]);
                    }}
                    className="lux-btn-ghost inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <FileEdit className="w-3.5 h-3.5" aria-hidden="true" />
                    Move to Draft
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void bulkUpdateProperties(selected, 'Archived');
                      setSelected([]);
                    }}
                    className="lux-btn-ghost inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                    Bulk Archive
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteIds(selected)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] bg-[#A62626] text-white font-medium hover:bg-[#8C2525] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Bulk Delete
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Results Meta Line */}
        <div className="px-5 py-2 border-b border-[#EFECE6] bg-white flex items-center justify-between text-[11px] text-[#77736D]">
          <span className="tabular-nums">
            Showing <strong className="text-[#171717]">{filtered.length}</strong> of{' '}
            <strong className="text-[#171717]">{properties.length}</strong> mandates
          </span>
          {viewMode === 'grid' && filtered.length > 0 && (
            <label className="inline-flex items-center gap-2 cursor-pointer text-[#57534E]">
              <input
                type="checkbox"
                checked={filtered.length > 0 && selected.length === filtered.length}
                onChange={toggleSelectAll}
                className="accent-[#171717] rounded-[2px]"
              />
              Select all visible
            </label>
          )}
        </div>

        {/* View Content */}
        <div ref={tablePanelRef}>
          {viewMode === 'table' ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1060px] text-left text-xs">
                <thead className="bg-[#F7F5F0] border-b border-[#E8E3DA] text-[#77736D] uppercase tracking-[0.05em] text-[10px]">
                  <tr>
                    <th className="py-3 pl-5 pr-3 w-10">
                      <input
                        type="checkbox"
                        checked={filtered.length > 0 && selected.length === filtered.length}
                        onChange={toggleSelectAll}
                        aria-label="Select all properties"
                        className="accent-[#171717] rounded-[2px]"
                      />
                    </th>
                    <th className="py-3 pr-4 font-semibold min-w-[250px]">Property</th>
                    <th className="py-3 pr-4 font-semibold whitespace-nowrap">ID</th>
                    <th className="py-3 pr-4 font-semibold whitespace-nowrap">Category</th>
                    <th className="py-3 pr-4 font-semibold whitespace-nowrap">Location</th>
                    <th className="py-3 pr-4 font-semibold whitespace-nowrap">Price</th>
                    <th className="py-3 pr-4 font-semibold whitespace-nowrap">Config &amp; Area</th>
                    <th className="py-3 pr-4 font-semibold w-[195px]">Status</th>
                    <th className="py-3 pr-5 text-right font-semibold w-[148px]">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE6]">
                  {filtered.map((p) => (
                    <tr key={p.id} className="lux-row-interactive">
                      <td className="py-3.5 pl-5 pr-3 align-middle">
                        <input
                          type="checkbox"
                          checked={selected.includes(p.id)}
                          onChange={() => toggleSelect(p.id)}
                          aria-label={`Select ${p.title}`}
                          className="accent-[#171717] rounded-[2px]"
                        />
                      </td>
                      <td className="py-3.5 pr-4 align-middle">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-14 h-10 rounded-[4px] overflow-hidden shrink-0 bg-[#EFECE6] border border-[#E8E3DA]">
                            <SafeImage
                              src={p.imageUrl}
                              alt={p.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => navigate(`/properties/${p.id}`)}
                              className="font-semibold text-[#171717] hover:text-[#755928] text-left leading-snug line-clamp-1 transition-colors cursor-pointer flex items-center gap-1.5"
                            >
                              <span className="truncate">{p.title}</span>
                              {p.isFeatured && (
                                <Star
                                  className="w-3 h-3 text-[#B99A68] fill-[#B99A68] shrink-0"
                                  aria-label="Featured listing"
                                />
                              )}
                            </button>
                            {p.furnishing && (
                              <span className="text-[10px] text-[#77736D] block mt-0.5 truncate">
                                {p.furnishing}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 pr-4 align-middle font-mono text-[11px] text-[#77736D] tabular-nums whitespace-nowrap">
                        {p.code}
                      </td>
                      <td className="py-3.5 pr-4 align-middle">
                        <StatusTag
                          tone={getPurposeTone(p.purpose)}
                          label={getPurposeLabel(p.purpose)}
                          compact
                        />
                      </td>
                      <td className="py-3.5 pr-4 align-middle text-[#57534E] whitespace-nowrap">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-[#B99A68] shrink-0" aria-hidden="true" />
                          {p.locality}
                        </span>
                      </td>
                      <td className="py-3.5 pr-4 align-middle font-semibold text-[#171717] tabular-nums whitespace-nowrap">
                        {p.priceDisplay}
                      </td>
                      <td className="py-3.5 pr-4 align-middle text-[#6B665F] tabular-nums whitespace-nowrap">
                        <span className="inline-flex items-center gap-2">
                          <span className="inline-flex items-center gap-1">
                            <BedDouble className="w-3 h-3 text-[#8E8880]" aria-hidden="true" />
                            {p.configuration}
                          </span>
                          <span className="text-[#D7D2C9]">·</span>
                          <span className="inline-flex items-center gap-1">
                            <Maximize2 className="w-3 h-3 text-[#8E8880]" aria-hidden="true" />
                            {p.carpetArea} sf
                          </span>
                        </span>
                      </td>
                      <td className="py-3.5 pr-4 align-middle">
                        <ListingStatusSelect
                          value={p.status}
                          ariaLabel={`Status for ${p.title}`}
                          isUpdating={updatingStatusId === p.id}
                          onChange={(nextStatus) => handleStatusChange(p.id, nextStatus)}
                        />
                      </td>
                      <td className="py-3.5 pr-5 align-middle">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => navigate(`/properties/${p.id}`)}
                            title="View public listing"
                            aria-label={`View ${p.title}`}
                            className="w-8 h-8 rounded-[4px] hover:bg-[#F2EFE8] flex items-center justify-center text-[#57534E] hover:text-[#171717] transition-colors cursor-pointer"
                          >
                            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate(`/admin/properties/${p.id}/edit`)}
                            title="Edit listing"
                            aria-label={`Edit ${p.title}`}
                            className="w-8 h-8 rounded-[4px] hover:bg-[#F2EFE8] flex items-center justify-center text-[#57534E] hover:text-[#171717] transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDuplicate(p.id)}
                            title="Duplicate as Draft"
                            aria-label={`Duplicate ${p.title}`}
                            className="w-8 h-8 rounded-[4px] hover:bg-[#F2EFE8] flex items-center justify-center text-[#57534E] hover:text-[#755928] transition-colors cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteIds([p.id])}
                            title="Delete listing"
                            aria-label={`Delete ${p.title}`}
                            className="w-8 h-8 rounded-[4px] hover:bg-[#FAECEC] flex items-center justify-center text-[#57534E] hover:text-[#A62626] transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={9} className="py-14 text-center text-[#77736D]">
                        <div className="flex flex-col items-center gap-2">
                          <span className="w-10 h-10 rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] flex items-center justify-center text-[#8E8880]">
                            <Building2 className="w-5 h-5" aria-hidden="true" />
                          </span>
                          <p className="text-sm font-medium text-[#171717]">
                            No mandates match the current filters
                          </p>
                          <p className="text-xs text-[#77736D]">
                            Adjust your search criteria or reset filters to view the full portfolio.
                          </p>
                          {hasActiveFilters && (
                            <button
                              type="button"
                              onClick={resetFilters}
                              className="mt-2 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-[4px] border border-[#E8E3DA] bg-[#FAF8F4] text-xs font-medium text-[#171717] hover:border-[#B99A68] transition-colors cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" aria-hidden="true" />
                              Reset Filters
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-4">
              {filtered.length === 0 ? (
                <div className="py-14 text-center text-[#77736D] flex flex-col items-center gap-2">
                  <span className="w-10 h-10 rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] flex items-center justify-center text-[#8E8880]">
                    <Building2 className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <p className="text-sm font-medium text-[#171717]">
                    No mandates match the current filters
                  </p>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="mt-2 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-[4px] border border-[#E8E3DA] bg-[#FAF8F4] text-xs font-medium text-[#171717] hover:border-[#B99A68] transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" aria-hidden="true" />
                      Reset Filters
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {filtered.map((p) => {
                    const isSelected = selected.includes(p.id);
                    return (
                      <article
                        key={p.id}
                        className={`lux-card-interactive rounded-[6px] bg-white border overflow-hidden flex flex-col transition-colors ${
                          isSelected ? 'border-[#B99A68]' : 'border-[#E8E3DA]'
                        }`}
                      >
                        <div className="relative aspect-[16/10] bg-[#EFECE6] border-b border-[#E8E3DA] overflow-hidden">
                          <SafeImage
                            src={p.imageUrl}
                            alt={p.title}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute top-2.5 left-2.5 flex items-center gap-2">
                            <label className="w-6 h-6 rounded-[4px] bg-white/95 border border-[#E8E3DA] flex items-center justify-center cursor-pointer">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => toggleSelect(p.id)}
                                aria-label={`Select ${p.title}`}
                                className="accent-[#171717] rounded-[2px]"
                              />
                            </label>
                          </div>
                          <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                            {p.isFeatured && (
                              <span
                                className="w-6 h-6 rounded-[4px] bg-[#171717]/90 text-[#DAC69E] flex items-center justify-center border border-[#B99A68]/50"
                                title="Featured listing"
                              >
                                <Star className="w-3 h-3 fill-[#DAC69E]" aria-hidden="true" />
                              </span>
                            )}
                            <StatusTag
                              tone={getPurposeTone(p.purpose)}
                              label={getPurposeLabel(p.purpose)}
                              compact
                            />
                          </div>
                        </div>

                        <div className="p-4 flex flex-col gap-3 flex-1">
                          <div className="flex items-center justify-between gap-2 text-[11px] text-[#77736D]">
                            <span className="font-mono tabular-nums">{p.code}</span>
                            <span className="inline-flex items-center gap-1 truncate">
                              <MapPin
                                className="w-3 h-3 text-[#B99A68] shrink-0"
                                aria-hidden="true"
                              />
                              {p.locality}
                            </span>
                          </div>

                          <div className="flex flex-col gap-1">
                            <button
                              type="button"
                              onClick={() => navigate(`/properties/${p.id}`)}
                              className="font-display text-lg leading-snug font-medium text-[#171717] hover:text-[#755928] text-left line-clamp-1 transition-colors cursor-pointer"
                            >
                              {p.title}
                            </button>
                            <p className="font-display text-xl font-medium text-[#171717] tabular-nums">
                              {p.priceDisplay}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#6B665F] tabular-nums">
                            <span className="inline-flex items-center gap-1">
                              <BedDouble className="w-3.5 h-3.5 text-[#8E8880]" aria-hidden="true" />
                              {p.configuration}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Maximize2 className="w-3.5 h-3.5 text-[#8E8880]" aria-hidden="true" />
                              {p.carpetArea} sf
                            </span>
                            {p.furnishing && (
                              <span className="text-[#77736D] truncate">{p.furnishing}</span>
                            )}
                          </div>

                          <div className="pt-1 mt-auto">
                            <ListingStatusSelect
                              value={p.status}
                              ariaLabel={`Status for ${p.title}`}
                              isUpdating={updatingStatusId === p.id}
                              onChange={(nextStatus) => handleStatusChange(p.id, nextStatus)}
                            />
                          </div>
                        </div>

                        <div className="px-4 py-2.5 bg-[#FAF8F4] border-t border-[#EFECE6] flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => navigate(`/properties/${p.id}`)}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#57534E] hover:text-[#171717] transition-colors cursor-pointer"
                          >
                            <ExternalLink className="w-3 h-3" aria-hidden="true" />
                            Preview
                          </button>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => navigate(`/admin/properties/${p.id}/edit`)}
                              title="Edit listing"
                              aria-label={`Edit ${p.title}`}
                              className="w-7 h-7 rounded-[4px] hover:bg-[#EFECE6] flex items-center justify-center text-[#57534E] hover:text-[#171717] transition-colors cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDuplicate(p.id)}
                              title="Duplicate as Draft"
                              aria-label={`Duplicate ${p.title}`}
                              className="w-7 h-7 rounded-[4px] hover:bg-[#EFECE6] flex items-center justify-center text-[#57534E] hover:text-[#755928] transition-colors cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteIds([p.id])}
                              title="Delete listing"
                              aria-label={`Delete ${p.title}`}
                              className="w-7 h-7 rounded-[4px] hover:bg-[#FAECEC] flex items-center justify-center text-[#57534E] hover:text-[#A62626] transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Confirm Delete Modal */}
      <AnimatePresence>
        {confirmDeleteIds && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
            onClick={() => setConfirmDeleteIds(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-md w-full bg-white border border-[#E8E3DA] rounded-[6px] p-6 flex flex-col gap-4 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-[4px] bg-[#FAECEC] border border-[#EBCBCB] text-[#A62626] flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <h2 className="font-display text-xl font-medium text-[#171717]">
                    Delete Selected {confirmDeleteIds.length === 1 ? 'Property' : 'Properties'}?
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteIds(null)}
                  aria-label="Close modal"
                  className="w-8 h-8 rounded-[4px] hover:bg-[#F2EFE8] flex items-center justify-center text-[#57534E] hover:text-[#171717] cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
              <p className="text-sm text-[#57534E] leading-relaxed">
                This will permanently remove{' '}
                <strong className="text-[#171717] tabular-nums">{confirmDeleteIds.length}</strong>{' '}
                {confirmDeleteIds.length === 1 ? 'listing' : 'listings'} from the database. This
                action cannot be undone.
              </p>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteIds(null)}
                  className="lux-btn-ghost px-4 py-2 rounded-[4px] text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void handleConfirmDelete()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[4px] bg-[#A62626] text-white text-xs font-medium hover:bg-[#8C2525] transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Confirm Delete
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AdminLayout>
  );
};
