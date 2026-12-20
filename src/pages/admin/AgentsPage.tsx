import React, { useMemo, useState } from 'react';
import { AdminLayout } from '../../components/AdminLayout';
import { useApp } from '../../context/AppContext';
import { getInitials } from '../../lib/utils';
import { AgentRole } from '../../types';

export const AgentsPage: React.FC = () => {
  const { agents, settings, createAgent, updateAgent, saveSettings } = useApp();
  const [roleFilter, setRoleFilter] = useState('All');
  const [showInvite, setShowInvite] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<AgentRole>('Senior Advisor');
  const [territories, setTerritories] = useState('Vashi, Seawoods');

  const filtered = useMemo(() => {
    if (roleFilter === 'All') return agents;
    return agents.filter((a) => a.role === roleFilter);
  }, [agents, roleFilter]);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    await createAgent({
      name: name.trim(),
      initials: getInitials(name),
      email: email.trim(),
      phone: phone.trim() || '+91 98200 00000',
      role,
      reraId: `A5170000${Math.floor(1000 + Math.random() * 8999)}`,
      territories,
      activeLeads: 0,
      dealsCount: 0,
      volumeLabel: '₹0 Cr',
      avgSlaMinutes: 12,
      routingActive: true,
    });
    setShowInvite(false);
    setName('');
    setEmail('');
    setPhone('');
  };

  const toggleRule = (key: keyof typeof settings.routingRules) => {
    void saveSettings({
      ...settings,
      routingRules: {
        ...settings.routingRules,
        [key]: !settings.routingRules[key],
      },
    });
  };

  const totalLeads = agents.reduce((sum, a) => sum + a.activeLeads, 0);

  return (
    <AdminLayout
      title="Agents & Team Management"
      subtitle="Manage advisor territories, RERA credentials, lead routing availability, and access roles."
      actions={
        <div className="flex items-center gap-2">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant text-xs"
          >
            <option value="All">All Roles</option>
            <option value="Principal Broker">Principal Broker</option>
            <option value="Senior Advisor">Senior Advisor</option>
            <option value="Leasing Specialist">Leasing Specialist</option>
          </select>
          <button
            type="button"
            onClick={() => setShowInvite(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[16px]">person_add</span>
            Invite Advisor
          </button>
        </div>
      }
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Active Advisors', value: String(agents.length), sub: '100% RERA certified' },
          {
            label: 'Active Leads Assigned',
            value: String(totalLeads),
            sub: `${Math.round(totalLeads / Math.max(agents.length, 1))} avg per advisor`,
          },
          { label: 'Lead Routing', value: 'Territory', sub: 'Auto-assigned by locality' },
          { label: 'Team Avg. SLA', value: '11 min', sub: 'Within 15 min target' },
        ].map((k) => (
          <div
            key={k.label}
            className="p-5 rounded-xl bg-surface-container-lowest border border-outline-variant"
          >
            <p className="text-xs font-medium text-on-surface-variant">{k.label}</p>
            <p className="font-headline text-2xl font-bold text-on-surface mt-1 tabular-nums">
              {k.value}
            </p>
            <p className="text-xs text-on-surface-variant mt-0.5">{k.sub}</p>
          </div>
        ))}
      </div>

      {/* Team Table */}
      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-surface-container-low border-b border-outline-variant text-on-surface-variant">
            <tr>
              <th className="py-3 pl-5 pr-4 font-semibold">Advisor</th>
              <th className="py-3 pr-4 font-semibold">Role &amp; RERA ID</th>
              <th className="py-3 pr-4 font-semibold">Territories</th>
              <th className="py-3 pr-4 font-semibold text-right">Active Leads</th>
              <th className="py-3 pr-4 font-semibold text-right">Deals (30d)</th>
              <th className="py-3 pr-5 text-right font-semibold">Lead Routing</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/50">
            {filtered.map((a) => (
              <tr key={a.id} className="hover:bg-surface-container-low/60">
                <td className="py-3.5 pl-5 pr-4">
                  <div className="flex items-center gap-3">
                    <span className="w-9 h-9 rounded-full bg-primary text-on-primary text-xs font-semibold flex items-center justify-center shrink-0">
                      {a.initials}
                    </span>
                    <div>
                      <p className="font-semibold text-on-surface">{a.name}</p>
                      <p className="text-on-surface-variant tabular-nums">{a.phone}</p>
                    </div>
                  </div>
                </td>
                <td className="py-3.5 pr-4">
                  <p className="font-medium text-on-surface">{a.role}</p>
                  <p className="text-on-surface-variant tabular-nums">{a.reraId}</p>
                </td>
                <td className="py-3.5 pr-4 text-on-surface-variant">{a.territories}</td>
                <td className="py-3.5 pr-4 text-right font-medium tabular-nums">{a.activeLeads}</td>
                <td className="py-3.5 pr-4 text-right font-medium tabular-nums">{a.dealsCount}</td>
                <td className="py-3.5 pr-5 text-right">
                  <button
                    type="button"
                    onClick={() => void updateAgent(a.id, { routingActive: !a.routingActive })}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      a.routingActive
                        ? 'bg-secondary-container text-primary'
                        : 'bg-surface-container text-on-surface-variant'
                    }`}
                  >
                    {a.routingActive ? 'Active' : 'Paused'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Lead Routing Rules */}
      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 flex flex-col gap-4">
        <div>
          <h2 className="font-headline text-lg font-semibold text-on-surface">
            Automated Lead Routing Rules
          </h2>
          <p className="text-xs text-on-surface-variant mt-0.5">
            Configure how incoming website and WhatsApp enquiries are distributed across the team
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              key: 'territoryAutoAssign' as const,
              title: 'Territory Auto-Assignment',
              desc: 'Route enquiries by locality match',
            },
            {
              key: 'slaEscalation' as const,
              title: '15-Min SLA Escalation',
              desc: 'Escalate uncontacted leads to broker',
            },
            {
              key: 'whatsappAlert' as const,
              title: 'Instant WhatsApp Alert',
              desc: 'Notify assigned advisor via WhatsApp',
            },
          ].map((rule) => {
            const on = settings.routingRules[rule.key];
            return (
              <div
                key={rule.key}
                className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/60 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-xs font-semibold text-on-surface">{rule.title}</p>
                  <p className="text-[11px] text-on-surface-variant mt-0.5">{rule.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleRule(rule.key)}
                  className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 ${
                    on ? 'bg-primary' : 'bg-outline-variant'
                  }`}
                  aria-label={`Toggle ${rule.title}`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                      on ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Invite Modal */}
      {showInvite && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setShowInvite(false)}
        >
          <form
            onSubmit={handleInvite}
            onClick={(e) => e.stopPropagation()}
            className="max-w-md w-full bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 flex flex-col gap-4"
          >
            <h2 className="font-headline text-lg font-semibold">Invite New Advisor</h2>
            <input
              type="text"
              required
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
            />
            <input
              type="email"
              required
              placeholder="Work Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
            />
            <input
              type="tel"
              placeholder="Phone / WhatsApp"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as AgentRole)}
              className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
            >
              <option value="Senior Advisor">Senior Advisor</option>
              <option value="Leasing Specialist">Leasing Specialist</option>
              <option value="Principal Broker">Principal Broker</option>
            </select>
            <input
              type="text"
              placeholder="Primary Localities (comma separated)"
              value={territories}
              onChange={(e) => setTerritories(e.target.value)}
              className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowInvite(false)}
                className="px-4 py-2 rounded-lg border border-outline-variant text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold"
              >
                Send Invite
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminLayout>
  );
};
