import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AdminLayout } from '../../components/AdminLayout';
import { StatusTag } from '../../components/StatusTag';
import { useApp } from '../../context/AppContext';
import { formatWhatsAppUrl } from '../../lib/utils';
import {
  findMatchingLead,
  isBrokerageRegistrationEnquiry,
} from '../../lib/pipelineCycle';
import {
  ENQUIRY_STATUS_TONE,
  LEAD_STAGE_TONE,
  LUX_PALETTE,
  VISIT_STATUS_TONE,
  getSourceTone,
  getToneBadgeStyle,
} from '../../lib/crmTheme';
import { AdminAccessRole, AdminInviteRecord, AgentRole, EnquiryRecord } from '../../types';
import { usePanelTransition } from '../../hooks/useAnimations';

export const EnquiriesVisitsPage: React.FC = () => {
  const {
    enquiries,
    leads,
    siteVisits,
    agents,
    properties,
    navigate,
    updateEnquiryStatus,
    promoteEnquiryToLead,
    scheduleVisitWithSync,
    completeVisitWithSync,
    updateSiteVisitStatus,
    approveBrokerAccessRequest,
    declineBrokerAccessRequest,
    showToast,
  } = useApp();

  const [tab, setTab] = useState<'enquiries' | 'visits'>('enquiries');
  const tabPanelRef = usePanelTransition<HTMLDivElement>(tab, {
    y: 10,
    duration: 0.34,
    blur: 1.5,
  });
  const [sourceFilter, setSourceFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [showSchedule, setShowSchedule] = useState(false);

  const [linkedEnquiryId, setLinkedEnquiryId] = useState<string | undefined>(undefined);
  const [prospectName, setProspectName] = useState('');
  const [prospectPhone, setProspectPhone] = useState('');
  const [propertyId, setPropertyId] = useState(properties[0]?.id || '');
  const [dateLabel, setDateLabel] = useState('Tomorrow');
  const [timeSlot, setTimeSlot] = useState('11:00 AM');
  const [tourType, setTourType] = useState<'In-Person Tour' | 'Video Walkthrough'>(
    'In-Person Tour'
  );
  const [agentName, setAgentName] = useState(agents[0]?.name || 'Rohan Kulkarni');

  // Broker onboarding approval modal
  const [approvalEnquiry, setApprovalEnquiry] = useState<EnquiryRecord | null>(null);
  const [approvalRole, setApprovalRole] = useState<AgentRole>('Senior Advisor');
  const [approvalAccessRole, setApprovalAccessRole] = useState<AdminAccessRole>('Admin');
  const [approving, setApproving] = useState(false);
  const [issuedInvite, setIssuedInvite] = useState<AdminInviteRecord | null>(null);

  const filteredEnquiries = useMemo(() => {
    return enquiries.filter((e) => {
      if (sourceFilter !== 'All' && e.source !== sourceFilter) return false;
      if (statusFilter !== 'All' && e.status !== statusFilter) return false;
      return true;
    });
  }, [enquiries, sourceFilter, statusFilter]);

  const openScheduleFor = (enquiry: EnquiryRecord) => {
    setLinkedEnquiryId(enquiry.id);
    setProspectName(enquiry.name);
    setProspectPhone(enquiry.phone);
    const match = properties.find(
      (p) => p.id === enquiry.propertyId || p.title === enquiry.propertyTitle
    );
    if (match) setPropertyId(match.id);
    setShowSchedule(true);
  };

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prospectName.trim()) return;
    const prop = properties.find((p) => p.id === propertyId);
    await scheduleVisitWithSync(
      {
        prospectName: prospectName.trim(),
        prospectPhone: prospectPhone.trim(),
        propertyId: prop?.id || '',
        propertyTitle: prop?.title || 'Curated Residence Viewing',
        propertyCode: prop?.code || 'AE-CUSTOM',
        locality: prop?.locality || 'Vashi',
        dateLabel,
        timeSlot,
        tourType,
        agentName,
        status: 'Confirmed',
      },
      { enquiryId: linkedEnquiryId }
    );
    setShowSchedule(false);
    setLinkedEnquiryId(undefined);
    setTab('visits');
    setProspectName('');
    setProspectPhone('');
  };

  const handleApproveBroker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!approvalEnquiry) return;
    setApproving(true);
    try {
      const invite = await approveBrokerAccessRequest(
        approvalEnquiry.id,
        approvalRole,
        approvalAccessRole
      );
      setApprovalEnquiry(null);
      if (invite) setIssuedInvite(invite);
    } finally {
      setApproving(false);
    }
  };

  const buildInviteLink = (code: string) =>
    `${window.location.origin}${window.location.pathname}#/admin/login?invite=${encodeURIComponent(code)}`;

  return (
    <AdminLayout
      title="Enquiries & Site Visits"
      subtitle="Promote incoming enquiries into the Leads Pipeline, coordinate tours, and approve brokerage access requests."
      actions={
        <button
          type="button"
          onClick={() => {
            setLinkedEnquiryId(undefined);
            setProspectName('');
            setProspectPhone('');
            setShowSchedule(true);
          }}
          className="lux-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-[4px] text-xs font-medium whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-[16px]">event_available</span>
          Schedule Site Visit
        </button>
      }
    >
      {/* 4 KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'New Enquiries',
            value: String(enquiries.filter((e) => e.status === 'New').length),
            sub: 'Awaiting first response',
            accent: '#B06E08',
            subColor: '#875000',
          },
          {
            label: 'Promoted to Pipeline',
            value: String(
              enquiries.filter((e) =>
                Boolean(findMatchingLead(leads, { phone: e.phone, email: e.email, name: e.name }))
              ).length
            ),
            sub: `of ${enquiries.length} total enquiries`,
            accent: '#5C549F',
            subColor: '#463F80',
          },
          {
            label: 'Upcoming Site Visits',
            value: String(
              siteVisits.filter((v) => v.status === 'Confirmed' || v.status === 'Pending').length
            ),
            sub: `${siteVisits.filter((v) => v.tourType === 'In-Person Tour').length} In-Person · ${siteVisits.filter((v) => v.tourType === 'Video Walkthrough').length} Video`,
            accent: '#2B6E9B',
            subColor: '#1D547A',
          },
          {
            label: 'Completed Tours',
            value: String(siteVisits.filter((v) => v.status === 'Completed').length),
            sub: 'Ready for negotiation debrief',
            accent: '#216E4E',
            subColor: '#1A593D',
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

      {/* Main Card */}
      <div className="bg-white border border-[#E8E3DA] rounded-[6px] overflow-hidden">
        <div className="px-5 pt-3 border-b border-[#E8E3DA] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1">
            {(
              [
                { id: 'enquiries', label: `Enquiries Inbox (${enquiries.length})` },
                { id: 'visits', label: `Site Visits Queue (${siteVisits.length})` },
              ] as const
            ).map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`relative px-3.5 py-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    active ? 'text-[#171717]' : 'text-[#77736D] hover:text-[#171717]'
                  }`}
                >
                  {t.label}
                  {active && (
                    <motion.span
                      layoutId="enq-tab-underline"
                      transition={{ type: 'spring', stiffness: 440, damping: 36 }}
                      className="absolute bottom-0 inset-x-0 h-[2px] bg-[#B99A68]"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {tab === 'enquiries' && (
            <div className="flex items-center gap-2 pb-2">
              <select
                value={sourceFilter}
                onChange={(e) => setSourceFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] text-xs text-[#171717] focus:outline-none focus:border-[#B99A68]"
              >
                <option value="All">All Sources</option>
                <option value="Website">Website Form</option>
                <option value="WhatsApp">WhatsApp</option>
                <option value="Owner">Owner Listing</option>
                <option value="Phone">Phone</option>
                <option value="Referral">Referral</option>
                <option value="Instagram">Instagram</option>
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] text-xs text-[#171717] focus:outline-none focus:border-[#B99A68]"
              >
                <option value="All">All Statuses</option>
                <option value="New">New</option>
                <option value="Contacted">Contacted</option>
                <option value="Visit Scheduled">Visit Scheduled</option>
                <option value="Converted">Converted</option>
                <option value="Closed">Closed</option>
              </select>
            </div>
          )}
        </div>

        <div ref={tabPanelRef}>
          {tab === 'enquiries' ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F7F5F0] border-b border-[#E8E3DA] text-[#77736D] uppercase tracking-[0.05em] text-[10px]">
                  <tr>
                    <th className="py-3 pl-5 pr-4 font-semibold">Prospect</th>
                    <th className="py-3 pr-4 font-semibold">Property / Request</th>
                    <th className="py-3 pr-4 font-semibold">Source</th>
                    <th className="py-3 pr-4 font-semibold">Status &amp; Pipeline</th>
                    <th className="py-3 pr-5 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE6]">
                  {filteredEnquiries.map((e) => {
                    const isBrokerReq = isBrokerageRegistrationEnquiry(e);
                    const matchedLead = isBrokerReq
                      ? undefined
                      : findMatchingLead(leads, { phone: e.phone, email: e.email, name: e.name });
                    return (
                      <tr key={e.id} className="lux-row-interactive">
                        <td className="py-3.5 pl-5 pr-4">
                          <p className="font-semibold text-[#171717]">{e.name}</p>
                          <p className="text-[#77736D] tabular-nums">
                            {e.phone}
                            {e.email ? ` · ${e.email}` : ''}
                          </p>
                        </td>
                        <td className="py-3.5 pr-4">
                          <p className="font-medium text-[#222222]">{e.propertyTitle}</p>
                          <p className="text-[#77736D]">
                            {e.propertyCode ? `${e.propertyCode} · ` : ''}
                            {e.locality}
                          </p>
                        </td>
                        <td className="py-3.5 pr-4">
                          <StatusTag tone={getSourceTone(e.source)} compact />
                        </td>
                        <td className="py-3.5 pr-4">
                          <div className="flex flex-col items-start gap-1">
                            <StatusTag tone={ENQUIRY_STATUS_TONE[e.status]} showDot compact />
                            {matchedLead && (
                              <button
                                type="button"
                                onClick={() => navigate('/admin/leads')}
                                className="inline-flex items-center gap-1 text-[10px] font-medium hover:underline"
                                style={{ color: LEAD_STAGE_TONE[matchedLead.stage].text }}
                              >
                                <span
                                  className="w-1.5 h-1.5 rounded-full"
                                  style={{ backgroundColor: LEAD_STAGE_TONE[matchedLead.stage].accent }}
                                />
                                Pipeline: {matchedLead.stage}
                              </button>
                            )}
                            {isBrokerReq && (
                              <span
                                className="text-[10px] font-semibold"
                                style={{ color: LUX_PALETTE.goldDeep }}
                              >
                                Console Access Request
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 pr-5">
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            {isBrokerReq ? (
                              e.status === 'Converted' ? (
                                <StatusTag tone={LEAD_STAGE_TONE.Converted} label="Invite Issued" compact />
                              ) : e.status === 'Closed' ? (
                                <StatusTag tone={ENQUIRY_STATUS_TONE.Closed} label="Declined" compact />
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => setApprovalEnquiry(e)}
                                    className="px-2.5 py-1.5 rounded-[4px] bg-[#216E4E] text-white font-medium hover:bg-[#1A593D] transition-colors whitespace-nowrap"
                                  >
                                    Approve &amp; Invite
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void declineBrokerAccessRequest(e.id)}
                                    className="px-2.5 py-1.5 rounded-[4px] border text-xs font-medium hover:brightness-95 transition-all whitespace-nowrap"
                                    style={getToneBadgeStyle(LEAD_STAGE_TONE.Lost)}
                                  >
                                    Decline
                                  </button>
                                </>
                              )
                            ) : e.source === 'Owner' ? (
                              <button
                                type="button"
                                onClick={() => navigate('/admin/properties/new')}
                                className="lux-btn-primary px-2.5 py-1.5 rounded-[4px] font-medium whitespace-nowrap"
                              >
                                Create Listing
                              </button>
                            ) : (
                              <>
                                {!matchedLead && e.status !== 'Closed' && (
                                  <button
                                    type="button"
                                    onClick={() => void promoteEnquiryToLead(e.id)}
                                    className="lux-btn-primary px-2.5 py-1.5 rounded-[4px] font-medium whitespace-nowrap"
                                  >
                                    Promote to Lead
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => openScheduleFor(e)}
                                  className="px-2.5 py-1.5 rounded-[4px] border font-medium hover:brightness-95 transition-all whitespace-nowrap"
                                  style={getToneBadgeStyle(LEAD_STAGE_TONE['Site Visit'])}
                                >
                                  Schedule Visit
                                </button>
                              </>
                            )}
                            {e.status === 'New' && !isBrokerReq && (
                              <button
                                type="button"
                                onClick={() => void updateEnquiryStatus(e.id, 'Contacted')}
                                className="px-2.5 py-1.5 rounded-[4px] border font-medium hover:brightness-95 transition-all whitespace-nowrap"
                                style={getToneBadgeStyle(LEAD_STAGE_TONE.Contacted)}
                              >
                                Mark Contacted
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredEnquiries.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-[#77736D]">
                        No enquiries match your filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="divide-y divide-[#EFECE6]">
              {siteVisits.map((v) => {
                const matchedLead = findMatchingLead(leads, {
                  phone: v.prospectPhone,
                  name: v.prospectName,
                });
                const vTone = VISIT_STATUS_TONE[v.status];
                return (
                  <div
                    key={v.id}
                    className="lux-row-interactive relative p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex flex-col gap-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono text-[11px] font-semibold text-[#171717] tabular-nums">
                          {v.dateLabel} · {v.timeSlot}
                        </span>
                        <StatusTag tone={vTone} showDot compact />
                        {matchedLead && (
                          <StatusTag
                            tone={LEAD_STAGE_TONE[matchedLead.stage]}
                            label={`Lead: ${matchedLead.stage}`}
                            compact
                          />
                        )}
                      </div>
                      <p className="font-display text-lg font-medium text-[#171717]">
                        {v.prospectName} — {v.propertyTitle}
                      </p>
                      <p className="text-xs text-[#77736D]">
                        {v.locality} · {v.tourType} ·{' '}
                        <span className="font-mono">{v.propertyCode}</span> · Advisor:{' '}
                        {v.agentName}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {(v.status === 'Confirmed' || v.status === 'Pending') && (
                        <>
                          <button
                            type="button"
                            onClick={() => void completeVisitWithSync(v.id, true)}
                            className="px-3 py-1.5 rounded-[4px] bg-[#216E4E] text-white text-xs font-medium hover:bg-[#1A593D] transition-colors whitespace-nowrap"
                          >
                            Complete &amp; Negotiate
                          </button>
                          <button
                            type="button"
                            onClick={() => void completeVisitWithSync(v.id, false)}
                            className="lux-btn-ghost px-3 py-1.5 rounded-[4px] text-xs font-medium whitespace-nowrap"
                          >
                            Complete Only
                          </button>
                          <button
                            type="button"
                            onClick={() => void updateSiteVisitStatus(v.id, 'Cancelled')}
                            className="px-2.5 py-1.5 rounded-[4px] border text-xs font-medium hover:brightness-95 transition-all whitespace-nowrap"
                            style={getToneBadgeStyle(LEAD_STAGE_TONE.Lost)}
                          >
                            Cancel
                          </button>
                        </>
                      )}
                      {v.status === 'Cancelled' && (
                        <button
                          type="button"
                          onClick={() => void updateSiteVisitStatus(v.id, 'Confirmed')}
                          className="px-3 py-1.5 rounded-[4px] border text-xs font-medium hover:brightness-95 transition-all whitespace-nowrap"
                          style={getToneBadgeStyle(LEAD_STAGE_TONE.Contacted)}
                        >
                          Restore Visit
                        </button>
                      )}
                      <a
                        href={formatWhatsAppUrl(
                          v.prospectPhone || '919820011223',
                          `Reminder: Your ${v.tourType} for ${v.propertyTitle} is scheduled for ${v.dateLabel} at ${v.timeSlot} with ${v.agentName}.`
                        )}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => showToast('WhatsApp reminder opened.', 'info')}
                        className="lux-btn-ghost px-3 py-1.5 rounded-[4px] text-xs font-medium whitespace-nowrap"
                      >
                        Send Reminder
                      </a>
                    </div>
                  </div>
                );
              })}
              {siteVisits.length === 0 && (
                <p className="py-10 text-center text-xs text-[#77736D]">
                  No site visits scheduled yet.
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Schedule Visit Modal */}
      <AnimatePresence>
        {showSchedule && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
            onClick={() => setShowSchedule(false)}
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onSubmit={handleSchedule}
              onClick={(e) => e.stopPropagation()}
              className="max-w-md w-full bg-white border border-[#E8E3DA] rounded-[6px] p-6 flex flex-col gap-4 shadow-2xl"
            >
              <div>
                <h2 className="font-display text-xl font-medium text-[#171717]">
                  Schedule Site Visit
                </h2>
                <p className="text-xs text-[#77736D] mt-0.5">
                  Automatically marks linked enquiry as Visit Scheduled and advances the lead to Site
                  Visit.
                </p>
              </div>
              <input
                type="text"
                required
                placeholder="Prospect Name"
                value={prospectName}
                onChange={(e) => setProspectName(e.target.value)}
                className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2 text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
              />
              <input
                type="tel"
                placeholder="Prospect Phone / WhatsApp"
                value={prospectPhone}
                onChange={(e) => setProspectPhone(e.target.value)}
                className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2 text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
              />
              <select
                value={propertyId}
                onChange={(e) => setPropertyId(e.target.value)}
                className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2 text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
              >
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} ({p.locality})
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  value={dateLabel}
                  onChange={(e) => setDateLabel(e.target.value)}
                  placeholder="Date (e.g. Tomorrow)"
                  className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2 text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
                />
                <input
                  type="text"
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                  placeholder="Time (e.g. 11:00 AM)"
                  className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2 text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={tourType}
                  onChange={(e) => setTourType(e.target.value as typeof tourType)}
                  className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2 text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
                >
                  <option value="In-Person Tour">In-Person Tour</option>
                  <option value="Video Walkthrough">Video Walkthrough</option>
                </select>
                <select
                  value={agentName}
                  onChange={(e) => setAgentName(e.target.value)}
                  className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2 text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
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
                  onClick={() => setShowSchedule(false)}
                  className="lux-btn-ghost px-4 py-2 rounded-[4px] text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-[4px] bg-[#B06E08] text-white text-xs font-semibold hover:brightness-95 transition-all"
                >
                  Confirm Visit &amp; Sync
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Approve Brokerage Access Request Modal */}
      <AnimatePresence>
        {approvalEnquiry && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
            onClick={() => setApprovalEnquiry(null)}
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onSubmit={handleApproveBroker}
              onClick={(e) => e.stopPropagation()}
              className="max-w-md w-full bg-white border border-[#E8E3DA] rounded-[6px] p-6 flex flex-col gap-4 shadow-2xl"
            >
              <div>
                <h2 className="font-display text-xl font-medium text-[#171717]">
                  Approve Brokerage Request
                </h2>
                <p className="text-xs text-[#77736D] mt-0.5">
                  Creates an advisor profile and generates a one-time Google SSO invite code for{' '}
                  <strong className="text-[#171717]">{approvalEnquiry.email}</strong>.
                </p>
              </div>
              <div className="p-3.5 rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] text-xs space-y-1">
                <p className="font-semibold text-[#171717]">{approvalEnquiry.name}</p>
                <p className="text-[#57534E]">
                  {approvalEnquiry.email} · {approvalEnquiry.phone}
                </p>
                {approvalEnquiry.propertyCode && (
                  <p className="text-[#755928] font-mono">RERA: {approvalEnquiry.propertyCode}</p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1 text-[11px] font-medium text-[#57534E]">
                  Team Role
                  <select
                    value={approvalRole}
                    onChange={(e) => setApprovalRole(e.target.value as AgentRole)}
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
                    value={approvalRole === 'Principal Broker' ? 'Principal Broker' : approvalAccessRole}
                    disabled={approvalRole === 'Principal Broker'}
                    onChange={(e) => setApprovalAccessRole(e.target.value as AdminAccessRole)}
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
                  onClick={() => setApprovalEnquiry(null)}
                  className="lux-btn-ghost px-4 py-2 rounded-[4px] text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={approving}
                  className="px-4 py-2 rounded-[4px] bg-[#216E4E] text-white text-xs font-semibold hover:bg-[#1A593D] disabled:opacity-60 transition-colors"
                >
                  {approving ? 'Issuing Invite...' : 'Approve & Generate Code'}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Issued Invite Confirmation Modal */}
      <AnimatePresence>
        {issuedInvite && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
            onClick={() => setIssuedInvite(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="max-w-md w-full bg-white border border-[#E8E3DA] rounded-[6px] p-6 flex flex-col gap-4 shadow-2xl"
            >
              <h2 className="font-display text-xl font-medium text-[#171717]">
                Broker Invite Ready
              </h2>
              <p className="text-xs text-[#77736D]">
                Share this one-time access code with{' '}
                <strong className="text-[#171717]">{issuedInvite.name}</strong> ({issuedInvite.email}
                ).
              </p>
              <div className="p-4 rounded-[4px] bg-[#F7F1E5] border border-[#DAC69E] flex items-center justify-between gap-3">
                <span className="font-mono text-xl font-bold tracking-widest text-[#171717]">
                  {issuedInvite.inviteCode}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(issuedInvite.inviteCode);
                    showToast('Invite code copied.');
                  }}
                  className="lux-btn-primary px-3 py-1.5 rounded-[4px] text-xs font-medium"
                >
                  Copy Code
                </button>
              </div>
              <p className="text-[11px] font-mono text-[#57534E] break-all bg-[#FAF8F4] p-3 rounded-[4px] border border-[#E8E3DA]">
                {buildInviteLink(issuedInvite.inviteCode)}
              </p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(buildInviteLink(issuedInvite.inviteCode));
                    showToast('Invite link copied.');
                  }}
                  className="lux-btn-ghost px-3.5 py-2 rounded-[4px] text-xs font-medium"
                >
                  Copy Link
                </button>
                <button
                  type="button"
                  onClick={() => setIssuedInvite(null)}
                  className="lux-btn-primary px-4 py-2 rounded-[4px] text-xs font-medium"
                >
                  Done
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AdminLayout>
  );
};
