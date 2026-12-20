import React, { useMemo, useState } from 'react';
import { AdminLayout } from '../../components/AdminLayout';
import { SafeImage } from '../../components/SafeImage';
import { useApp } from '../../context/AppContext';
import { exportToCsv } from '../../lib/utils';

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
    { id: 'All', label: `All (${properties.length})` },
    {
      id: 'Published',
      label: `Published (${properties.filter((p) => p.status === 'Published').length})`,
    },
    { id: 'Draft', label: `Draft (${properties.filter((p) => p.status === 'Draft').length})` },
    {
      id: 'Under Negotiation',
      label: `Under Negotiation (${properties.filter((p) => p.status === 'Under Negotiation').length})`,
    },
    {
      id: 'Sold / Rented',
      label: `Sold / Rented (${properties.filter((p) => p.status === 'Sold' || p.status === 'Rented').length})`,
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
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-xs font-medium text-on-surface hover:bg-surface-container whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-[16px]">download</span>
          Export CSV
        </button>
      }
    >
      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden">
        {/* Status Tabs */}
        <div className="px-5 pt-4 border-b border-outline-variant flex flex-wrap items-center gap-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusTab(tab.id)}
              className={`px-3.5 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${
                statusTab === tab.id
                  ? 'border-primary text-primary'
                  : 'border-transparent text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Filters */}
        <div className="p-4 border-b border-outline-variant/60 flex flex-wrap items-center gap-3">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, ID, or locality..."
            className="flex-1 min-w-[200px] px-3 py-2 rounded-lg bg-surface-container-low border border-outline-variant text-xs focus:outline-none focus:border-primary"
          />
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 rounded-lg bg-surface-container-low border border-outline-variant text-xs"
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
            className="px-3 py-2 rounded-lg bg-surface-container-low border border-outline-variant text-xs"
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
        {selected.length > 0 && (
          <div className="px-5 py-2.5 bg-secondary-container/60 border-b border-outline-variant flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="font-medium text-primary tabular-nums">
              {selected.length} properties selected
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  void bulkUpdateProperties(selected, 'Published');
                  setSelected([]);
                }}
                className="px-3 py-1.5 rounded-lg bg-primary text-on-primary font-medium"
              >
                Bulk Publish
              </button>
              <button
                type="button"
                onClick={() => {
                  void bulkUpdateProperties(selected, 'Archived');
                  setSelected([]);
                }}
                className="px-3 py-1.5 rounded-lg border border-outline-variant bg-surface-container-lowest font-medium"
              >
                Bulk Archive
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteIds(selected)}
                className="px-3 py-1.5 rounded-lg bg-error text-on-error font-medium"
              >
                Bulk Delete
              </button>
            </div>
          </div>
        )}

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-container-low border-b border-outline-variant text-on-surface-variant">
              <tr>
                <th className="py-3 pl-5 pr-3 w-10">
                  <input
                    type="checkbox"
                    checked={filtered.length > 0 && selected.length === filtered.length}
                    onChange={toggleSelectAll}
                    aria-label="Select all properties"
                    className="accent-primary rounded"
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
            <tbody className="divide-y divide-outline-variant/50">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-surface-container-low/60">
                  <td className="py-3 pl-5 pr-3">
                    <input
                      type="checkbox"
                      checked={selected.includes(p.id)}
                      onChange={() => toggleSelect(p.id)}
                      aria-label={`Select ${p.title}`}
                      className="accent-primary rounded"
                    />
                  </td>
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-9 rounded-lg overflow-hidden shrink-0 bg-surface-container">
                        <SafeImage src={p.imageUrl} alt={p.title} className="w-full h-full object-cover" />
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate(`/properties/${p.id}`)}
                        className="font-semibold text-on-surface hover:text-primary text-left"
                      >
                        {p.title}
                      </button>
                    </div>
                  </td>
                  <td className="py-3 pr-4 text-on-surface-variant tabular-nums">{p.code}</td>
                  <td className="py-3 pr-4 capitalize">{p.purpose}</td>
                  <td className="py-3 pr-4 text-on-surface-variant">{p.locality}</td>
                  <td className="py-3 pr-4 font-semibold text-primary tabular-nums">
                    {p.priceDisplay}
                  </td>
                  <td className="py-3 pr-4 text-on-surface-variant tabular-nums">
                    {p.configuration} · {p.carpetArea} sf
                  </td>
                  <td className="py-3 pr-4">
                    <select
                      value={p.status}
                      onChange={(e) =>
                        void updatePropertyStatus(p.id, e.target.value as typeof p.status)
                      }
                      aria-label={`Status for ${p.title}`}
                      className="rounded-md border border-outline-variant bg-surface-container-low px-2 py-1 text-[11px] font-medium"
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
                        className="w-8 h-8 rounded-lg hover:bg-surface-container flex items-center justify-center text-on-surface-variant hover:text-primary"
                      >
                        <span className="material-symbols-outlined text-[17px]">edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDuplicate(p.id)}
                        title="Duplicate as Draft"
                        className="w-8 h-8 rounded-lg hover:bg-surface-container flex items-center justify-center text-on-surface-variant hover:text-primary"
                      >
                        <span className="material-symbols-outlined text-[17px]">content_copy</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteIds([p.id])}
                        title="Delete"
                        className="w-8 h-8 rounded-lg hover:bg-error-container/50 flex items-center justify-center text-on-surface-variant hover:text-error"
                      >
                        <span className="material-symbols-outlined text-[17px]">delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-on-surface-variant">
                    No properties match the current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Confirm Delete Modal */}
      {confirmDeleteIds && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setConfirmDeleteIds(null)}
        >
          <div
            className="max-w-md w-full bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-headline text-lg font-semibold text-on-surface">
              Delete Selected {confirmDeleteIds.length === 1 ? 'Property' : 'Properties'}?
            </h2>
            <p className="text-sm text-on-surface-variant">
              This will permanently remove {confirmDeleteIds.length}{' '}
              {confirmDeleteIds.length === 1 ? 'listing' : 'listings'} from Firestore.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteIds(null)}
                className="px-4 py-2 rounded-lg border border-outline-variant text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDelete()}
                className="px-4 py-2 rounded-lg bg-error text-on-error text-xs font-medium"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};
