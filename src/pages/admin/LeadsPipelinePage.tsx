import React, { useMemo, useState } from 'react';
import { AdminLayout } from '../../components/AdminLayout';
import { useApp } from '../../context/AppContext';
import { exportToCsv, formatWhatsAppUrl } from '../../lib/utils';
import { LeadRecord, LeadStage } from '../../types';

const STAGES: LeadStage[] = [
  'New',
  'Contacted',
  'Qualified',
  'Site Visit',
  'Negotiation',
  'Converted',
];

export const LeadsPipelinePage: React.FC = () => {
  const { leads, agents, createLead, updateLead, updateLeadStage, showToast } = useApp();

  const [view, setView] = useState<'kanban' | 'table'>('kanban');
  const [purposeFilter, setPurposeFilter] = useState('All');
  const [sourceFilter, setSourceFilter] = useState('All');
  const [agentFilter, setAgentFilter] = useState('All');
  const [activeLead, setActiveLead] = useState<LeadRecord | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  // Add lead form state
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newPurpose, setNewPurpose] = useState<LeadRecord['purpose']>('Buy');
  const [newConfig, setNewConfig] = useState('3 BHK');
  const [newLocality, setNewLocality] = useState('Vashi');
  const [newBudget, setNewBudget] = useState('₹2.50 Cr');
  const [newSource, setNewSource] = useState('WhatsApp');
  const [newAgent, setNewAgent] = useState(agents[0]?.name || 'Rohan Kulkarni');

  const filtered = useMemo(() => {
    return leads.filter((l) => {
      if (purposeFilter !== 'All' && l.purpose !== purposeFilter) return false;
      if (sourceFilter !== 'All' && !l.source.toLowerCase().includes(sourceFilter.toLowerCase())) {
        return false;
      }
      if (agentFilter !== 'All' && l.agentName !== agentFilter) return false;
      return true;
    });
  }, [leads, purposeFilter, sourceFilter, agentFilter]);

  const handleExport = () => {
    exportToCsv(
      'aurelia-leads.csv',
      ['Name', 'Phone', 'Purpose', 'Locality', 'Budget', 'Source', 'Agent', 'Stage'],
      filtered.map((l) => [l.name, l.phone, l.purpose, l.locality, l.budget, l.source, l.agentName, l.stage])
    );
    showToast('Leads CSV exported.');
  };

  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    await createLead({
      name: newName.trim(),
      phone: newPhone.trim(),
      purpose: newPurpose,
      configuration: newConfig,
      locality: newLocality,
      budget: newBudget,
      source: newSource,
      agentName: newAgent,
      stage: 'New',
      nextFollowUp: 'Tomorrow, 11:00 AM',
      notes: '',
    });
    setShowAddModal(false);
    setNewName('');
    setNewPhone('');
  };

  return (
    <AdminLayout
      title="Leads CRM Pipeline"
      subtitle="Track buyer, tenant, and commercial enquiries from first contact to deal closure."
      actions={
        <div className="flex items-center gap-2">
          <div className="inline-flex p-1 rounded-lg bg-surface-container border border-outline-variant text-xs">
            <button
              type="button"
              onClick={() => setView('kanban')}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md font-medium ${
                view === 'kanban' ? 'bg-primary text-on-primary' : 'text-on-surface-variant'
              }`}
            >
              <span className="material-symbols-outlined text-[15px]">view_kanban</span>
              Kanban
            </button>
            <button
              type="button"
              onClick={() => setView('table')}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md font-medium ${
                view === 'table' ? 'bg-primary text-on-primary' : 'text-on-surface-variant'
              }`}
            >
              <span className="material-symbols-outlined text-[15px]">table_rows</span>
              Table
            </button>
          </div>
          <button
            type="button"
            onClick={handleExport}
            className="px-3 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-xs font-medium hover:bg-surface-container whitespace-nowrap"
          >
            Export
          </button>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[16px]">person_add</span>
            Add Lead
          </button>
        </div>
      }
    >
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <select
          value={purposeFilter}
          onChange={(e) => setPurposeFilter(e.target.value)}
          className="px-3 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant text-xs"
        >
          <option value="All">All Purposes</option>
          <option value="Buy">Buy</option>
          <option value="Rent">Rent</option>
          <option value="PG">PG</option>
          <option value="Commercial">Commercial</option>
        </select>
        <select
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value)}
          className="px-3 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant text-xs"
        >
          <option value="All">All Sources</option>
          <option value="WhatsApp">WhatsApp</option>
          <option value="Website">Website</option>
          <option value="Instagram">Instagram</option>
          <option value="Referral">Referral</option>
        </select>
        <select
          value={agentFilter}
          onChange={(e) => setAgentFilter(e.target.value)}
          className="px-3 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant text-xs"
        >
          <option value="All">All Agents</option>
          {agents.map((a) => (
            <option key={a.id} value={a.name}>
              {a.name}
            </option>
          ))}
        </select>
      </div>

      {view === 'kanban' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-6 gap-4 items-start">
          {STAGES.map((stage) => {
            const items = filtered.filter((l) => l.stage === stage);
            return (
              <div
                key={stage}
                className="bg-surface-container-low border border-outline-variant rounded-xl p-3 flex flex-col gap-3 min-h-[280px]"
              >
                <div className="flex items-center justify-between px-1">
                  <h2 className="font-headline text-xs font-semibold text-on-surface">{stage}</h2>
                  <span className="text-[11px] font-semibold text-on-surface-variant tabular-nums">
                    {items.length}
                  </span>
                </div>
                {items.map((lead) => (
                  <button
                    key={lead.id}
                    type="button"
                    onClick={() => setActiveLead(lead)}
                    className="p-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant text-left hover:border-primary transition-colors flex flex-col gap-2"
                  >
                    <p className="text-xs font-semibold text-on-surface">{lead.name}</p>
                    <p className="text-[11px] text-on-surface-variant">
                      {lead.purpose} · {lead.configuration} · {lead.locality}
                    </p>
                    <p className="text-xs font-semibold text-primary tabular-nums">{lead.budget}</p>
                    <div className="pt-2 border-t border-outline-variant/50 flex items-center justify-between text-[11px] text-on-surface-variant">
                      <span>{lead.source}</span>
                      <span>{lead.agentName.split(' ')[0]}</span>
                    </div>
                  </button>
                ))}
                {items.length === 0 && (
                  <p className="text-[11px] text-on-surface-variant text-center py-6">No leads</p>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-container-low border-b border-outline-variant text-on-surface-variant">
              <tr>
                <th className="py-3 pl-5 pr-4 font-semibold">Customer</th>
                <th className="py-3 pr-4 font-semibold">Purpose</th>
                <th className="py-3 pr-4 font-semibold">Locality</th>
                <th className="py-3 pr-4 font-semibold">Budget</th>
                <th className="py-3 pr-4 font-semibold">Source</th>
                <th className="py-3 pr-4 font-semibold">Agent</th>
                <th className="py-3 pr-5 font-semibold">Stage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/50">
              {filtered.map((lead) => (
                <tr
                  key={lead.id}
                  onClick={() => setActiveLead(lead)}
                  className="hover:bg-surface-container-low/60 cursor-pointer"
                >
                  <td className="py-3 pl-5 pr-4 font-semibold text-on-surface">{lead.name}</td>
                  <td className="py-3 pr-4">{lead.purpose}</td>
                  <td className="py-3 pr-4 text-on-surface-variant">{lead.locality}</td>
                  <td className="py-3 pr-4 font-semibold text-primary tabular-nums">{lead.budget}</td>
                  <td className="py-3 pr-4 text-on-surface-variant">{lead.source}</td>
                  <td className="py-3 pr-4 text-on-surface-variant">{lead.agentName}</td>
                  <td className="py-3 pr-5" onClick={(e) => e.stopPropagation()}>
                    <select
                      value={lead.stage}
                      onChange={(e) => void updateLeadStage(lead.id, e.target.value as LeadStage)}
                      className="rounded-md border border-outline-variant bg-surface-container-low px-2 py-1 text-[11px]"
                    >
                      {STAGES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Slide-over Lead Detail Drawer */}
      {activeLead && (
        <div
          className="fixed inset-0 z-50 bg-black/40 flex justify-end"
          onClick={() => setActiveLead(null)}
        >
          <div
            className="w-full max-w-md bg-surface-container-lowest h-full p-6 flex flex-col gap-5 overflow-y-auto border-l border-outline-variant"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <h2 className="font-headline text-xl font-semibold text-on-surface">
                  {activeLead.name}
                </h2>
                <p className="text-xs text-on-surface-variant tabular-nums mt-0.5">
                  {activeLead.phone}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveLead(null)}
                className="w-8 h-8 rounded-lg hover:bg-surface-container flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <a
                href={`tel:${activeLead.phone.replace(/\s/g, '')}`}
                className="py-2.5 rounded-lg border border-outline-variant text-xs font-medium flex items-center justify-center gap-1.5 hover:bg-surface-container"
              >
                <span className="material-symbols-outlined text-[16px]">call</span>
                Call Lead
              </a>
              <a
                href={formatWhatsAppUrl(
                  activeLead.phone,
                  `Hi ${activeLead.name}, sharing curated ${activeLead.configuration} options in ${activeLead.locality}.`
                )}
                target="_blank"
                rel="noreferrer"
                className="py-2.5 rounded-lg bg-primary text-on-primary text-xs font-medium flex items-center justify-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[16px]">chat</span>
                WhatsApp
              </a>
            </div>

            <div className="flex flex-col gap-3 text-xs">
              <label className="flex flex-col gap-1">
                <span className="font-medium text-on-surface-variant">Pipeline Stage</span>
                <select
                  value={activeLead.stage}
                  onChange={(e) => {
                    const next = e.target.value as LeadStage;
                    setActiveLead({ ...activeLead, stage: next });
                    void updateLeadStage(activeLead.id, next);
                  }}
                  className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
                >
                  {[...STAGES, 'Lost'].map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-medium text-on-surface-variant">Assigned Agent</span>
                <select
                  value={activeLead.agentName}
                  onChange={(e) => {
                    const next = e.target.value;
                    setActiveLead({ ...activeLead, agentName: next });
                    void updateLead(activeLead.id, { agentName: next });
                  }}
                  className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
                >
                  {agents.map((a) => (
                    <option key={a.id} value={a.name}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-medium text-on-surface-variant">Next Follow-up</span>
                <input
                  type="text"
                  value={activeLead.nextFollowUp || ''}
                  onChange={(e) => setActiveLead({ ...activeLead, nextFollowUp: e.target.value })}
                  className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-medium text-on-surface-variant">Advisor Notes</span>
                <textarea
                  rows={4}
                  value={activeLead.notes || ''}
                  onChange={(e) => setActiveLead({ ...activeLead, notes: e.target.value })}
                  className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2 text-sm resize-none"
                />
              </label>
            </div>

            <div className="mt-auto pt-4 border-t border-outline-variant flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setActiveLead(null)}
                className="px-4 py-2 rounded-lg border border-outline-variant text-xs font-medium"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  void updateLead(activeLead.id, {
                    nextFollowUp: activeLead.nextFollowUp,
                    notes: activeLead.notes,
                  });
                  setActiveLead(null);
                }}
                className="px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Lead Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setShowAddModal(false)}
        >
          <form
            onSubmit={handleCreateLead}
            onClick={(e) => e.stopPropagation()}
            className="max-w-md w-full bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 flex flex-col gap-4"
          >
            <h2 className="font-headline text-lg font-semibold">Add New Lead</h2>
            <input
              type="text"
              required
              placeholder="Customer Full Name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
            />
            <input
              type="tel"
              placeholder="Phone / WhatsApp"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={newPurpose}
                onChange={(e) => setNewPurpose(e.target.value as LeadRecord['purpose'])}
                className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
              >
                <option value="Buy">Buy</option>
                <option value="Rent">Rent</option>
                <option value="PG">PG</option>
                <option value="Commercial">Commercial</option>
              </select>
              <input
                type="text"
                value={newConfig}
                onChange={(e) => setNewConfig(e.target.value)}
                placeholder="Config (e.g. 3 BHK)"
                className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={newLocality}
                onChange={(e) => setNewLocality(e.target.value)}
                placeholder="Locality"
                className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={newBudget}
                onChange={(e) => setNewBudget(e.target.value)}
                placeholder="Budget"
                className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
              />
              <select
                value={newSource}
                onChange={(e) => setNewSource(e.target.value)}
                className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
              >
                <option value="WhatsApp">WhatsApp</option>
                <option value="Website">Website</option>
                <option value="Instagram">Instagram</option>
                <option value="Referral">Referral</option>
              </select>
              <select
                value={newAgent}
                onChange={(e) => setNewAgent(e.target.value)}
                className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
              >
                {agents.map((a) => (
                  <option key={a.id} value={a.name}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 rounded-lg border border-outline-variant text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold"
              >
                Create Lead
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminLayout>
  );
};
