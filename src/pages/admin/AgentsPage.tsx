import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Briefcase,
  Building2,
  Clock,
  Copy,
  KeyRound,
  Link2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  User,
  UserCheck,
  UserPlus,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { CrmKpiCard } from '../../components/CrmKpiCard';
import { StatusTag } from '../../components/StatusTag';
import { useApp } from '../../context/AppContext';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../../lib/supabase';
import { getInitials } from '../../lib/utils';
import {
  AGENT_ROLE_TONE,
  INVITE_STATUS_TONE,
  LEAD_STAGE_TONE,
  LUX_PALETTE,
  getToneBadgeStyle,
} from '../../lib/crmTheme';
import {
  AdminAccessRole,
  AdminInviteRecord,
  AgentRecord,
  AgentRole,
  EnquiryRecord,
} from '../../types';
import { isBrokerageRegistrationEnquiry } from '../../lib/pipelineCycle';
import { formatAccessRequestRef, parseBrokerRequestAgency } from '../../lib/accessRequest';
import { usePanelTransition } from '../../hooks/useAnimations';

function buildInviteLink(code: string): string {
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#/admin/login?invite=${encodeURIComponent(code)}`;
}

export const AgentsPage: React.FC = () => {
  const {
    user,
    enquiries,
    agents,
    adminUsers,
    adminInvites,
    settings,
    createAgent,
    updateAgent,
    createBrokerInvite,
    approveBrokerAccessRequest,
    declineBrokerAccessRequest,
    regenerateInviteCode,
    revokeBrokerInvite,
    revokeAdminAccess,
    saveSettings,
    showToast,
  } = useApp();

  const [roleFilter, setRoleFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const teamTableRef = usePanelTransition<HTMLDivElement>(roleFilter, {
    y: 8,
    duration: 0.28,
    blur: 1,
  });
  const [showInvite, setShowInvite] = useState(false);
  const [grantingAgent, setGrantingAgent] = useState<AgentRecord | null>(null);
  const [createdInvite, setCreatedInvite] = useState<AdminInviteRecord | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Access request approval modal state
  const [reviewRequest, setReviewRequest] = useState<EnquiryRecord | null>(null);
  const [reviewRole, setReviewRole] = useState<AgentRole>('Senior Advisor');
  const [reviewAccessRole, setReviewAccessRole] = useState<AdminAccessRole>('Admin');
  const [reviewing, setReviewing] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<AgentRole>('Senior Advisor');
  const [accessRole, setAccessRole] = useState<AdminAccessRole>('Admin');
  const [territories, setTerritories] = useState('Vashi, Seawoods');
  const [grantLogin, setGrantLogin] = useState(true);

  const pendingAccessRequests = useMemo(
    () =>
      enquiries.filter(
        (e) =>
          isBrokerageRegistrationEnquiry(e) &&
          e.status !== 'Converted' &&
          e.status !== 'Closed'
      ),
    [enquiries]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return agents.filter((a) => {
      if (roleFilter !== 'All' && a.role !== roleFilter) return false;
      if (q) {
        return (
          a.name.toLowerCase().includes(q) ||
          (a.email || '').toLowerCase().includes(q) ||
          (a.reraId || '').toLowerCase().includes(q) ||
          (a.territories || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [agents, roleFilter, searchQuery]);

  const hasTeamFilters = roleFilter !== 'All' || searchQuery.trim().length > 0;

  const resetTeamFilters = () => {
    setRoleFilter('All');
    setSearchQuery('');
  };

  const inviteByEmail = useMemo(() => {
    const map = new Map<string, AdminInviteRecord>();
    for (const inv of adminInvites) {
      map.set(inv.email.toLowerCase(), inv);
    }
    return map;
  }, [adminInvites]);

  const activeAdminEmails = useMemo(() => {
    const set = new Set<string>([BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()]);
    for (const adm of adminUsers) {
      if (adm.email) set.add(adm.email.toLowerCase());
    }
    return set;
  }, [adminUsers]);

  const copyText = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      showToast(`${label} copied to clipboard.`);
    } catch {
      showToast(`Select and copy the ${label.toLowerCase()} manually.`, 'info');
    }
  };

  const openNewInviteModal = () => {
    setGrantingAgent(null);
    setName('');
    setEmail('');
    setPhone('');
    setRole('Senior Advisor');
    setAccessRole('Admin');
    setTerritories('Vashi, Seawoods');
    setGrantLogin(true);
    setShowInvite(true);
  };

  const openGrantLoginModal = (agent: AgentRecord) => {
    setGrantingAgent(agent);
    setName(agent.name);
    setEmail(agent.email);
    setPhone(agent.phone);
    setRole(agent.role);
    setAccessRole(agent.role === 'Principal Broker' ? 'Principal Broker' : 'Admin');
    setTerritories(agent.territories);
    setGrantLogin(true);
    setShowInvite(true);
  };

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    setSubmitting(true);
    try {
      let agentId = grantingAgent?.id;
      if (!grantingAgent) {
        agentId = await createAgent({
          name: name.trim(),
          initials: getInitials(name),
          email: email.trim().toLowerCase(),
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
      }
      if (grantLogin) {
        const invite = await createBrokerInvite({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          role,
          accessRole: role === 'Principal Broker' ? 'Principal Broker' : accessRole,
          agentId,
        });
        setShowInvite(false);
        setCreatedInvite(invite);
      } else {
        setShowInvite(false);
      }
    } finally {
      setSubmitting(false);
    }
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

  const handleApproveRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewRequest) return;
    setReviewing(true);
    try {
      const invite = await approveBrokerAccessRequest(
        reviewRequest.id,
        reviewRole,
        reviewAccessRole
      );
      setReviewRequest(null);
      if (invite) setCreatedInvite(invite);
    } finally {
      setReviewing(false);
    }
  };

  const totalLeads = agents.reduce((sum, a) => sum + a.activeLeads, 0);
  const pendingInvitesCount = adminInvites.filter((i) => i.status === 'Pending').length;

  return (
    <AdminLayout
      title="Agents & Team Management"
      subtitle="Manage advisor territories, lead routing, pending broker access requests, and email invite codes."
      actions={
        <button
          type="button"
          onClick={openNewInviteModal}
          className="lux-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-[4px] text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
        >
          <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
          Invite Broker / Advisor
        </button>
      }
    >
      {/* 4 KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <CrmKpiCard
          label="Active Advisors"
          value={String(agents.length)}
          subtitle="100% RERA certified"
          icon={Users}
          accentColor={LUX_PALETTE.obsidian}
          subtitleColor="#57534E"
        />
        <CrmKpiCard
          label="Console Admins"
          value={String(activeAdminEmails.size)}
          subtitle={`${pendingInvitesCount} pending invite${pendingInvitesCount === 1 ? '' : 's'}`}
          icon={ShieldCheck}
          accentColor="#216E4E"
          subtitleColor="#1A593D"
        />
        <CrmKpiCard
          label="Access Requests"
          value={String(pendingAccessRequests.length)}
          subtitle={
            pendingAccessRequests.length > 0
              ? 'Awaiting broker approval'
              : 'No pending requests'
          }
          icon={UserCheck}
          accentColor={pendingAccessRequests.length > 0 ? LUX_PALETTE.gold : '#6F6A62'}
          subtitleColor={pendingAccessRequests.length > 0 ? '#755928' : '#77736D'}
        />
        <CrmKpiCard
          label="Active Leads Assigned"
          value={String(totalLeads)}
          subtitle="Across active team"
          icon={Briefcase}
          accentColor="#2B6E9B"
          subtitleColor="#1D547A"
        />
      </div>

      {/* Pending Broker Access Requests from /admin/login */}
      {pendingAccessRequests.length > 0 && (
        <div className="relative overflow-hidden bg-white border border-[#DAC69E] rounded-[6px] p-4 sm:p-6 flex flex-col gap-4">
          <span
            className="absolute top-0 inset-x-0 h-[2px] bg-[#B99A68]"
            aria-hidden="true"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-[4px] bg-[#F7F1E5] border border-[#DAC69E] text-[#755928] flex items-center justify-center shrink-0">
                <ShieldAlert className="w-4 h-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-lg font-medium text-[#171717]">
                  Pending Broker Access Requests ({pendingAccessRequests.length})
                </h2>
                <p className="text-xs text-[#77736D] mt-0.5">
                  Submitted from the Console Login screen. Approving adds the advisor and generates a
                  one-time invite code.
                </p>
              </div>
            </div>
            <StatusTag tone={INVITE_STATUS_TONE.Pending} label="Action Required" showDot />
          </div>
          <div className="divide-y divide-[#EFECE6] border border-[#E8E3DA] rounded-[4px] overflow-hidden">
            {pendingAccessRequests.map((req) => {
              const emailKey = (req.email || '').trim().toLowerCase();
              const alreadyAdmin = activeAdminEmails.has(emailKey);
              const existingInvite = inviteByEmail.get(emailKey);
              const agencyLabel = parseBrokerRequestAgency(req.message);
              return (
                <div
                  key={req.id}
                  className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-[#FAF8F4] text-xs"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className="w-9 h-9 rounded-[4px] text-[#F7F5F0] text-xs font-semibold flex items-center justify-center shrink-0 border border-[#DAC69E]/40"
                      style={{ backgroundColor: LUX_PALETTE.obsidian }}
                    >
                      {getInitials(req.name)}
                    </span>
                    <div className="flex flex-col gap-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-[#171717]">{req.name}</span>
                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-[3px] bg-white border border-[#E8E3DA] text-[#755928]">
                          {formatAccessRequestRef(req.id)}
                        </span>
                        {alreadyAdmin && (
                          <StatusTag tone={LEAD_STAGE_TONE.Converted} label="Already Admin" compact />
                        )}
                        {!alreadyAdmin && existingInvite?.status === 'Pending' && (
                          <StatusTag
                            tone={INVITE_STATUS_TONE.Pending}
                            label={`Invite Pending (${existingInvite.inviteCode})`}
                            compact
                          />
                        )}
                      </div>
                      <p className="text-[#57534E] flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                        <span className="inline-flex items-center gap-1">
                          <Mail className="w-3 h-3 text-[#8E8880]" aria-hidden="true" />
                          {req.email || 'No email'}
                        </span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Phone className="w-3 h-3 text-[#8E8880]" aria-hidden="true" />
                          {req.phone}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Building2 className="w-3 h-3 text-[#8E8880]" aria-hidden="true" />
                          {agencyLabel}
                        </span>
                      </p>
                      <p className="text-[#77736D] inline-flex flex-wrap items-center gap-x-2">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-[#B99A68]" aria-hidden="true" />
                          {req.locality}
                        </span>
                        {req.propertyCode && req.propertyCode !== 'ONBOARD' && (
                          <span className="font-mono text-[#755928]">
                            · MahaRERA: {req.propertyCode}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0 pl-0 lg:pl-0">
                    <button
                      type="button"
                      onClick={() => {
                        setReviewRequest(req);
                        setReviewRole('Senior Advisor');
                        setReviewAccessRole('Admin');
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[4px] bg-[#216E4E] text-white text-xs font-medium whitespace-nowrap hover:bg-[#1A593D] transition-colors cursor-pointer"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      Approve &amp; Issue Code
                    </button>
                    <button
                      type="button"
                      onClick={() => void declineBrokerAccessRequest(req.id)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-[4px] border text-xs font-medium hover:brightness-95 transition-all whitespace-nowrap cursor-pointer"
                      style={getToneBadgeStyle(LEAD_STAGE_TONE.Lost)}
                    >
                      <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      Decline
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Team Table with Search & Role Filter */}
      <div className="bg-white border border-[#E8E3DA] rounded-[6px] overflow-hidden">
        <div className="p-4 border-b border-[#EFECE6] bg-[#FAF8F4] flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-0 w-full sm:min-w-[220px]">
            <Search
              className="w-3.5 h-3.5 text-[#8E8880] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search advisor name, email, RERA ID, or territory..."
              aria-label="Search advisors"
              className="w-full pl-9 pr-8 py-2 rounded-[4px] bg-white border border-[#E8E3DA] text-xs text-[#171717] placeholder:text-[#8E8880] focus:outline-none focus:border-[#B99A68] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8E8880] hover:text-[#171717] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            aria-label="Filter advisors by role"
            className="px-3 py-2 rounded-[4px] bg-white border border-[#E8E3DA] text-xs text-[#171717] focus:outline-none focus:border-[#B99A68] cursor-pointer"
          >
            <option value="All">All Roles</option>
            <option value="Principal Broker">Principal Broker</option>
            <option value="Senior Advisor">Senior Advisor</option>
            <option value="Leasing Specialist">Leasing Specialist</option>
          </select>
          {hasTeamFilters && (
            <button
              type="button"
              onClick={resetTeamFilters}
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-[4px] text-xs font-medium text-[#755928] hover:text-[#171717] hover:bg-[#EFECE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              Reset
            </button>
          )}
        </div>

        <div ref={teamTableRef} className="overflow-x-auto">
          <table className="w-full min-w-[960px] text-left text-xs">
            <thead className="bg-[#F7F5F0] border-b border-[#E8E3DA] text-[#77736D] uppercase tracking-[0.05em] text-[10px]">
              <tr>
                <th className="py-3 pl-5 pr-4 font-semibold">Advisor</th>
                <th className="py-3 pr-4 font-semibold">Role &amp; RERA ID</th>
                <th className="py-3 pr-4 font-semibold">Territories</th>
                <th className="py-3 pr-4 font-semibold">Performance</th>
                <th className="py-3 pr-4 font-semibold">Console Login</th>
                <th className="py-3 pr-4 font-semibold text-right">Active Leads</th>
                <th className="py-3 pr-5 text-right font-semibold">Lead Routing</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE6]">
              {filtered.map((a) => {
                const emailKey = (a.email || '').toLowerCase();
                const hasAdminAccess = activeAdminEmails.has(emailKey);
                const inv = inviteByEmail.get(emailKey);
                const roleTone = AGENT_ROLE_TONE[a.role];
                return (
                  <tr key={a.id} className="lux-row-interactive">
                    <td className="py-3.5 pl-5 pr-4">
                      <div className="flex items-center gap-3">
                        <span
                          className="w-9 h-9 rounded-[4px] text-[#F7F5F0] text-xs font-semibold flex items-center justify-center shrink-0 border border-[#DAC69E]/40"
                          style={{ backgroundColor: LUX_PALETTE.obsidian }}
                        >
                          {a.initials}
                        </span>
                        <div className="min-w-0">
                          <p className="font-semibold text-[#171717] truncate">{a.name}</p>
                          <p className="text-[#77736D] truncate">{a.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 pr-4">
                      <div className="flex flex-col items-start gap-1">
                        <StatusTag tone={roleTone} compact />
                        <p className="font-mono text-[10px] text-[#77736D] tabular-nums">
                          {a.reraId}
                        </p>
                      </div>
                    </td>
                    <td className="py-3.5 pr-4 text-[#57534E]">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-[#B99A68] shrink-0" aria-hidden="true" />
                        {a.territories}
                      </span>
                    </td>
                    <td className="py-3.5 pr-4 tabular-nums whitespace-nowrap">
                      <div className="flex flex-col gap-0.5">
                        <span className="font-semibold text-[#171717]">
                          {a.volumeLabel} · {a.dealsCount} {a.dealsCount === 1 ? 'deal' : 'deals'}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] text-[#77736D]">
                          <Clock className="w-3 h-3 text-[#8E8880]" aria-hidden="true" />
                          Avg. SLA {a.avgSlaMinutes}m
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 pr-4">
                      {hasAdminAccess ? (
                        <StatusTag tone={LEAD_STAGE_TONE.Converted} label="Active Access" showDot compact />
                      ) : inv?.status === 'Pending' ? (
                        <button
                          type="button"
                          onClick={() => setCreatedInvite(inv)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#755928] hover:text-[#171717] transition-colors cursor-pointer"
                        >
                          <KeyRound className="w-3.5 h-3.5 text-[#B99A68]" aria-hidden="true" />
                          View Code ({inv.inviteCode})
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openGrantLoginModal(a)}
                          className="lux-btn-ghost inline-flex items-center gap-1 px-2.5 py-1 rounded-[4px] text-[11px] font-medium whitespace-nowrap cursor-pointer"
                        >
                          <KeyRound className="w-3 h-3" aria-hidden="true" />
                          Grant Login
                        </button>
                      )}
                    </td>
                    <td className="py-3.5 pr-4 text-right font-semibold text-[#171717] tabular-nums">
                      {a.activeLeads}
                    </td>
                    <td className="py-3.5 pr-5 text-right">
                      <button
                        type="button"
                        onClick={() => void updateAgent(a.id, { routingActive: !a.routingActive })}
                        className="px-3 py-1 rounded-[4px] border text-[11px] font-semibold transition-all hover:brightness-95 cursor-pointer"
                        style={getToneBadgeStyle(
                          a.routingActive ? LEAD_STAGE_TONE.Converted : LEAD_STAGE_TONE.New
                        )}
                      >
                        {a.routingActive ? 'Active' : 'Paused'}
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-[#77736D]">
                    <div className="flex flex-col items-center gap-2">
                      <p className="text-sm font-medium text-[#171717]">
                        No advisors match your search
                      </p>
                      {hasTeamFilters && (
                        <button
                          type="button"
                          onClick={resetTeamFilters}
                          className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-[4px] border border-[#E8E3DA] bg-[#FAF8F4] text-xs font-medium text-[#171717] hover:border-[#B99A68] cursor-pointer"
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
      </div>

      {/* Console Access & One-Time Invites */}
      <div className="bg-white border border-[#E8E3DA] rounded-[6px] p-4 sm:p-6 flex flex-col gap-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] text-[#755928] flex items-center justify-center shrink-0">
              <KeyRound className="w-4 h-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-lg font-medium text-[#171717]">
                Console Access &amp; Broker Invites
              </h2>
              <p className="text-xs text-[#77736D] mt-0.5">
                Brokers sign in with their invited email and enter their one-time access code to
                unlock CRM access.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={openNewInviteModal}
            className="lux-btn-ghost self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[4px] text-xs font-medium whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Create Invite Code
          </button>
        </div>

        {/* Pending & Historical Invites */}
        {adminInvites.length > 0 && (
          <div className="overflow-x-auto border border-[#E8E3DA] rounded-[4px]">
            <table className="w-full min-w-[720px] text-left text-xs">
              <thead className="bg-[#F7F5F0] border-b border-[#E8E3DA] text-[#77736D] uppercase tracking-[0.05em] text-[10px]">
                <tr>
                  <th className="py-2.5 pl-4 pr-3 font-semibold">Invited Broker</th>
                  <th className="py-2.5 pr-3 font-semibold">Access Role</th>
                  <th className="py-2.5 pr-3 font-semibold">Invite Code</th>
                  <th className="py-2.5 pr-3 font-semibold">Status</th>
                  <th className="py-2.5 pr-4 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE6]">
                {adminInvites.map((inv) => (
                  <tr key={inv.email} className="lux-row-interactive">
                    <td className="py-3 pl-4 pr-3">
                      <p className="font-semibold text-[#171717]">{inv.name}</p>
                      <p className="text-[#77736D]">{inv.email}</p>
                    </td>
                    <td className="py-3 pr-3 text-[#222222]">{inv.accessRole}</td>
                    <td className="py-3 pr-3 font-mono font-semibold tracking-wider text-[#755928]">
                      {inv.inviteCode}
                    </td>
                    <td className="py-3 pr-3">
                      <StatusTag tone={INVITE_STATUS_TONE[inv.status]} showDot compact />
                    </td>
                    <td className="py-3 pr-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {inv.status === 'Pending' && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                void copyText(buildInviteLink(inv.inviteCode), 'Invite link')
                              }
                              className="lux-btn-ghost inline-flex items-center gap-1 px-2.5 py-1 rounded-[4px] text-[11px] font-medium cursor-pointer"
                            >
                              <Link2 className="w-3 h-3" aria-hidden="true" />
                              Copy Link
                            </button>
                            <button
                              type="button"
                              onClick={() => void regenerateInviteCode(inv.email)}
                              className="lux-btn-ghost inline-flex items-center gap-1 px-2.5 py-1 rounded-[4px] text-[11px] font-medium cursor-pointer"
                            >
                              <RefreshCw className="w-3 h-3" aria-hidden="true" />
                              New Code
                            </button>
                            <button
                              type="button"
                              onClick={() => void revokeBrokerInvite(inv.email)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[4px] border text-[11px] font-medium hover:brightness-95 transition-all cursor-pointer"
                              style={getToneBadgeStyle(LEAD_STAGE_TONE.Lost)}
                            >
                              <XCircle className="w-3 h-3" aria-hidden="true" />
                              Revoke
                            </button>
                          </>
                        )}
                        {inv.status === 'Revoked' && (
                          <button
                            type="button"
                            onClick={() => void regenerateInviteCode(inv.email)}
                            className="lux-btn-ghost inline-flex items-center gap-1 px-2.5 py-1 rounded-[4px] text-[11px] font-medium cursor-pointer"
                          >
                            <RefreshCw className="w-3 h-3" aria-hidden="true" />
                            Re-invite
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Active Admin Accounts */}
        <div className="flex flex-col gap-2">
          <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#77736D]">
            Active Authorized Email Accounts
          </p>
          <div className="divide-y divide-[#EFECE6] border border-[#E8E3DA] rounded-[4px] overflow-hidden">
            <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 bg-[#FAF8F4] text-xs">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#B99A68] shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#171717]">{BOOTSTRAPPED_ADMIN_EMAIL}</p>
                  <p className="text-[11px] text-[#77736D]">
                    Owner · Primary Principal Broker (protected)
                  </p>
                </div>
              </div>
              <StatusTag tone={AGENT_ROLE_TONE['Principal Broker']} label="Owner" showDot compact />
            </div>
            {adminUsers
              .filter((a) => a.email.toLowerCase() !== BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase())
              .map((adm) => (
                <div
                  key={adm.uid}
                  className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <UserCheck className="w-4 h-4 text-[#216E4E] shrink-0" aria-hidden="true" />
                    <div>
                      <p className="font-semibold text-[#171717]">{adm.email}</p>
                      <p className="text-[11px] text-[#77736D]">{adm.role}</p>
                    </div>
                  </div>
                  {adm.uid !== user?.uid && (
                    <button
                      type="button"
                      onClick={() => void revokeAdminAccess(adm.uid, adm.email)}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-[4px] border text-[11px] font-medium hover:brightness-95 transition-all cursor-pointer"
                      style={getToneBadgeStyle(LEAD_STAGE_TONE.Lost)}
                    >
                      <XCircle className="w-3 h-3" aria-hidden="true" />
                      Revoke Access
                    </button>
                  )}
                </div>
              ))}
          </div>
        </div>
      </div>

      {/* Lead Routing Rules */}
      <div className="bg-white border border-[#E8E3DA] rounded-[6px] p-4 sm:p-6 flex flex-col gap-4">
        <div>
          <h2 className="font-display text-lg font-medium text-[#171717]">
            Automated Lead Routing Rules
          </h2>
          <p className="text-xs text-[#77736D] mt-0.5">
            Configure how incoming website and WhatsApp enquiries are distributed across the team
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              key: 'territoryAutoAssign' as const,
              title: 'Territory Auto-Assignment',
              desc: 'Route enquiries by locality match',
              Icon: MapPin,
              accent: '#B99A68',
            },
            {
              key: 'slaEscalation' as const,
              title: '15-Min SLA Escalation',
              desc: 'Escalate uncontacted leads to broker',
              Icon: Clock,
              accent: '#B06E08',
            },
            {
              key: 'whatsappAlert' as const,
              title: 'Instant WhatsApp Alert',
              desc: 'Notify assigned advisor via WhatsApp',
              Icon: MessageCircle,
              accent: '#216E4E',
            },
          ].map(({ key, title, desc, Icon, accent }) => {
            const on = settings.routingRules[key];
            return (
              <div
                key={key}
                className="p-4 rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] flex items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span
                    className="w-8 h-8 rounded-[4px] bg-white border border-[#EFECE6] flex items-center justify-center shrink-0"
                    style={{ color: accent }}
                  >
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#171717]">{title}</p>
                    <p className="text-[11px] text-[#77736D] mt-0.5">{desc}</p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={on}
                  onClick={() => toggleRule(key)}
                  className="w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 cursor-pointer"
                  style={{ backgroundColor: on ? '#216E4E' : '#D7D2C9' }}
                  aria-label={`Toggle ${title}`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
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
      <AnimatePresence>
        {showInvite && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
            onClick={() => setShowInvite(false)}
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onSubmit={handleInviteSubmit}
              onClick={(e) => e.stopPropagation()}
              className="max-w-md w-full bg-white border border-[#E8E3DA] rounded-[6px] p-6 flex flex-col gap-4 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-[4px] bg-[#171717] text-[#DAC69E] flex items-center justify-center shrink-0">
                    <UserPlus className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="font-display text-xl font-medium text-[#171717]">
                      {grantingAgent ? `Grant Login: ${grantingAgent.name}` : 'Invite Broker / Advisor'}
                    </h2>
                    <p className="text-[11px] text-[#77736D]">
                      Generates a one-time invite code tied to the work email.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowInvite(false)}
                  aria-label="Close modal"
                  className="w-8 h-8 rounded-[4px] hover:bg-[#F2EFE8] flex items-center justify-center text-[#57534E] hover:text-[#171717] cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
              <label className="flex flex-col gap-1 text-[11px] font-medium text-[#57534E]">
                Full Name
                <div className="relative">
                  <User className="w-3.5 h-3.5 text-[#8E8880] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                  <input
                    type="text"
                    required
                    disabled={Boolean(grantingAgent)}
                    placeholder="Advisor full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] text-sm text-[#171717] disabled:opacity-70 focus:outline-none focus:border-[#B99A68]"
                  />
                </div>
              </label>
              <label className="flex flex-col gap-1 text-[11px] font-medium text-[#57534E]">
                Work Email
                <div className="relative">
                  <Mail className="w-3.5 h-3.5 text-[#8E8880] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                  <input
                    type="email"
                    required
                    disabled={Boolean(grantingAgent)}
                    placeholder="broker@aureliaestates.in"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] text-sm text-[#171717] disabled:opacity-70 focus:outline-none focus:border-[#B99A68]"
                  />
                </div>
              </label>
              {!grantingAgent && (
                <>
                  <label className="flex flex-col gap-1 text-[11px] font-medium text-[#57534E]">
                    Phone / WhatsApp
                    <div className="relative">
                      <Phone className="w-3.5 h-3.5 text-[#8E8880] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                      <input
                        type="tel"
                        placeholder="+91 98200 00000"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
                      />
                    </div>
                  </label>
                  <label className="flex flex-col gap-1 text-[11px] font-medium text-[#57534E]">
                    Primary Localities
                    <div className="relative">
                      <MapPin className="w-3.5 h-3.5 text-[#8E8880] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                      <input
                        type="text"
                        placeholder="Vashi, Seawoods"
                        value={territories}
                        onChange={(e) => setTerritories(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
                      />
                    </div>
                  </label>
                </>
              )}
              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1 text-[11px] font-medium text-[#57534E]">
                  Team Role
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as AgentRole)}
                    className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2 text-xs text-[#171717] focus:outline-none focus:border-[#B99A68]"
                  >
                    <option value="Senior Advisor">Senior Advisor</option>
                    <option value="Leasing Specialist">Leasing Specialist</option>
                    <option value="Principal Broker">Principal Broker</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1 text-[11px] font-medium text-[#57534E]">
                  CRM Access
                  <select
                    value={role === 'Principal Broker' ? 'Principal Broker' : accessRole}
                    disabled={!grantLogin || role === 'Principal Broker'}
                    onChange={(e) => setAccessRole(e.target.value as AdminAccessRole)}
                    className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2 text-xs text-[#171717] disabled:opacity-60 focus:outline-none focus:border-[#B99A68]"
                  >
                    <option value="Admin">Admin</option>
                    <option value="Principal Broker">Principal Broker</option>
                  </select>
                </label>
              </div>
              {!grantingAgent && (
                <label className="flex items-center gap-2.5 text-xs text-[#222222] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={grantLogin}
                    onChange={(e) => setGrantLogin(e.target.checked)}
                    className="w-4 h-4 accent-[#171717]"
                  />
                  Generate one-time invite code for CRM console login
                </label>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowInvite(false)}
                  className="lux-btn-ghost px-4 py-2 rounded-[4px] text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="lux-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-[4px] text-xs font-medium disabled:opacity-60 cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                  {submitting
                    ? 'Saving...'
                    : grantLogin
                      ? 'Create Invite & Code'
                      : 'Add to Roster'}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Invite Code Ready Modal */}
      <AnimatePresence>
        {createdInvite && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
            onClick={() => setCreatedInvite(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="max-w-md w-full bg-white border border-[#E8E3DA] rounded-[6px] p-6 flex flex-col gap-4 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-[4px] bg-[#171717] text-[#DAC69E] flex items-center justify-center shrink-0">
                    <KeyRound className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="font-display text-xl font-medium text-[#171717]">
                      Share Broker Invite
                    </h2>
                    <p className="text-xs text-[#77736D]">{createdInvite.email}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setCreatedInvite(null)}
                  aria-label="Close modal"
                  className="w-8 h-8 rounded-[4px] hover:bg-[#F2EFE8] flex items-center justify-center text-[#57534E] hover:text-[#171717] cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <div className="p-4 rounded-[4px] bg-[#F7F1E5] border border-[#DAC69E] flex items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#755928]">
                    One-Time Access Code
                  </p>
                  <p className="font-mono text-xl font-bold tracking-widest text-[#171717] mt-0.5">
                    {createdInvite.inviteCode}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void copyText(createdInvite.inviteCode, 'Invite code')}
                  className="lux-btn-primary inline-flex items-center gap-1.5 px-3 py-2 rounded-[4px] text-xs font-medium whitespace-nowrap cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  Copy Code
                </button>
              </div>

              <div className="p-3.5 rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] flex flex-col gap-2">
                <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#77736D]">
                  Direct Activation Link
                </p>
                <p className="text-[11px] font-mono text-[#222222] break-all">
                  {buildInviteLink(createdInvite.inviteCode)}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    void copyText(buildInviteLink(createdInvite.inviteCode), 'Invite link')
                  }
                  className="lux-btn-ghost self-start inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] text-xs font-medium cursor-pointer"
                >
                  <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Copy Invite Link
                </button>
              </div>

              <p className="text-xs text-[#57534E] leading-relaxed">
                Send this link and code to <strong className="text-[#171717]">{createdInvite.name}</strong>.
                They will sign in (or create an account) using{' '}
                <strong>{createdInvite.email}</strong> and enter the code once to unlock CRM access.
              </p>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setCreatedInvite(null)}
                  className="lux-btn-primary px-4 py-2 rounded-[4px] text-xs font-medium cursor-pointer"
                >
                  Done
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Approve Pending Request Modal */}
      <AnimatePresence>
        {reviewRequest && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
            onClick={() => setReviewRequest(null)}
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onSubmit={handleApproveRequest}
              onClick={(e) => e.stopPropagation()}
              className="max-w-md w-full bg-white border border-[#E8E3DA] rounded-[6px] p-6 flex flex-col gap-4 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-[4px] bg-[#EAF5EE] border border-[#B6DAC4] text-[#216E4E] flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="font-display text-xl font-medium text-[#171717]">
                      Approve Broker Access
                    </h2>
                    <p className="text-[11px] text-[#77736D]">
                      Assign permissions for <strong className="text-[#171717]">{reviewRequest.name}</strong>.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setReviewRequest(null)}
                  aria-label="Close modal"
                  className="w-8 h-8 rounded-[4px] hover:bg-[#F2EFE8] flex items-center justify-center text-[#57534E] hover:text-[#171717] cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
              <div className="p-3.5 rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] text-xs space-y-1">
                <p className="font-mono text-[10px] text-[#755928]">
                  {formatAccessRequestRef(reviewRequest.id)}
                </p>
                <p className="font-semibold text-[#171717]">{reviewRequest.name}</p>
                <p className="text-[#57534E]">
                  {reviewRequest.phone} · Localities: {reviewRequest.locality}
                </p>
                <p className="text-[#77736D]">
                  Agency: {parseBrokerRequestAgency(reviewRequest.message)}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1 text-[11px] font-medium text-[#57534E]">
                  Team Role
                  <select
                    value={reviewRole}
                    onChange={(e) => setReviewRole(e.target.value as AgentRole)}
                    className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2 text-xs text-[#171717] focus:outline-none focus:border-[#B99A68]"
                  >
                    <option value="Senior Advisor">Senior Advisor</option>
                    <option value="Leasing Specialist">Leasing Specialist</option>
                    <option value="Principal Broker">Principal Broker</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1 text-[11px] font-medium text-[#57534E]">
                  CMS Access Role
                  <select
                    value={reviewRole === 'Principal Broker' ? 'Principal Broker' : reviewAccessRole}
                    disabled={reviewRole === 'Principal Broker'}
                    onChange={(e) => setReviewAccessRole(e.target.value as AdminAccessRole)}
                    className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2 text-xs text-[#171717] disabled:opacity-60 focus:outline-none focus:border-[#B99A68]"
                  >
                    <option value="Admin">Admin</option>
                    <option value="Principal Broker">Principal Broker</option>
                  </select>
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReviewRequest(null)}
                  className="lux-btn-ghost px-4 py-2 rounded-[4px] text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reviewing}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[4px] bg-[#216E4E] text-white text-xs font-semibold hover:bg-[#1A593D] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                  {reviewing ? 'Issuing Invite...' : 'Approve & Generate Code'}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </AdminLayout>
  );
};
