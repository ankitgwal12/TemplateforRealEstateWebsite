import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AdminLayout } from '../../components/AdminLayout';
import { SafeImage } from '../../components/SafeImage';
import { StatusTag } from '../../components/StatusTag';
import { useApp } from '../../context/AppContext';
import { exportToCsv } from '../../lib/utils';
import { usePanelTransition } from '../../hooks/useAnimations';
import {
  LISTING_STATUS_TONE,
  getPurposeTone,
  getToneBadgeStyle,
} from '../../lib/crmTheme';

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
  const [search, setSearch] = useState<string>(initialQ);
  const [selected, setSelected] = useState<string[]>([]);
  const [confirmDeleteIds, setConfirmDeleteIds] = useState<string[] | null>(null);
  const tablePanelRef = usePanelTransition<HTMLDivElement>(
    `${statusTab}-${categoryFilter}-${localityFilter}`,
    { y: 10, duration: 0.32, blur: 1.5 }
  );

  const filtered = useMemo(() => {
    return properties.filter((p) => {
      if (statusTab === 'Sold / Rented') {
        if (p.status !== 'Sold' && p.status !== 'Rented') return false;
      } else if (statusTab !== 'All' && p.status !== statusTab) {
        return false;
      }
      if (categoryFilter !== 'All' && p.purpose !== categoryFilter) return false;
      if (localityFilter !== 'All' && p.locality !== localityFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          p.title.toLowerCase().includes(q) ||
          p.code.toLowerCase().includes(q) ||
          p.locality.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [properties, statusTab, categoryFilter, localityFilter, search]);

  const toggleSelect = (id: string) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleSelectAll = () => {
    if (selected.length === filtered.length) setSelected([]);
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

  const tabs = [
    { id: 'All', label: `All`, count: properties.length, dot: '#171717' },
    {
      id: 'Published',
      label: 'Published',
      count: properties.filter((p) => p.status === 'Published').length,
      dot: LISTING_STATUS_TONE.Published.accent,
    },
    {
      id: 'Draft',
      label: 'Draft',
      count: properties.filter((p) => p.status === 'Draft').length,
      dot: LISTING_STATUS_TONE.Draft.accent,
    },
    {
      id: 'Under Negotiation',
      label: 'Under Negotiation',
      count: properties.filter((p) => p.status === 'Under Negotiation').length,
      dot: LISTING_STATUS_TONE['Under Negotiation'].accent,
    },
    {
      id: 'Sold / Rented',
      label: 'Sold / Rented',
      count: properties.filter((p) => p.status === 'Sold' || p.status === 'Rented').length,
      dot: LISTING_STATUS_TONE.Rented.accent,
    },
  ];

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
      subtitle="Manage live listings, drafts, pricing, availability status, and bulk actions."
      actions={
        <button
          type="button"
          onClick={handleExportCsv}
          className="lux-btn-ghost inline-flex items-center gap-1.5 px-4 py-2 rounded-[4px] text-xs font-medium whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-[16px]">download</span>
          Export CSV
        </button>
      }
    >
      <div className="bg-white border border-[#E8E3DA] rounded-[6px] overflow-hidden">
        {/* Status Tabs with sliding gold underline */}
        <div className="px-5 pt-3 border-b border-[#E8E3DA] flex flex-wrap items-center gap-1 overflow-x-auto">
          {tabs.map((tab) => {
            const active = statusTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusTab(tab.id)}
                className={`relative px-3.5 py-2.5 text-xs font-medium transition-colors whitespace-nowrap inline-flex items-center gap-2 ${
                  active ? 'text-[#171717]' : 'text-[#77736D] hover:text-[#171717]'
                }`}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: tab.dot }}
                  aria-hidden="true"
                />
                <span>{tab.label}</span>
                <span className="text-[11px] text-[#77736D] tabular-nums">({tab.count})</span>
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

        {/* Filters */}
        <div className="p-4 border-b border-[#EFECE6] flex flex-wrap items-center gap-3 bg-[#FAF8F4]">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, ID, or locality..."
            className="flex-1 min-w-[200px] px-3 py-2 rounded-[4px] bg-white border border-[#E8E3DA] text-xs text-[#171717] placeholder:text-[#8E8880] focus:outline-none focus:border-[#B99A68] transition-colors"
          />
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 rounded-[4px] bg-white border border-[#E8E3DA] text-xs text-[#171717] focus:outline-none focus:border-[#B99A68]"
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
            className="px-3 py-2 rounded-[4px] bg-white border border-[#E8E3DA] text-xs text-[#171717] focus:outline-none focus:border-[#B99A68]"
          >
            <option value="All">All Localities</option>
            <option value="Vashi">Vashi</option>
            <option value="Nerul">Nerul</option>
            <option value="Seawoods">Seawoods</option>
            <option value="Powai">Powai</option>
            <option value="Kharghar">Kharghar</option>
            <option value="Ghansoli">Ghansoli</option>
          </select>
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
                <span className="font-semibold text-[#755928] tabular-nums">
                  {selected.length} {selected.length === 1 ? 'property' : 'properties'} selected
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      void bulkUpdateProperties(selected, 'Published');
                      setSelected([]);
                    }}
                    className="px-3 py-1.5 rounded-[4px] bg-[#216E4E] text-white font-medium hover:bg-[#1A593D] transition-colors"
                  >
                    Bulk Publish
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void bulkUpdateProperties(selected, 'Archived');
                      setSelected([]);
                    }}
                    className="lux-btn-ghost px-3 py-1.5 rounded-[4px] font-medium"
                  >
                    Bulk Archive
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteIds(selected)}
                    className="px-3 py-1.5 rounded-[4px] bg-[#A62626] text-white font-medium hover:bg-[#8C2525] transition-colors"
                  >
                    Bulk Delete
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Table */}
        <div ref={tablePanelRef} className="overflow-x-auto">
          <table className="w-full text-left text-xs">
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
                <th className="py-3 pr-4 font-semibold">Property</th>
                <th className="py-3 pr-4 font-semibold">ID</th>
                <th className="py-3 pr-4 font-semibold">Category</th>
                <th className="py-3 pr-4 font-semibold">Location</th>
                <th className="py-3 pr-4 font-semibold">Price</th>
                <th className="py-3 pr-4 font-semibold">Config</th>
                <th className="py-3 pr-4 font-semibold">Status</th>
                <th className="py-3 pr-5 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE6]">
              {filtered.map((p) => {
                const statusTone = LISTING_STATUS_TONE[p.status];
                return (
                  <tr key={p.id} className="lux-row-interactive">
                    <td className="py-3 pl-5 pr-3">
                      <input
                        type="checkbox"
                        checked={selected.includes(p.id)}
                        onChange={() => toggleSelect(p.id)}
                        aria-label={`Select ${p.title}`}
                        className="accent-[#171717] rounded-[2px]"
                      />
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-9 rounded-[4px] overflow-hidden shrink-0 bg-[#EFECE6] border border-[#E8E3DA]">
                          <SafeImage
                            src={p.imageUrl}
                            alt={p.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => navigate(`/properties/${p.id}`)}
                          className="font-semibold text-[#171717] hover:text-[#755928] text-left transition-colors"
                        >
                          {p.title}
                        </button>
                      </div>
                    </td>
                    <td className="py-3 pr-4 font-mono text-[11px] text-[#77736D] tabular-nums">
                      {p.code}
                    </td>
                    <td className="py-3 pr-4">
                      <StatusTag
                        tone={getPurposeTone(p.purpose)}
                        label={
                          p.purpose === 'buy'
                            ? 'Sale'
                            : p.purpose === 'rent'
                              ? 'Rent'
                              : p.purpose === 'pg'
                                ? 'PG'
                                : 'Commercial'
                        }
                        compact
                      />
                    </td>
                    <td className="py-3 pr-4 text-[#57534E]">{p.locality}</td>
                    <td className="py-3 pr-4 font-semibold text-[#171717] tabular-nums whitespace-nowrap">
                      {p.priceDisplay}
                    </td>
                    <td className="py-3 pr-4 text-[#77736D] tabular-nums whitespace-nowrap">
                      {p.configuration} · {p.carpetArea} sf
                    </td>
                    <td className="py-3 pr-4">
                      <select
                        value={p.status}
                        onChange={(e) =>
                          void updatePropertyStatus(p.id, e.target.value as typeof p.status)
                        }
                        aria-label={`Status for ${p.title}`}
                        className="rounded-[4px] border px-2 py-1 text-[11px] font-medium focus:outline-none focus:ring-1 focus:ring-[#B99A68] transition-colors cursor-pointer"
                        style={getToneBadgeStyle(statusTone)}
                      >
                        <option value="Published">Published</option>
                        <option value="Draft">Draft</option>
                        <option value="Under Negotiation">Under Negotiation</option>
                        <option value="Sold">Sold</option>
                        <option value="Rented">Rented</option>
                        <option value="Archived">Archived</option>
                      </select>
                    </td>
                    <td className="py-3 pr-5">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => navigate(`/admin/properties/${p.id}/edit`)}
                          title="Edit"
                          className="w-8 h-8 rounded-[4px] hover:bg-[#F2EFE8] flex items-center justify-center text-[#57534E] hover:text-[#171717] transition-colors"
                        >
                          <span className="material-symbols-outlined text-[17px]">edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDuplicate(p.id)}
                          title="Duplicate as Draft"
                          className="w-8 h-8 rounded-[4px] hover:bg-[#F2EFE8] flex items-center justify-center text-[#57534E] hover:text-[#755928] transition-colors"
                        >
                          <span className="material-symbols-outlined text-[17px]">content_copy</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteIds([p.id])}
                          title="Delete"
                          className="w-8 h-8 rounded-[4px] hover:bg-[#FAECEC] flex items-center justify-center text-[#57534E] hover:text-[#A62626] transition-colors"
                        >
                          <span className="material-symbols-outlined text-[17px]">delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-[#77736D]">
                    No properties match the current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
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
              <h2 className="font-display text-xl font-medium text-[#171717]">
                Delete Selected {confirmDeleteIds.length === 1 ? 'Property' : 'Properties'}?
              </h2>
              <p className="text-sm text-[#57534E]">
                This will permanently remove {confirmDeleteIds.length}{' '}
                {confirmDeleteIds.length === 1 ? 'listing' : 'listings'} from Firestore.
              </p>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteIds(null)}
                  className="lux-btn-ghost px-4 py-2 rounded-[4px] text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void handleConfirmDelete()}
                  className="px-4 py-2 rounded-[4px] bg-[#A62626] text-white text-xs font-medium hover:bg-[#8C2525] transition-colors"
                >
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
