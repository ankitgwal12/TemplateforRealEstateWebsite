import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AdminLayout } from '../../components/AdminLayout';
import { StatusTag } from '../../components/StatusTag';
import { useApp } from '../../context/AppContext';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../../lib/firebase';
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
  const teamTableRef = usePanelTransition<HTMLDivElement>(roleFilter, {
    y: 10,
    duration: 0.34,
    blur: 1.5,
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
    if (roleFilter === 'All') return agents;
    return agents.filter((a) => a.role === roleFilter);
  }, [agents, roleFilter]);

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
      subtitle="Manage advisor territories, lead routing, pending broker access requests, and Google SSO invite codes."
      actions={
        <div className="flex items-center gap-2">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3 py-2 rounded-[4px] bg-white border border-[#E8E3DA] text-xs text-[#171717] focus:outline-none focus:border-[#B99A68]"
          >
            <option value="All">All Roles</option>
            <option value="Principal Broker">Principal Broker</option>
            <option value="Senior Advisor">Senior Advisor</option>
            <option value="Leasing Specialist">Leasing Specialist</option>
          </select>
          <button
            type="button"
            onClick={openNewInviteModal}
            className="lux-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-[4px] text-xs font-medium whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[16px]">person_add</span>
            Invite Broker / Advisor
          </button>
        </div>
      }
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Active Advisors',
            value: String(agents.length),
            sub: '100% RERA certified',
            accent: LUX_PALETTE.obsidian,
            subColor: '#57534E',
          },
          {
            label: 'Console Admins',
            value: String(activeAdminEmails.size),
            sub: `${pendingInvitesCount} pending invite${pendingInvitesCount === 1 ? '' : 's'}`,
            accent: '#216E4E',
            subColor: '#1A593D',
          },
          {
            label: 'Access Requests',
            value: String(pendingAccessRequests.length),
            sub:
              pendingAccessRequests.length > 0
                ? 'Awaiting broker approval'
                : 'No pending requests',
            accent: pendingAccessRequests.length > 0 ? LUX_PALETTE.gold : '#6F6A62',
            subColor: pendingAccessRequests.length > 0 ? '#755928' : '#77736D',
          },
          {
            label: 'Active Leads Assigned',
            value: String(totalLeads),
            sub: 'Across active team',
            accent: '#2B6E9B',
            subColor: '#1D547A',
          },
        ].map((k) => (
          <div
            key={k.label}
            className="lux-card-interactive relative overflow-hidden p-5 rounded-[6px] bg-white border border-[#E8E3DA]"
          >
            <span
              className="absolute top-0 inset-x-0 h-[2px]"
              style={{ backgroundColor: k.accent }}
              aria-hidden="true"
            />
            <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#77736D]">
              {k.label}
            </p>
            <p className="font-display text-[28px] leading-tight font-medium text-[#171717] mt-1.5 tabular-nums">
              {k.value}
            </p>
            <p className="text-[11px] font-medium mt-1" style={{ color: k.subColor }}>
              {k.sub}
            </p>
          </div>
        ))}
      </div>

      {/* Pending Broker Access Requests from /admin/login */}
      {pendingAccessRequests.length > 0 && (
        <div className="relative overflow-hidden bg-white border border-[#DAC69E] rounded-[6px] p-6 flex flex-col gap-4">
          <span
            className="absolute top-0 inset-x-0 h-[2px] bg-[#B99A68]"
            aria-hidden="true"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-medium text-[#171717]">
                Pending Broker Access Requests ({pendingAccessRequests.length})
              </h2>
              <p className="text-xs text-[#77736D] mt-0.5">
                Submitted from the Console Login screen. Approving adds the advisor and generates a
                one-time Google SSO invite code.
              </p>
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
                    <p className="text-[#57534E]">
                      {req.email || 'No email'} · {req.phone} · Agency: {agencyLabel}
                    </p>
                    <p className="text-[#77736D]">
                      Localities: {req.locality}
                      {req.propertyCode && req.propertyCode !== 'ONBOARD'
                        ? ` · MahaRERA: ${req.propertyCode}`
                        : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setReviewRequest(req);
                        setReviewRole('Senior Advisor');
                        setReviewAccessRole('Admin');
                      }}
                      className="px-3.5 py-2 rounded-[4px] bg-[#216E4E] text-white text-xs font-medium whitespace-nowrap hover:bg-[#1A593D] transition-colors"
                    >
                      Approve &amp; Issue Code
                    </button>
                    <button
                      type="button"
                      onClick={() => void declineBrokerAccessRequest(req.id)}
                      className="px-3 py-2 rounded-[4px] border text-xs font-medium hover:brightness-95 transition-all whitespace-nowrap"
                      style={getToneBadgeStyle(LEAD_STAGE_TONE.Lost)}
                    >
                      Decline
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Team Table */}
      <div
        ref={teamTableRef}
        className="bg-white border border-[#E8E3DA] rounded-[6px] overflow-x-auto"
      >
        <table className="w-full text-left text-xs">
          <thead className="bg-[#F7F5F0] border-b border-[#E8E3DA] text-[#77736D] uppercase tracking-[0.05em] text-[10px]">
            <tr>
              <th className="py-3 pl-5 pr-4 font-semibold">Advisor</th>
              <th className="py-3 pr-4 font-semibold">Role &amp; RERA ID</th>
              <th className="py-3 pr-4 font-semibold">Territories</th>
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
                      <div>
                        <p className="font-semibold text-[#171717]">{a.name}</p>
                        <p className="text-[#77736D]">{a.email}</p>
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
                  <td className="py-3.5 pr-4 text-[#57534E]">{a.territories}</td>
                  <td className="py-3.5 pr-4">
                    {hasAdminAccess ? (
                      <StatusTag tone={LEAD_STAGE_TONE.Converted} label="Active SSO" showDot compact />
                    ) : inv?.status === 'Pending' ? (
                      <button
                        type="button"
                        onClick={() => setCreatedInvite(inv)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#755928] hover:text-[#171717] transition-colors"
                      >
                        <span className="material-symbols-outlined text-[15px] text-[#B99A68]">
                          key
                        </span>
                        View Code ({inv.inviteCode})
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => openGrantLoginModal(a)}
                        className="lux-btn-ghost px-2.5 py-1 rounded-[4px] text-[11px] font-medium whitespace-nowrap"
                      >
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
                      className="px-3 py-1 rounded-[4px] border text-[11px] font-semibold transition-all hover:brightness-95"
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
          </tbody>
        </table>
      </div>

      {/* Console Access & One-Time Invites */}
      <div className="bg-white border border-[#E8E3DA] rounded-[6px] p-6 flex flex-col gap-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-medium text-[#171717]">
              Console Access &amp; Broker Invites
            </h2>
            <p className="text-xs text-[#77736D] mt-0.5">
              Brokers sign in with Google using their invited email and enter their one-time access
              code — no passwords to store or reset.
            </p>
          </div>
          <button
            type="button"
            onClick={openNewInviteModal}
            className="lux-btn-ghost self-start sm:self-auto px-3.5 py-2 rounded-[4px] text-xs font-medium whitespace-nowrap"
          >
            + Create Invite Code
          </button>
        </div>

        {/* Pending & Historical Invites */}
        {adminInvites.length > 0 && (
          <div className="overflow-x-auto border border-[#E8E3DA] rounded-[4px]">
            <table className="w-full text-left text-xs">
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
                              className="lux-btn-ghost px-2.5 py-1 rounded-[4px] text-[11px] font-medium"
                            >
                              Copy Link
                            </button>
                            <button
                              type="button"
                              onClick={() => void regenerateInviteCode(inv.email)}
                              className="lux-btn-ghost px-2.5 py-1 rounded-[4px] text-[11px] font-medium"
                            >
                              New Code
                            </button>
                            <button
                              type="button"
                              onClick={() => void revokeBrokerInvite(inv.email)}
                              className="px-2.5 py-1 rounded-[4px] border text-[11px] font-medium hover:brightness-95 transition-all"
                              style={getToneBadgeStyle(LEAD_STAGE_TONE.Lost)}
                            >
                              Revoke
                            </button>
                          </>
                        )}
                        {inv.status === 'Revoked' && (
                          <button
                            type="button"
                            onClick={() => void regenerateInviteCode(inv.email)}
                            className="lux-btn-ghost px-2.5 py-1 rounded-[4px] text-[11px] font-medium"
                          >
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
            Active Authorized Google Accounts
          </p>
          <div className="divide-y divide-[#EFECE6] border border-[#E8E3DA] rounded-[4px] overflow-hidden">
            <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 bg-[#FAF8F4] text-xs">
              <div>
                <p className="font-semibold text-[#171717]">{BOOTSTRAPPED_ADMIN_EMAIL}</p>
                <p className="text-[11px] text-[#77736D]">
                  Owner · Primary Principal Broker (protected)
                </p>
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
                  <div>
                    <p className="font-semibold text-[#171717]">{adm.email}</p>
                    <p className="text-[11px] text-[#77736D]">{adm.role}</p>
                  </div>
                  {adm.uid !== user?.uid && (
                    <button
                      type="button"
                      onClick={() => void revokeAdminAccess(adm.uid, adm.email)}
                      className="px-3 py-1 rounded-[4px] border text-[11px] font-medium hover:brightness-95 transition-all"
                      style={getToneBadgeStyle(LEAD_STAGE_TONE.Lost)}
                    >
                      Revoke Access
                    </button>
                  )}
                </div>
              ))}
          </div>
        </div>
      </div>

      {/* Lead Routing Rules */}
      <div className="bg-white border border-[#E8E3DA] rounded-[6px] p-6 flex flex-col gap-4">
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
                className="p-4 rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-xs font-semibold text-[#171717]">{rule.title}</p>
                  <p className="text-[11px] text-[#77736D] mt-0.5">{rule.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleRule(rule.key)}
                  className="w-11 h-6 rounded-full transition-colors p-0.5 shrink-0"
                  style={{ backgroundColor: on ? '#216E4E' : '#D7D2C9' }}
                  aria-label={`Toggle ${rule.title}`}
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
              <div>
                <h2 className="font-display text-xl font-medium text-[#171717]">
                  {grantingAgent ? `Grant Login: ${grantingAgent.name}` : 'Invite Broker / Advisor'}
                </h2>
                <p className="text-xs text-[#77736D] mt-0.5">
                  Generates a one-time invite code tied to the broker&apos;s Google email address.
                </p>
              </div>
              <input
                type="text"
                required
                disabled={Boolean(grantingAgent)}
                placeholder="Full Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2 text-sm text-[#171717] disabled:opacity-70 focus:outline-none focus:border-[#B99A68]"
              />
              <input
                type="email"
                required
                disabled={Boolean(grantingAgent)}
                placeholder="Google Work Email (exact sign-in account)"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2 text-sm text-[#171717] disabled:opacity-70 focus:outline-none focus:border-[#B99A68]"
              />
              {!grantingAgent && (
                <>
                  <input
                    type="tel"
                    placeholder="Phone / WhatsApp"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2 text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
                  />
                  <input
                    type="text"
                    placeholder="Primary Localities (comma separated)"
                    value={territories}
                    onChange={(e) => setTerritories(e.target.value)}
                    className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2 text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
                  />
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
                  Generate Google SSO invite code for CRM console login
                </label>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowInvite(false)}
                  className="lux-btn-ghost px-4 py-2 rounded-[4px] text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="lux-btn-primary px-4 py-2 rounded-[4px] text-xs font-medium disabled:opacity-60"
                >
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
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-[4px] bg-[#171717] text-[#B99A68] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[20px]">key</span>
                </span>
                <div>
                  <h2 className="font-display text-xl font-medium text-[#171717]">
                    Share Broker Invite
                  </h2>
                  <p className="text-xs text-[#77736D]">{createdInvite.email}</p>
                </div>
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
                  className="lux-btn-primary px-3 py-2 rounded-[4px] text-xs font-medium whitespace-nowrap"
                >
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
                  className="lux-btn-ghost self-start px-3 py-1.5 rounded-[4px] text-xs font-medium"
                >
                  Copy Invite Link
                </button>
              </div>

              <p className="text-xs text-[#57534E] leading-relaxed">
                Send this link and code to <strong className="text-[#171717]">{createdInvite.name}</strong>.
                They will click <strong>Continue with Google Workspace</strong> using{' '}
                <strong>{createdInvite.email}</strong> and enter the code once — no password
                required.
              </p>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setCreatedInvite(null)}
                  className="lux-btn-primary px-4 py-2 rounded-[4px] text-xs font-medium"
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
              <div>
                <h2 className="font-display text-xl font-medium text-[#171717]">
                  Approve Broker Access
                </h2>
                <p className="text-xs text-[#77736D] mt-0.5">
                  Assign role permissions for <strong className="text-[#171717]">{reviewRequest.name}</strong> (
                  {reviewRequest.email}).
                </p>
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
                  className="lux-btn-ghost px-4 py-2 rounded-[4px] text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reviewing}
                  className="px-4 py-2 rounded-[4px] bg-[#216E4E] text-white text-xs font-semibold hover:bg-[#1A593D] disabled:opacity-60 transition-colors"
                >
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
