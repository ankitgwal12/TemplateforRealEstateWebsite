import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Archive,
  Building2,
  Calendar,
  CalendarCheck,
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Copy,
  GitMerge,
  Inbox,
  KeyRound,
  Mail,
  MailWarning,
  MapPin,
  MessageCircle,
  Phone,
  RotateCcw,
  Search,
  ShieldCheck,
  User,
  UserCheck,
  UserPlus,
  Video,
  X,
  XCircle,
} from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { CrmKpiCard } from '../../components/CrmKpiCard';
import { StatusTag } from '../../components/StatusTag';
import { useApp } from '../../context/AppContext';
import { getInitials } from '../../lib/utils';
import { buildWhatsAppUrl } from '../../lib/whatsappHelpers';
import {
  findMatchingLead,
  isBrokerageRegistrationEnquiry,
  isNewsletterEnquiry,
} from '../../lib/pipelineCycle';
import { isRealPhone } from '../../lib/enquiryHelpers';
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
  const [searchQuery, setSearchQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [visitStatusFilter, setVisitStatusFilter] = useState('All');
  const [showSchedule, setShowSchedule] = useState(false);

  const tabPanelRef = usePanelTransition<HTMLDivElement>(
    `${tab}-${sourceFilter}-${statusFilter}-${visitStatusFilter}`,
    {
      y: 8,
      duration: 0.28,
      blur: 1,
    }
  );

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
    const q = searchQuery.trim().toLowerCase();
    return enquiries.filter((e) => {
      if (
        sourceFilter !== 'All' &&
        (e.source || '').trim().toLowerCase() !== sourceFilter.trim().toLowerCase()
      ) {
        return false;
      }
      if (statusFilter !== 'All' && e.status !== statusFilter) return false;
      if (q) {
        return (
          e.name.toLowerCase().includes(q) ||
          (e.email || '').toLowerCase().includes(q) ||
          (e.phone || '').toLowerCase().includes(q) ||
          (e.propertyTitle || '').toLowerCase().includes(q) ||
          (e.propertyCode || '').toLowerCase().includes(q) ||
          (e.locality || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [enquiries, sourceFilter, statusFilter, searchQuery]);

  const filteredVisits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return siteVisits.filter((v) => {
      if (visitStatusFilter !== 'All' && v.status !== visitStatusFilter) return false;
      if (q) {
        return (
          v.prospectName.toLowerCase().includes(q) ||
          (v.prospectPhone || '').toLowerCase().includes(q) ||
          v.propertyTitle.toLowerCase().includes(q) ||
          (v.propertyCode || '').toLowerCase().includes(q) ||
          v.locality.toLowerCase().includes(q) ||
          v.agentName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [siteVisits, visitStatusFilter, searchQuery]);

  const hasActiveFilters =
    tab === 'enquiries'
      ? sourceFilter !== 'All' || statusFilter !== 'All' || searchQuery.trim().length > 0
      : visitStatusFilter !== 'All' || searchQuery.trim().length > 0;

  const resetFilters = () => {
    setSearchQuery('');
    if (tab === 'enquiries') {
      setSourceFilter('All');
      setStatusFilter('All');
    } else {
      setVisitStatusFilter('All');
    }
  };

  const promotedCount = useMemo(
    () =>
      enquiries.filter((e) =>
        Boolean(findMatchingLead(leads, { phone: e.phone, email: e.email, name: e.name }))
      ).length,
    [enquiries, leads]
  );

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

  const newEnquiriesCount = enquiries.filter((e) => e.status === 'New').length;
  const upcomingVisitsCount = siteVisits.filter(
    (v) => v.status === 'Confirmed' || v.status === 'Pending'
  ).length;
  const completedVisitsCount = siteVisits.filter((v) => v.status === 'Completed').length;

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
          className="lux-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-[4px] text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
        >
          <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
          Schedule Site Visit
        </button>
      }
    >
      {/* 4 KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <CrmKpiCard
          label="New Enquiries"
          value={String(newEnquiriesCount)}
          subtitle="Awaiting first response"
          icon={MailWarning}
          accentColor="#B06E08"
          subtitleColor="#875000"
          onClick={() => {
            setTab('enquiries');
            setStatusFilter('New');
          }}
        />
        <CrmKpiCard
          label="Promoted to Pipeline"
          value={String(promotedCount)}
          subtitle={`of ${enquiries.length} total enquiries`}
          icon={GitMerge}
          accentColor="#5C549F"
          subtitleColor="#463F80"
          onClick={() => navigate('/admin/leads')}
        />
        <CrmKpiCard
          label="Upcoming Site Visits"
          value={String(upcomingVisitsCount)}
          subtitle={`${siteVisits.filter((v) => v.tourType === 'In-Person Tour').length} In-Person · ${siteVisits.filter((v) => v.tourType === 'Video Walkthrough').length} Video`}
          icon={CalendarClock}
          accentColor="#2B6E9B"
          subtitleColor="#1D547A"
          onClick={() => {
            setTab('visits');
            setVisitStatusFilter('Confirmed');
          }}
        />
        <CrmKpiCard
          label="Completed Tours"
          value={String(completedVisitsCount)}
          subtitle="Ready for negotiation debrief"
          icon={CheckCircle2}
          accentColor="#216E4E"
          subtitleColor="#1A593D"
          onClick={() => {
            setTab('visits');
            setVisitStatusFilter('Completed');
          }}
        />
      </div>

      {/* Main Card */}
      <div className="bg-white border border-[#E8E3DA] rounded-[6px] overflow-hidden">
        {/* Tabs Header */}
        <div className="px-4 sm:px-5 pt-2.5 border-b border-[#E8E3DA] flex items-center justify-between gap-3 overflow-x-auto max-w-full">
          <div className="flex items-center gap-1 min-w-max">
            {(
              [
                { id: 'enquiries', label: 'Enquiries Inbox', count: enquiries.length, Icon: Inbox },
                { id: 'visits', label: 'Site Visits Queue', count: siteVisits.length, Icon: CalendarCheck },
              ] as const
            ).map(({ id, label, count, Icon }) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`relative inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? 'text-[#171717]' : 'text-[#77736D] hover:text-[#171717]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{label}</span>
                  <span
                    className={`text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded-[3px] leading-none ${
                      active ? 'bg-[#F7F1E5] text-[#755928]' : 'bg-[#F4F2EE] text-[#77736D]'
                    }`}
                  >
                    {count}
                  </span>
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
        </div>

        {/* Unified Search & Filter Bar */}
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
              placeholder={
                tab === 'enquiries'
                  ? 'Search prospect, email, phone, property, or locality...'
                  : 'Search prospect, property, code, locality, or advisor...'
              }
              aria-label={tab === 'enquiries' ? 'Search enquiries' : 'Search site visits'}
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

          {tab === 'enquiries' ? (
            <>
              <select
                value={sourceFilter}
                onChange={(e) => setSourceFilter(e.target.value)}
                aria-label="Filter enquiries by source"
                className="px-3 py-2 rounded-[4px] bg-white border border-[#E8E3DA] text-xs text-[#171717] focus:outline-none focus:border-[#B99A68] cursor-pointer"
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
                aria-label="Filter enquiries by status"
                className="px-3 py-2 rounded-[4px] bg-white border border-[#E8E3DA] text-xs text-[#171717] focus:outline-none focus:border-[#B99A68] cursor-pointer"
              >
                <option value="All">All Statuses</option>
                <option value="New">New</option>
                <option value="Contacted">Contacted</option>
                <option value="Visit Scheduled">Visit Scheduled</option>
                <option value="Converted">Converted</option>
                <option value="Closed">Closed</option>
              </select>
            </>
          ) : (
            <select
              value={visitStatusFilter}
              onChange={(e) => setVisitStatusFilter(e.target.value)}
              aria-label="Filter visits by status"
              className="px-3 py-2 rounded-[4px] bg-white border border-[#E8E3DA] text-xs text-[#171717] focus:outline-none focus:border-[#B99A68] cursor-pointer"
            >
              <option value="All">All Visit Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          )}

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
        </div>

        <div ref={tabPanelRef}>
          {tab === 'enquiries' ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[960px] text-left text-xs">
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
                    const isNewsletter = isNewsletterEnquiry(e);
                    const hasRealPhone = isRealPhone(e.phone);
                    const matchedLead =
                      isBrokerReq || isNewsletter
                        ? undefined
                        : findMatchingLead(leads, { phone: e.phone, email: e.email, name: e.name });
                    return (
                      <tr key={e.id} className="lux-row-interactive">
                        <td className="py-3.5 pl-5 pr-4 align-top">
                          <div className="flex items-start gap-3">
                            <span
                              className="w-8 h-8 rounded-[4px] text-[#F7F5F0] text-[11px] font-semibold flex items-center justify-center shrink-0 border border-[#DAC69E]/40 mt-0.5"
                              style={{ backgroundColor: LUX_PALETTE.obsidian }}
                            >
                              {getInitials(e.name)}
                            </span>
                            <div className="min-w-0">
                              <p className="font-semibold text-[#171717]">{e.name}</p>
                              <div className="flex flex-wrap items-center gap-2 text-[#77736D] tabular-nums mt-0.5">
                                {hasRealPhone && (
                                  <span className="inline-flex items-center gap-1">
                                    <Phone className="w-3 h-3 text-[#8E8880]" aria-hidden="true" />
                                    {e.phone}
                                  </span>
                                )}
                                {e.email && (
                                  <span className="inline-flex items-center gap-1 truncate max-w-[190px]">
                                    <Mail className="w-3 h-3 text-[#8E8880] shrink-0" aria-hidden="true" />
                                    {e.email}
                                  </span>
                                )}
                                {!hasRealPhone && !e.email && <span>Contact not provided</span>}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 pr-4 align-top max-w-xs">
                          <p className="font-medium text-[#222222]">{e.propertyTitle}</p>
                          <p className="text-[#77736D] mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                            {e.propertyCode && (
                              <span className="font-mono text-[10px] text-[#755928]">
                                {e.propertyCode}
                              </span>
                            )}
                            {e.locality && (
                              <span className="inline-flex items-center gap-0.5">
                                <MapPin className="w-3 h-3 text-[#B99A68]" aria-hidden="true" />
                                {e.locality}
                              </span>
                            )}
                            {e.budget && (
                              <span className="font-medium text-[#171717] tabular-nums">
                                · {e.budget}
                              </span>
                            )}
                          </p>
                          {e.message && (
                            <p className="text-[11px] text-[#57534E] mt-1 line-clamp-2 leading-relaxed">
                              {e.message}
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 pr-4 align-top">
                          <StatusTag tone={getSourceTone(e.source)} compact />
                        </td>
                        <td className="py-3.5 pr-4 align-top">
                          <div className="flex flex-col items-start gap-1">
                            <StatusTag tone={ENQUIRY_STATUS_TONE[e.status]} showDot compact />
                            {matchedLead && (
                              <button
                                type="button"
                                onClick={() => navigate('/admin/leads')}
                                className="inline-flex items-center gap-1 text-[10px] font-medium hover:underline cursor-pointer"
                                style={{ color: LEAD_STAGE_TONE[matchedLead.stage].text }}
                              >
                                <GitMerge className="w-3 h-3" aria-hidden="true" />
                                Pipeline: {matchedLead.stage}
                              </button>
                            )}
                            {isBrokerReq && (
                              <span
                                className="inline-flex items-center gap-1 text-[10px] font-semibold"
                                style={{ color: LUX_PALETTE.goldDeep }}
                              >
                                <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                                Console Access Request
                              </span>
                            )}
                            {isNewsletter && (
                              <span
                                className="inline-flex items-center gap-1 text-[10px] font-semibold"
                                style={{ color: LUX_PALETTE.goldDeep }}
                              >
                                <Mail className="w-3 h-3" aria-hidden="true" />
                                Journal Subscriber
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 pr-5 align-top">
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            {hasRealPhone && !isNewsletter && (
                              <a
                                href={buildWhatsAppUrl(
                                  e.phone,
                                  `Hi ${e.name}, thank you for contacting Aurelia Estates regarding ${e.propertyTitle}. How can we assist you today?`
                                )}
                                target="_blank"
                                rel="noreferrer"
                                title="Reply on WhatsApp"
                                aria-label={`WhatsApp ${e.name}`}
                                onClick={() => showToast('WhatsApp reply opened.', 'info')}
                                className="w-7 h-7 rounded-[4px] border border-[#E8E3DA] bg-[#FAF8F4] text-[#216E4E] hover:bg-[#EAF5EE] hover:border-[#B6DAC4] flex items-center justify-center transition-colors shrink-0"
                              >
                                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                              </a>
                            )}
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
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[4px] bg-[#216E4E] text-white font-medium hover:bg-[#1A593D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                                  >
                                    <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                                    Approve &amp; Invite
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void declineBrokerAccessRequest(e.id)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[4px] border text-xs font-medium hover:brightness-95 transition-all whitespace-nowrap shrink-0 cursor-pointer"
                                    style={getToneBadgeStyle(LEAD_STAGE_TONE.Lost)}
                                  >
                                    <XCircle className="w-3 h-3" aria-hidden="true" />
                                    Decline
                                  </button>
                                </>
                              )
                            ) : isNewsletter ? (
                              e.status !== 'Closed' && (
                                <button
                                  type="button"
                                  onClick={() => void updateEnquiryStatus(e.id, 'Closed')}
                                  className="lux-btn-ghost inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[4px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
                                >
                                  <Archive className="w-3 h-3" aria-hidden="true" />
                                  Archive
                                </button>
                              )
                            ) : e.source === 'Owner' ? (
                              <button
                                type="button"
                                onClick={() => navigate('/admin/properties/new')}
                                className="lux-btn-primary inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[4px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                <Building2 className="w-3 h-3" aria-hidden="true" />
                                Create Listing
                              </button>
                            ) : (
                              <>
                                {!matchedLead && e.status !== 'Closed' && (
                                  <button
                                    type="button"
                                    onClick={() => void promoteEnquiryToLead(e.id)}
                                    className="lux-btn-primary inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[4px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
                                  >
                                    <UserPlus className="w-3 h-3" aria-hidden="true" />
                                    Promote
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => openScheduleFor(e)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[4px] border font-medium hover:brightness-95 transition-all whitespace-nowrap shrink-0 cursor-pointer"
                                  style={getToneBadgeStyle(LEAD_STAGE_TONE['Site Visit'])}
                                >
                                  <CalendarPlus className="w-3 h-3" aria-hidden="true" />
                                  Schedule
                                </button>
                              </>
                            )}
                            {e.status === 'New' && !isBrokerReq && (
                              <button
                                type="button"
                                onClick={() => void updateEnquiryStatus(e.id, 'Contacted')}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[4px] border font-medium hover:brightness-95 transition-all whitespace-nowrap shrink-0 cursor-pointer"
                                style={getToneBadgeStyle(LEAD_STAGE_TONE.Contacted)}
                              >
                                <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                                Contacted
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredEnquiries.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-14 text-center text-[#77736D]">
                        <div className="flex flex-col items-center gap-2">
                          <span className="w-10 h-10 rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] flex items-center justify-center text-[#8E8880]">
                            <Inbox className="w-5 h-5" aria-hidden="true" />
                          </span>
                          <p className="text-sm font-medium text-[#171717]">
                            No enquiries match your filters
                          </p>
                          {hasActiveFilters && (
                            <button
                              type="button"
                              onClick={resetFilters}
                              className="mt-1 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-[4px] border border-[#E8E3DA] bg-[#FAF8F4] text-xs font-medium text-[#171717] hover:border-[#B99A68] cursor-pointer"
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
            <div className="divide-y divide-[#EFECE6]">
              {filteredVisits.map((v) => {
                const matchedLead = findMatchingLead(leads, {
                  phone: v.prospectPhone,
                  name: v.prospectName,
                });
                const vTone = VISIT_STATUS_TONE[v.status];
                return (
                  <div
                    key={v.id}
                    className="lux-row-interactive relative p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <span
                        className="w-10 h-10 rounded-[4px] text-[#F7F5F0] text-xs font-semibold flex items-center justify-center shrink-0 border border-[#DAC69E]/40"
                        style={{ backgroundColor: LUX_PALETTE.obsidian }}
                      >
                        {getInitials(v.prospectName)}
                      </span>
                      <div className="flex flex-col gap-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#171717] tabular-nums">
                            <Calendar className="w-3 h-3 text-[#B99A68]" aria-hidden="true" />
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
                        <p className="font-display text-lg leading-snug font-medium text-[#171717]">
                          {v.prospectName} — {v.propertyTitle}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6B665F]">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-[#B99A68]" aria-hidden="true" />
                            {v.locality}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            {v.tourType === 'Video Walkthrough' ? (
                              <Video className="w-3 h-3 text-[#2B6E9B]" aria-hidden="true" />
                            ) : (
                              <Building2 className="w-3 h-3 text-[#8E8880]" aria-hidden="true" />
                            )}
                            {v.tourType}
                          </span>
                          <span className="font-mono text-[11px] text-[#755928]">
                            {v.propertyCode}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <UserCheck className="w-3 h-3 text-[#8E8880]" aria-hidden="true" />
                            {v.agentName}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0 pl-0 lg:pl-0">
                      {(v.status === 'Confirmed' || v.status === 'Pending') && (
                        <>
                          <button
                            type="button"
                            onClick={() => void completeVisitWithSync(v.id, true)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] bg-[#216E4E] text-white text-xs font-medium hover:bg-[#1A593D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            Complete &amp; Negotiate
                          </button>
                          <button
                            type="button"
                            onClick={() => void completeVisitWithSync(v.id, false)}
                            className="lux-btn-ghost px-3 py-1.5 rounded-[4px] text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Complete Only
                          </button>
                          <button
                            type="button"
                            onClick={() => void updateSiteVisitStatus(v.id, 'Cancelled')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[4px] border text-xs font-medium hover:brightness-95 transition-all whitespace-nowrap shrink-0 cursor-pointer"
                            style={getToneBadgeStyle(LEAD_STAGE_TONE.Lost)}
                          >
                            <XCircle className="w-3 h-3" aria-hidden="true" />
                            Cancel
                          </button>
                        </>
                      )}
                      {v.status === 'Cancelled' && (
                        <button
                          type="button"
                          onClick={() => void updateSiteVisitStatus(v.id, 'Confirmed')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[4px] border text-xs font-medium hover:brightness-95 transition-all whitespace-nowrap shrink-0 cursor-pointer"
                          style={getToneBadgeStyle(LEAD_STAGE_TONE.Contacted)}
                        >
                          <RotateCcw className="w-3 h-3" aria-hidden="true" />
                          Restore Visit
                        </button>
                      )}
                      {(() => {
                        const reminderUrl = isRealPhone(v.prospectPhone)
                          ? buildWhatsAppUrl(
                              v.prospectPhone,
                              `Reminder: Your ${v.tourType} for ${v.propertyTitle} is scheduled for ${v.dateLabel} at ${v.timeSlot} with ${v.agentName}.`
                            )
                          : '';
                        return reminderUrl ? (
                          <a
                            href={reminderUrl}
                            target="_blank"
                            rel="noreferrer"
                            onClick={() => showToast('WhatsApp reminder opened.', 'info')}
                            className="lux-btn-ghost inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] text-xs font-medium whitespace-nowrap shrink-0"
                          >
                            <MessageCircle className="w-3.5 h-3.5 text-[#216E4E]" aria-hidden="true" />
                            Send Reminder
                          </a>
                        ) : (
                          <span
                            title="No valid phone number on file for WhatsApp reminder"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] border border-[#E8E3DA] bg-[#FAF8F4] text-[#969087] text-xs font-medium whitespace-nowrap shrink-0 cursor-not-allowed"
                          >
                            <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            No WhatsApp
                          </span>
                        );
                      })()}
                    </div>
                  </div>
                );
              })}
              {filteredVisits.length === 0 && (
                <div className="py-14 text-center text-[#77736D] flex flex-col items-center gap-2">
                  <span className="w-10 h-10 rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] flex items-center justify-center text-[#8E8880]">
                    <CalendarCheck className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <p className="text-sm font-medium text-[#171717]">
                    {hasActiveFilters
                      ? 'No site visits match your filters'
                      : 'No site visits scheduled yet'}
                  </p>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="mt-1 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-[4px] border border-[#E8E3DA] bg-[#FAF8F4] text-xs font-medium text-[#171717] hover:border-[#B99A68] cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" aria-hidden="true" />
                      Reset Filters
                    </button>
                  )}
                </div>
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
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] text-[#B06E08] flex items-center justify-center shrink-0">
                    <CalendarPlus className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="font-display text-xl font-medium text-[#171717]">
                      Schedule Site Visit
                    </h2>
                    <p className="text-[11px] text-[#77736D]">
                      Syncs linked enquiry &amp; advances lead stage automatically.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSchedule(false)}
                  aria-label="Close modal"
                  className="w-8 h-8 rounded-[4px] hover:bg-[#F2EFE8] flex items-center justify-center text-[#57534E] hover:text-[#171717] cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <label className="flex flex-col gap-1 text-[11px] font-medium text-[#57534E]">
                Prospect Name
                <div className="relative">
                  <User className="w-3.5 h-3.5 text-[#8E8880] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                  <input
                    type="text"
                    required
                    placeholder="Full name"
                    value={prospectName}
                    onChange={(e) => setProspectName(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
                  />
                </div>
              </label>

              <label className="flex flex-col gap-1 text-[11px] font-medium text-[#57534E]">
                Phone / WhatsApp
                <div className="relative">
                  <Phone className="w-3.5 h-3.5 text-[#8E8880] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                  <input
                    type="tel"
                    placeholder="+91 98200 00000"
                    value={prospectPhone}
                    onChange={(e) => setProspectPhone(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
                  />
                </div>
              </label>

              <label className="flex flex-col gap-1 text-[11px] font-medium text-[#57534E]">
                Property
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
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1 text-[11px] font-medium text-[#57534E]">
                  Date
                  <div className="relative">
                    <Calendar className="w-3.5 h-3.5 text-[#8E8880] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                    <input
                      type="text"
                      value={dateLabel}
                      onChange={(e) => setDateLabel(e.target.value)}
                      placeholder="Tomorrow"
                      className="w-full pl-9 pr-3 py-2 rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
                    />
                  </div>
                </label>
                <label className="flex flex-col gap-1 text-[11px] font-medium text-[#57534E]">
                  Time Slot
                  <div className="relative">
                    <Clock className="w-3.5 h-3.5 text-[#8E8880] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                    <input
                      type="text"
                      value={timeSlot}
                      onChange={(e) => setTimeSlot(e.target.value)}
                      placeholder="11:00 AM"
                      className="w-full pl-9 pr-3 py-2 rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
                    />
                  </div>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1 text-[11px] font-medium text-[#57534E]">
                  Tour Format
                  <select
                    value={tourType}
                    onChange={(e) => setTourType(e.target.value as typeof tourType)}
                    className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2 text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
                  >
                    <option value="In-Person Tour">In-Person Tour</option>
                    <option value="Video Walkthrough">Video Walkthrough</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1 text-[11px] font-medium text-[#57534E]">
                  Assigned Advisor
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
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowSchedule(false)}
                  className="lux-btn-ghost px-4 py-2 rounded-[4px] text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[4px] bg-[#B06E08] text-white text-xs font-semibold hover:brightness-95 transition-all cursor-pointer"
                >
                  <CalendarCheck className="w-3.5 h-3.5" aria-hidden="true" />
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
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-[4px] bg-[#EAF5EE] border border-[#B6DAC4] text-[#216E4E] flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="font-display text-xl font-medium text-[#171717]">
                      Approve Brokerage Request
                    </h2>
                    <p className="text-[11px] text-[#77736D]">
                      Generates a one-time invite code for{' '}
                      <strong className="text-[#171717]">{approvalEnquiry.email}</strong>.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setApprovalEnquiry(null)}
                  aria-label="Close modal"
                  className="w-8 h-8 rounded-[4px] hover:bg-[#F2EFE8] flex items-center justify-center text-[#57534E] hover:text-[#171717] cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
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
                  className="lux-btn-ghost px-4 py-2 rounded-[4px] text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={approving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[4px] bg-[#216E4E] text-white text-xs font-semibold hover:bg-[#1A593D] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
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
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-[4px] bg-[#171717] text-[#DAC69E] flex items-center justify-center shrink-0">
                    <KeyRound className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="font-display text-xl font-medium text-[#171717]">
                      Broker Invite Ready
                    </h2>
                    <p className="text-xs text-[#77736D]">
                      {issuedInvite.name} ({issuedInvite.email})
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIssuedInvite(null)}
                  aria-label="Close modal"
                  className="w-8 h-8 rounded-[4px] hover:bg-[#F2EFE8] flex items-center justify-center text-[#57534E] hover:text-[#171717] cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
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
                  className="lux-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] text-xs font-medium cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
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
                  className="lux-btn-ghost inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[4px] text-xs font-medium cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  Copy Link
                </button>
                <button
                  type="button"
                  onClick={() => setIssuedInvite(null)}
                  className="lux-btn-primary px-4 py-2 rounded-[4px] text-xs font-medium cursor-pointer"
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
