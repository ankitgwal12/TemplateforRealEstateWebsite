import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  Calendar,
  CalendarPlus,
  Clock,
  Download,
  Footprints,
  Handshake,
  History,
  Inbox,
  LayoutGrid,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  PhoneCall,
  RotateCcw,
  Save,
  Search,
  Table2,
  Trophy,
  User,
  UserPlus,
  X,
  XCircle,
} from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { StatusTag } from '../../components/StatusTag';
import { useApp } from '../../context/AppContext';
import { exportToCsv, getInitials } from '../../lib/utils';
import { buildTelHref, buildWhatsAppUrl } from '../../lib/whatsappHelpers';
import { isRealPhone } from '../../lib/enquiryHelpers';
import {
  ACTIVE_PIPELINE_STAGES,
  ALL_PIPELINE_STAGES,
  PIPELINE_STAGE_META,
  computePipelineMetrics,
  findMatchingEnquiry,
  findMatchingProperty,
  getAllowedLeadTransitions,
  getNextLeadStage,
  getPrevLeadStage,
  getPropertyStatusForConvertedLead,
  parseStageHistory,
} from '../../lib/pipelineCycle';
import {
  ENQUIRY_STATUS_TONE,
  LEAD_STAGE_TONE,
  LISTING_STATUS_TONE,
  LUX_PALETTE,
  getPurposeTone,
  getSourceTone,
  getToneBadgeStyle,
} from '../../lib/crmTheme';
import { LeadRecord, LeadStage } from '../../types';
import { usePanelTransition } from '../../hooks/useAnimations';

const STAGE_ICONS: Record<
  LeadStage,
  React.ComponentType<{
    className?: string;
    style?: React.CSSProperties;
    'aria-hidden'?: boolean | 'true' | 'false';
  }>
> = {
  New: Inbox,
  Contacted: PhoneCall,
  Qualified: BadgeCheck,
  'Site Visit': Footprints,
  Negotiation: Handshake,
  Converted: Trophy,
  Lost: XCircle,
};

export const LeadsPipelinePage: React.FC = () => {
  const {
    enquiries,
    leads,
    siteVisits,
    properties,
    agents,
    createLead,
    updateLead,
    transitionLeadStageWithSync,
    scheduleVisitWithSync,
    showToast,
  } = useApp();

  const [view, setView] = useState<'kanban' | 'table'>('kanban');
  const viewPanelRef = usePanelTransition<HTMLDivElement>(view, {
    y: 8,
    duration: 0.28,
    blur: 1,
  });
  const [stageFilter, setStageFilter] = useState<'All' | LeadStage>('All');
  const [purposeFilter, setPurposeFilter] = useState('All');
  const [sourceFilter, setSourceFilter] = useState('All');
  const [agentFilter, setAgentFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showLostCol, setShowLostCol] = useState(true);

  const [activeLeadId, setActiveLeadId] = useState<string | null>(null);
  const [transitionReason, setTransitionReason] = useState('');
  const [syncPropertyOnClose, setSyncPropertyOnClose] = useState(true);
  const [selectedPropertyId, setSelectedPropertyId] = useState('');
  const [transitioning, setTransitioning] = useState(false);

  const [showAddModal, setShowAddModal] = useState(false);
  const [showVisitModal, setShowVisitModal] = useState(false);

  // Add lead form state
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPurpose, setNewPurpose] = useState<LeadRecord['purpose']>('Buy');
  const [newConfig, setNewConfig] = useState('3 BHK');
  const [newLocality, setNewLocality] = useState('Vashi');
  const [newBudget, setNewBudget] = useState('₹2.50 Cr');
  const [newSource, setNewSource] = useState('WhatsApp');
  const [newAgent, setNewAgent] = useState(agents[0]?.name || 'Rohan Kulkarni');

  // Quick schedule visit modal state
  const [visitPropertyId, setVisitPropertyId] = useState(properties[0]?.id || '');
  const [visitDate, setVisitDate] = useState('Tomorrow');
  const [visitSlot, setVisitSlot] = useState('11:00 AM');
  const [visitType, setVisitType] = useState<'In-Person Tour' | 'Video Walkthrough'>(
    'In-Person Tour'
  );

  // Always read the freshest record from context state so cross-entity updates reflect immediately
  const activeLead = useMemo(
    () => (activeLeadId ? leads.find((l) => l.id === activeLeadId) || null : null),
    [activeLeadId, leads]
  );

  const metrics = useMemo(
    () => computePipelineMetrics(enquiries, leads, siteVisits, properties),
    [enquiries, leads, siteVisits, properties]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return leads.filter((l) => {
      if (stageFilter !== 'All' && l.stage !== stageFilter) return false;
      if (purposeFilter !== 'All' && l.purpose !== purposeFilter) return false;
      if (
        sourceFilter !== 'All' &&
        !(l.source || '').trim().toLowerCase().includes(sourceFilter.trim().toLowerCase())
      ) {
        return false;
      }
      if (agentFilter !== 'All' && l.agentName !== agentFilter) return false;
      if (q) {
        return (
          l.name.toLowerCase().includes(q) ||
          l.locality.toLowerCase().includes(q) ||
          (l.phone || '').toLowerCase().includes(q) ||
          (l.highlightTag || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [leads, stageFilter, purposeFilter, sourceFilter, agentFilter, searchQuery]);

  const hasActiveFilters =
    stageFilter !== 'All' ||
    purposeFilter !== 'All' ||
    sourceFilter !== 'All' ||
    agentFilter !== 'All' ||
    searchQuery.trim().length > 0;

  const resetFilters = () => {
    setStageFilter('All');
    setPurposeFilter('All');
    setSourceFilter('All');
    setAgentFilter('All');
    setSearchQuery('');
  };

  const visibleKanbanStages = useMemo(() => {
    if (stageFilter !== 'All') return [stageFilter];
    return showLostCol ? ALL_PIPELINE_STAGES : ACTIVE_PIPELINE_STAGES;
  }, [stageFilter, showLostCol]);

  const activeLinkedEnquiry = useMemo(
    () =>
      activeLead
        ? findMatchingEnquiry(enquiries, {
            phone: activeLead.phone,
            email: activeLead.email,
            name: activeLead.name,
          })
        : undefined,
    [activeLead, enquiries]
  );

  const activeLinkedProperty = useMemo(
    () =>
      activeLead
        ? findMatchingProperty(properties, {
            propertyId: selectedPropertyId || activeLinkedEnquiry?.propertyId,
            propertyCode: activeLinkedEnquiry?.propertyCode,
            propertyTitle: activeLinkedEnquiry?.propertyTitle,
            notes: activeLead.notes,
          })
        : undefined,
    [activeLead, activeLinkedEnquiry, properties, selectedPropertyId]
  );

  const activeStageHistory = useMemo(
    () => parseStageHistory(activeLead?.notes),
    [activeLead?.notes]
  );

  const handleOpenLead = (lead: LeadRecord) => {
    setActiveLeadId(lead.id);
    setTransitionReason('');
    setSelectedPropertyId('');
    const matchedProp = findMatchingProperty(properties, { notes: lead.notes });
    setVisitPropertyId(matchedProp?.id || properties[0]?.id || '');
  };

  const handleExport = () => {
    exportToCsv(
      'aurelia-leads.csv',
      ['Name', 'Phone', 'Purpose', 'Locality', 'Budget', 'Source', 'Agent', 'Stage', 'Next Follow-up'],
      filtered.map((l) => [
        l.name,
        l.phone,
        l.purpose,
        l.locality,
        l.budget,
        l.source,
        l.agentName,
        l.stage,
        l.nextFollowUp || '',
      ])
    );
    showToast('Leads CSV exported.');
  };

  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    await createLead({
      name: newName.trim(),
      phone: newPhone.trim(),
      email: newEmail.trim() || undefined,
      purpose: newPurpose,
      configuration: newConfig,
      locality: newLocality,
      budget: newBudget,
      source: newSource,
      agentName: newAgent,
      stage: 'New',
      nextFollowUp: 'Within 15 min SLA',
      notes: '',
    });
    setShowAddModal(false);
    setNewName('');
    setNewPhone('');
    setNewEmail('');
  };

  const handleTransition = async (lead: LeadRecord, toStage: LeadStage) => {
    setTransitioning(true);
    try {
      const ok = await transitionLeadStageWithSync(lead.id, toStage, {
        reason: transitionReason.trim() || undefined,
        syncPropertyStatus: syncPropertyOnClose,
        propertyId: selectedPropertyId || activeLinkedProperty?.id,
      });
      if (ok) {
        setTransitionReason('');
      }
    } catch {
      showToast(
        'Could not update lead stage. Please check your permissions and try again.',
        'error'
      );
    } finally {
      setTransitioning(false);
    }
  };

  const handleQuickScheduleVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLead) return;
    const prop = properties.find((p) => p.id === visitPropertyId) || properties[0];
    await scheduleVisitWithSync(
      {
        prospectName: activeLead.name,
        prospectPhone: activeLead.phone || '',
        propertyId: prop?.id || '',
        propertyTitle: prop?.title || 'Curated Residence Viewing',
        propertyCode: prop?.code || 'AE-CUSTOM',
        locality: prop?.locality || activeLead.locality || 'Vashi',
        dateLabel: visitDate,
        timeSlot: visitSlot,
        tourType: visitType,
        agentName: activeLead.agentName || agents[0]?.name || 'Rohan Kulkarni',
        status: 'Confirmed',
      },
      {
        enquiryId: activeLinkedEnquiry?.id,
        leadId: activeLead.id,
      }
    );
    setShowVisitModal(false);
  };

  return (
    <AdminLayout
      title="Leads CRM Pipeline Cycle"
      subtitle="Guided stage-by-stage progression from enquiry intake through site visit, negotiation, closure, and reopen cycles."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-0.5 rounded-[4px] bg-[#EFECE6] border border-[#E8E3DA] text-xs shrink-0">
            {(
              [
                { id: 'kanban', label: 'Kanban', Icon: LayoutGrid },
                { id: 'table', label: 'Table', Icon: Table2 },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = view === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setView(id)}
                  aria-pressed={active}
                  className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[3px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                    active ? 'text-[#F7F5F0]' : 'text-[#57534E] hover:text-[#171717]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="pipeline-view-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-[3px] bg-[#171717]"
                    />
                  )}
                  <Icon className="w-3.5 h-3.5 relative z-10" aria-hidden="true" />
                  <span className="relative z-10">{label}</span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={handleExport}
            className="lux-btn-ghost inline-flex items-center gap-1.5 px-3 py-2 rounded-[4px] text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Export
          </button>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="lux-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[4px] text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
            Add Lead
          </button>
        </div>
      }
    >
      {/* Pipeline Cycle Stepper & Summary */}
      <div className="bg-white border border-[#E8E3DA] rounded-[6px] p-4 sm:p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-medium text-[#171717]">
              Pipeline Cycle Stages
            </h2>
            <p className="text-xs text-[#77736D] mt-0.5 tabular-nums">
              Click any stage to filter. Active:{' '}
              <strong className="text-[#171717]">{metrics.activeLeads}</strong> · Won:{' '}
              <strong className="text-[#1A593D]">{metrics.convertedCount}</strong> · Lost:{' '}
              <strong className="text-[#8C2525]">{metrics.lostCount}</strong> · Win Rate:{' '}
              <strong className="text-[#755928]">{metrics.winRatePct}%</strong>
            </p>
          </div>
          {stageFilter !== 'All' && (
            <button
              type="button"
              onClick={() => setStageFilter('All')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#755928] hover:text-[#171717] transition-colors cursor-pointer"
            >
              Show all stages
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-2.5">
          {ALL_PIPELINE_STAGES.map((stage, idx) => {
            const meta = PIPELINE_STAGE_META[stage];
            const tone = LEAD_STAGE_TONE[stage];
            const StageIcon = STAGE_ICONS[stage];
            const count = metrics.countsByStage[stage];
            const reach = metrics.stageReach.find((r) => r.stage === stage);
            const active = stageFilter === stage;
            return (
              <button
                key={stage}
                type="button"
                onClick={() => setStageFilter(active ? 'All' : stage)}
                className="lux-card-interactive relative overflow-hidden p-3 rounded-[4px] border text-left transition-all flex flex-col gap-1.5 cursor-pointer"
                style={{
                  backgroundColor: active ? tone.bg : '#FFFFFF',
                  borderColor: active ? tone.accent : tone.border,
                  boxShadow: active ? `0 0 0 1px ${tone.accent}` : undefined,
                }}
              >
                <span
                  className="absolute top-0 inset-x-0 h-[2px]"
                  style={{ backgroundColor: tone.accent }}
                  aria-hidden="true"
                />
                <div className="flex items-center justify-between gap-1">
                  <span
                    className="font-mono text-[10px] uppercase tracking-wider"
                    style={{ color: tone.text }}
                  >
                    {stage === 'Lost' ? 'Exit' : `0${idx + 1}`}
                  </span>
                  <span
                    className="w-6 h-6 rounded-[4px] flex items-center justify-center shrink-0 border border-[#EFECE6]"
                    style={{
                      backgroundColor: active ? '#FFFFFF' : '#FAF8F4',
                      color: tone.accent,
                    }}
                  >
                    <StageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </div>
                <p
                  className="text-xs font-semibold truncate"
                  style={{ color: tone.text }}
                >
                  {meta.label}
                </p>
                <div className="flex items-baseline justify-between gap-1 pt-0.5">
                  <span className="font-display text-2xl leading-tight font-medium text-[#171717] tabular-nums">
                    {count}
                  </span>
                  <span className="text-[10px] text-[#77736D] tabular-nums">
                    {stage === 'Lost' ? 'Reopenable' : `${reach?.pctOfTotal ?? 0}%`}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filters */}
      <div className="p-3.5 rounded-[6px] bg-white border border-[#E8E3DA] flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-0 w-full sm:min-w-[210px] sm:max-w-sm">
          <Search
            className="w-3.5 h-3.5 text-[#8E8880] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search name, locality, phone..."
            aria-label="Search leads"
            className="w-full pl-9 pr-8 py-2 rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] text-xs text-[#171717] placeholder:text-[#8E8880] focus:outline-none focus:border-[#B99A68] focus:bg-white transition-colors"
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
          value={purposeFilter}
          onChange={(e) => setPurposeFilter(e.target.value)}
          aria-label="Filter leads by purpose"
          className="px-3 py-2 rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] text-xs text-[#171717] focus:outline-none focus:border-[#B99A68] cursor-pointer"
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
          aria-label="Filter leads by source"
          className="px-3 py-2 rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] text-xs text-[#171717] focus:outline-none focus:border-[#B99A68] cursor-pointer"
        >
          <option value="All">All Sources</option>
          <option value="WhatsApp">WhatsApp</option>
          <option value="Website">Website</option>
          <option value="Instagram">Instagram</option>
          <option value="Referral">Referral</option>
          <option value="Phone">Phone</option>
        </select>
        <select
          value={agentFilter}
          onChange={(e) => setAgentFilter(e.target.value)}
          aria-label="Filter leads by agent"
          className="px-3 py-2 rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] text-xs text-[#171717] focus:outline-none focus:border-[#B99A68] cursor-pointer"
        >
          <option value="All">All Agents</option>
          {agents.map((a) => (
            <option key={a.id} value={a.name}>
              {a.name}
            </option>
          ))}
        </select>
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
        {view === 'kanban' && stageFilter === 'All' && (
          <label className="ml-auto inline-flex items-center gap-2 text-xs text-[#57534E] cursor-pointer whitespace-nowrap">
            <input
              type="checkbox"
              checked={showLostCol}
              onChange={(e) => setShowLostCol(e.target.checked)}
              className="w-3.5 h-3.5 accent-[#A62626]"
            />
            Show Lost column ({metrics.lostCount})
          </label>
        )}
      </div>

      <div ref={viewPanelRef}>
        {view === 'kanban' ? (
          <div className="overflow-x-auto pb-2" data-lenis-prevent>
            <div
              className="grid gap-3.5 items-start"
              style={{
                gridTemplateColumns:
                  visibleKanbanStages.length === 1
                    ? 'minmax(280px, 420px)'
                    : `repeat(${visibleKanbanStages.length}, minmax(242px, 1fr))`,
              }}
            >
              {visibleKanbanStages.map((stage) => {
                const meta = PIPELINE_STAGE_META[stage];
                const tone = LEAD_STAGE_TONE[stage];
                const StageIcon = STAGE_ICONS[stage];
                const items = filtered.filter((l) => l.stage === stage);
                const nextStage = getNextLeadStage(stage);
                const nextTone = nextStage ? LEAD_STAGE_TONE[nextStage] : null;
                return (
                  <div
                    key={stage}
                    className="relative overflow-hidden bg-[#F2EFE8]/85 border rounded-[6px] p-3 flex flex-col gap-3 min-h-[320px]"
                    style={{ borderColor: tone.border }}
                  >
                    <span
                      className="absolute top-0 inset-x-0 h-[3px]"
                      style={{ backgroundColor: tone.accent }}
                      aria-hidden="true"
                    />
                    <div className="flex items-start justify-between px-0.5 pt-1 pb-2 border-b border-[#E8E3DA]">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <StageIcon
                            className="w-3.5 h-3.5 shrink-0"
                            aria-hidden="true"
                            style={{ color: tone.accent }}
                          />
                          <h3
                            className="text-xs font-semibold truncate"
                            style={{ color: tone.text }}
                          >
                            {stage}
                          </h3>
                        </div>
                        <p className="text-[10px] text-[#77736D] mt-0.5 truncate">
                          {meta.slaLabel}
                        </p>
                      </div>
                      <span
                        className="px-1.5 py-0.5 rounded-[3px] border text-[11px] font-semibold tabular-nums"
                        style={getToneBadgeStyle(tone)}
                      >
                        {items.length}
                      </span>
                    </div>

                    {items.map((lead) => (
                      <div
                        key={lead.id}
                        className="lux-card-interactive p-3.5 rounded-[4px] bg-white border border-[#E8E3DA] hover:border-[#B99A68] flex flex-col gap-2"
                      >
                        <button
                          type="button"
                          onClick={() => handleOpenLead(lead)}
                          className="text-left flex flex-col gap-2 cursor-pointer"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className="w-6 h-6 rounded-[4px] text-[#F7F5F0] text-[10px] font-semibold flex items-center justify-center shrink-0 border border-[#DAC69E]/40"
                                style={{ backgroundColor: LUX_PALETTE.obsidian }}
                              >
                                {getInitials(lead.name)}
                              </span>
                              <p className="text-xs font-semibold text-[#171717] leading-snug truncate">
                                {lead.name}
                              </p>
                            </div>
                            {lead.highlightTag && (
                              <span className="text-[9px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded-[3px] bg-[#F7F1E5] border border-[#DAC69E] text-[#755928] shrink-0 max-w-[82px] truncate">
                                {lead.highlightTag}
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <StatusTag tone={getPurposeTone(lead.purpose)} compact />
                            <span className="inline-flex items-center gap-1 text-[11px] text-[#57534E]">
                              <MapPin className="w-3 h-3 text-[#B99A68] shrink-0" aria-hidden="true" />
                              {lead.configuration} · {lead.locality}
                            </span>
                          </div>
                          <p className="text-base font-display font-medium text-[#171717] tabular-nums">
                            {lead.budget}
                          </p>
                          {lead.nextFollowUp && (
                            <p className="inline-flex items-center gap-1 text-[10px] text-[#77736D] truncate">
                              <Clock className="w-3 h-3 text-[#8E8880] shrink-0" aria-hidden="true" />
                              {lead.nextFollowUp}
                            </p>
                          )}
                        </button>

                        <div className="pt-2 border-t border-[#EFECE6] flex items-center justify-between gap-2 text-[10px]">
                          <span className="truncate text-[#77736D]">
                            {lead.source} · {lead.agentName.split(' ')[0]}
                          </span>
                          {nextStage && nextTone && (
                            <button
                              type="button"
                              onClick={() => {
                                if (stage === 'Qualified') {
                                  handleOpenLead(lead);
                                } else {
                                  void handleTransition(lead, nextStage);
                                }
                              }}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-[3px] border font-semibold transition-all hover:brightness-95 whitespace-nowrap cursor-pointer"
                              style={getToneBadgeStyle(nextTone)}
                              title={`Move to ${nextStage}`}
                            >
                              {PIPELINE_STAGE_META[nextStage].shortLabel}
                              <ArrowRight className="w-2.5 h-2.5" aria-hidden="true" />
                            </button>
                          )}
                          {stage === 'Lost' && (
                            <button
                              type="button"
                              onClick={() => void handleTransition(lead, 'Contacted')}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-[3px] border font-semibold transition-all hover:brightness-95 whitespace-nowrap cursor-pointer"
                              style={getToneBadgeStyle(LEAD_STAGE_TONE.Contacted)}
                            >
                              <RotateCcw className="w-2.5 h-2.5" aria-hidden="true" />
                              Reopen
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                    {items.length === 0 && (
                      <p className="text-[11px] text-[#8E8880] text-center py-8 border border-dashed border-[#D7D2C9] rounded-[4px]">
                        No leads in {stage}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="bg-white border border-[#E8E3DA] rounded-[6px] overflow-x-auto">
            <table className="w-full min-w-[960px] text-left text-xs">
              <thead className="bg-[#F7F5F0] border-b border-[#E8E3DA] text-[#77736D] uppercase tracking-[0.05em] text-[10px]">
                <tr>
                  <th className="py-3 pl-5 pr-4 font-semibold">Customer</th>
                  <th className="py-3 pr-4 font-semibold">Purpose</th>
                  <th className="py-3 pr-4 font-semibold">Locality</th>
                  <th className="py-3 pr-4 font-semibold">Budget</th>
                  <th className="py-3 pr-4 font-semibold">Source</th>
                  <th className="py-3 pr-4 font-semibold">Agent</th>
                  <th className="py-3 pr-4 font-semibold">Follow-up</th>
                  <th className="py-3 pr-5 font-semibold">Stage (Allowed Moves)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE6]">
                {filtered.map((lead) => {
                  const allowed = getAllowedLeadTransitions(lead.stage);
                  const tone = LEAD_STAGE_TONE[lead.stage];
                  return (
                    <tr
                      key={lead.id}
                      onClick={() => handleOpenLead(lead)}
                      className="lux-row-interactive cursor-pointer"
                    >
                      <td className="py-3 pl-5 pr-4">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="w-8 h-8 rounded-[4px] text-[#F7F5F0] text-[10px] font-semibold flex items-center justify-center shrink-0 border border-[#DAC69E]/40"
                            style={{ backgroundColor: LUX_PALETTE.obsidian }}
                          >
                            {getInitials(lead.name)}
                          </span>
                          <div className="min-w-0">
                            <p className="font-semibold text-[#171717] truncate">{lead.name}</p>
                            <p className="text-[11px] text-[#77736D] tabular-nums">
                              {lead.phone || lead.source}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 pr-4">
                        <StatusTag tone={getPurposeTone(lead.purpose)} compact />
                      </td>
                      <td className="py-3 pr-4 text-[#57534E]">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-[#B99A68]" aria-hidden="true" />
                          {lead.locality}
                        </span>
                      </td>
                      <td className="py-3 pr-4 font-semibold text-[#171717] tabular-nums whitespace-nowrap">
                        {lead.budget}
                      </td>
                      <td className="py-3 pr-4">
                        <StatusTag tone={getSourceTone(lead.source)} compact />
                      </td>
                      <td className="py-3 pr-4 text-[#57534E]">{lead.agentName}</td>
                      <td className="py-3 pr-4 text-[#77736D] max-w-[160px] truncate">
                        {lead.nextFollowUp || '—'}
                      </td>
                      <td className="py-3 pr-5" onClick={(e) => e.stopPropagation()}>
                        <select
                          value={lead.stage}
                          onChange={(e) =>
                            void transitionLeadStageWithSync(lead.id, e.target.value as LeadStage, {
                              syncPropertyStatus: true,
                            })
                          }
                          aria-label={`Stage for ${lead.name}`}
                          className="rounded-[4px] border px-2 py-1 text-[11px] font-medium cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#B99A68]"
                          style={getToneBadgeStyle(tone)}
                        >
                          <option value={lead.stage}>{lead.stage} (current)</option>
                          {allowed.map((s) => (
                            <option key={s} value={s}>
                              → {s}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-[#77736D]">
                      <div className="flex flex-col items-center gap-2">
                        <p className="text-sm font-medium text-[#171717]">
                          No leads match your filters
                        </p>
                        {hasActiveFilters && (
                          <button
                            type="button"
                            onClick={resetFilters}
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
        )}
      </div>

      {/* Slide-over Lead Detail Drawer with Guided Stage Transitions */}
      <AnimatePresence>
        {activeLead && (() => {
          const meta = PIPELINE_STAGE_META[activeLead.stage];
          const tone = LEAD_STAGE_TONE[activeLead.stage];
          const nextStage = getNextLeadStage(activeLead.stage);
          const prevStage = getPrevLeadStage(activeLead.stage);
          const allowedMoves = getAllowedLeadTransitions(activeLead.stage);
          const canLose = allowedMoves.includes('Lost');
          const targetPropertyStatus =
            nextStage === 'Converted'
              ? getPropertyStatusForConvertedLead(activeLead.purpose)
              : nextStage === 'Negotiation'
                ? 'Under Negotiation'
                : null;

          return (
            <motion.div
              key="lead-drawer-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex justify-end"
              onClick={() => setActiveLeadId(null)}
            >
              <motion.div
                key="lead-drawer-panel"
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                data-lenis-prevent
                className="relative w-full max-w-lg bg-white h-full p-6 flex flex-col gap-5 overflow-y-auto border-l border-[#E8E3DA] shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <span
                  className="absolute top-0 inset-x-0 h-[3px]"
                  style={{ backgroundColor: tone.accent }}
                  aria-hidden="true"
                />
                <div className="flex items-start justify-between gap-3 pt-1">
                  <div className="flex items-start gap-3">
                    <span
                      className="w-11 h-11 rounded-[4px] text-[#F7F5F0] text-sm font-semibold flex items-center justify-center shrink-0 border border-[#DAC69E]/40"
                      style={{ backgroundColor: LUX_PALETTE.obsidian }}
                    >
                      {getInitials(activeLead.name)}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-2xl leading-tight font-medium text-[#171717]">
                          {activeLead.name}
                        </h2>
                        <StatusTag tone={tone} showDot />
                      </div>
                      <p className="text-xs text-[#77736D] tabular-nums mt-1">
                        {activeLead.phone || 'No phone'} · {activeLead.purpose} ·{' '}
                        <span className="font-semibold text-[#171717]">{activeLead.budget}</span>
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveLeadId(null)}
                    className="w-8 h-8 rounded-[4px] hover:bg-[#F2EFE8] flex items-center justify-center shrink-0 text-[#57534E] hover:text-[#171717] transition-colors cursor-pointer"
                    aria-label="Close lead details"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                {/* Quick contact actions */}
                {(() => {
                  const hasPhone = isRealPhone(activeLead.phone);
                  const callHref = buildTelHref(activeLead.phone);
                  const leadWaHref = buildWhatsAppUrl(
                    activeLead.phone,
                    `Hi ${activeLead.name}, following up on your ${activeLead.configuration} requirement in ${activeLead.locality}.`
                  );
                  return (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {hasPhone && callHref ? (
                        <a
                          href={callHref}
                          className="lux-btn-ghost py-2 px-2.5 rounded-[4px] text-xs font-medium flex items-center justify-center gap-1.5"
                        >
                          <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          Call
                        </a>
                      ) : (
                        <span
                          title="No valid phone number on file"
                          className="py-2 px-2.5 rounded-[4px] border border-[#E8E3DA] bg-[#FAF8F4] text-[#969087] text-xs font-medium flex items-center justify-center gap-1.5 cursor-not-allowed"
                        >
                          <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          No Phone
                        </span>
                      )}
                      {hasPhone && leadWaHref ? (
                        <a
                          href={leadWaHref}
                          target="_blank"
                          rel="noreferrer"
                          className="py-2 px-2.5 rounded-[4px] bg-[#216E4E] text-white text-xs font-medium flex items-center justify-center gap-1.5 hover:bg-[#1A593D] transition-colors"
                        >
                          <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          WhatsApp
                        </a>
                      ) : (
                        <span
                          title="Add a valid phone number to message on WhatsApp"
                          className="py-2 px-2.5 rounded-[4px] border border-[#E8E3DA] bg-[#FAF8F4] text-[#969087] text-xs font-medium flex items-center justify-center gap-1.5 cursor-not-allowed"
                        >
                          <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          No WhatsApp
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => setShowVisitModal(true)}
                        className="lux-btn-ghost py-2 px-2.5 rounded-[4px] text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <CalendarPlus className="w-3.5 h-3.5 text-[#B06E08] shrink-0" aria-hidden="true" />
                        Book Visit
                      </button>
                    </div>
                  );
                })()}

                {/* Pipeline Cycle Stepper */}
                <div
                  className="p-4 rounded-[6px] border flex flex-col gap-3"
                  style={{
                    backgroundColor: tone.bg,
                    borderColor: tone.border,
                  }}
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold" style={{ color: tone.text }}>
                      Stage {activeLead.stage === 'Lost' ? '— Closed Lost' : `${meta.order} of 6`}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#57534E] font-mono">
                      <Clock className="w-3 h-3" aria-hidden="true" />
                      {meta.slaLabel}
                    </span>
                  </div>
                  <div className="grid grid-cols-6 gap-1.5">
                    {ACTIVE_PIPELINE_STAGES.map((s) => {
                      const reached =
                        activeLead.stage !== 'Lost' &&
                        PIPELINE_STAGE_META[s].order <= meta.order;
                      return (
                        <div
                          key={s}
                          className="h-1.5 rounded-[2px] transition-colors duration-300"
                          style={{
                            backgroundColor: reached ? LEAD_STAGE_TONE[s].accent : '#DDD7CC',
                          }}
                          title={s}
                        />
                      );
                    })}
                  </div>
                  <p className="text-xs text-[#222222] leading-relaxed">
                    {meta.description} <strong>Exit criteria:</strong> {meta.exitCriteria}
                  </p>

                  {/* Linked property / enquiry sync indicator */}
                  {(activeLinkedEnquiry || activeLinkedProperty) && (
                    <div className="pt-2.5 border-t border-black/10 flex flex-wrap items-center gap-2 text-[11px]">
                      {activeLinkedEnquiry && (
                        <span className="inline-flex items-center gap-1.5 text-[#57534E]">
                          Enquiry:
                          <StatusTag
                            tone={ENQUIRY_STATUS_TONE[activeLinkedEnquiry.status]}
                            compact
                          />
                        </span>
                      )}
                      {activeLinkedProperty && (
                        <span className="inline-flex items-center gap-1.5 text-[#57534E]">
                          <Building2 className="w-3 h-3 text-[#755928]" aria-hidden="true" />
                          <strong className="text-[#171717] font-mono">
                            {activeLinkedProperty.code}
                          </strong>
                          :
                          <StatusTag
                            tone={LISTING_STATUS_TONE[activeLinkedProperty.status]}
                            compact
                          />
                        </span>
                      )}
                    </div>
                  )}

                  {targetPropertyStatus && (
                    <div className="flex flex-col gap-2 pt-1">
                      <label className="flex items-center gap-2 text-[11px] text-[#222222] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={syncPropertyOnClose}
                          onChange={(e) => setSyncPropertyOnClose(e.target.checked)}
                          className="w-3.5 h-3.5 accent-[#171717]"
                        />
                        Auto-mark linked listing as <strong>{targetPropertyStatus}</strong>
                      </label>
                      {syncPropertyOnClose && !activeLinkedProperty && (
                        <select
                          value={selectedPropertyId}
                          onChange={(e) => setSelectedPropertyId(e.target.value)}
                          className="rounded-[4px] bg-white border border-[#E8E3DA] px-2.5 py-1.5 text-xs text-[#171717]"
                        >
                          <option value="">Select listing to sync (optional)</option>
                          {properties.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.code} · {p.title} ({p.status})
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  )}

                  <input
                    type="text"
                    value={transitionReason}
                    onChange={(e) => setTransitionReason(e.target.value)}
                    placeholder="Optional transition note / reason (saved to timeline)"
                    className="rounded-[4px] bg-white border border-[#E8E3DA] px-3 py-2 text-xs text-[#171717] placeholder:text-[#8E8880] focus:outline-none focus:border-[#B99A68]"
                  />

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {nextStage && (
                      <button
                        type="button"
                        disabled={transitioning}
                        onClick={() => {
                          if (activeLead.stage === 'Qualified') {
                            setShowVisitModal(true);
                          } else {
                            void handleTransition(activeLead, nextStage);
                          }
                        }}
                        className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-[4px] text-white text-xs font-semibold hover:brightness-95 transition-all disabled:opacity-60 cursor-pointer"
                        style={{ backgroundColor: LEAD_STAGE_TONE[nextStage].accent }}
                      >
                        {transitioning ? 'Updating...' : meta.nextActionLabel}
                        {!transitioning && <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />}
                      </button>
                    )}
                    {activeLead.stage === 'Qualified' && (
                      <button
                        type="button"
                        disabled={transitioning}
                        onClick={() => void handleTransition(activeLead, 'Negotiation')}
                        className="py-2 px-3 rounded-[4px] border text-xs font-medium hover:brightness-95 transition-all cursor-pointer"
                        style={getToneBadgeStyle(LEAD_STAGE_TONE.Negotiation)}
                      >
                        Skip to Negotiation
                      </button>
                    )}
                    {activeLead.stage === 'Converted' && (
                      <button
                        type="button"
                        disabled={transitioning}
                        onClick={() => void handleTransition(activeLead, 'Negotiation')}
                        className="inline-flex items-center gap-1.5 py-2 px-3 rounded-[4px] border text-xs font-medium hover:brightness-95 transition-all cursor-pointer"
                        style={getToneBadgeStyle(LEAD_STAGE_TONE.Negotiation)}
                      >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                        Reopen to Negotiation
                      </button>
                    )}
                    {activeLead.stage === 'Lost' && (
                      <>
                        <button
                          type="button"
                          disabled={transitioning}
                          onClick={() => void handleTransition(activeLead, 'Contacted')}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-[4px] text-white text-xs font-semibold hover:brightness-95 cursor-pointer"
                          style={{ backgroundColor: LEAD_STAGE_TONE.Contacted.accent }}
                        >
                          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                          Reopen to Contacted
                        </button>
                        <button
                          type="button"
                          disabled={transitioning}
                          onClick={() => void handleTransition(activeLead, 'New')}
                          className="lux-btn-ghost py-2 px-3 rounded-[4px] text-xs font-medium cursor-pointer"
                        >
                          Reset to New
                        </button>
                      </>
                    )}
                    {prevStage && activeLead.stage !== 'Converted' && (
                      <button
                        type="button"
                        disabled={transitioning}
                        onClick={() => void handleTransition(activeLead, prevStage)}
                        className="lux-btn-ghost inline-flex items-center gap-1 py-2 px-3 rounded-[4px] text-xs font-medium cursor-pointer"
                      >
                        <ArrowLeft className="w-3 h-3" aria-hidden="true" />
                        {prevStage}
                      </button>
                    )}
                    {canLose && (
                      <button
                        type="button"
                        disabled={transitioning}
                        onClick={() => void handleTransition(activeLead, 'Lost')}
                        className="inline-flex items-center gap-1 py-2 px-3 rounded-[4px] border text-xs font-medium hover:brightness-95 transition-all cursor-pointer"
                        style={getToneBadgeStyle(LEAD_STAGE_TONE.Lost)}
                      >
                        <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        Mark Lost
                      </button>
                    )}
                  </div>
                </div>

                {/* Editable Details */}
                <LeadEditableFields
                  key={activeLead.id}
                  lead={activeLead}
                  agents={agents}
                  onSave={async (updates) => {
                    await updateLead(activeLead.id, updates);
                  }}
                />

                {/* Stage Activity Timeline */}
                {activeStageHistory.length > 0 && (
                  <div className="border-t border-[#E8E3DA] pt-4 flex flex-col gap-2.5">
                    <h3 className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#77736D]">
                      <History className="w-3.5 h-3.5 text-[#B99A68]" aria-hidden="true" />
                      Pipeline Stage History
                    </h3>
                    <div className="flex flex-col gap-2">
                      {activeStageHistory.map((item, idx) => (
                        <div
                          key={`${item.timestamp}-${idx}`}
                          className="flex items-start gap-2.5 text-xs"
                        >
                          <span className="font-mono text-[10px] text-[#755928] bg-[#F7F1E5] border border-[#DAC69E] px-1.5 py-0.5 rounded-[3px] shrink-0 mt-0.5">
                            {item.timestamp}
                          </span>
                          <span className="text-[#222222] leading-relaxed">{item.summary}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>

      {/* Quick Schedule Site Visit Modal from Lead Drawer */}
      <AnimatePresence>
        {showVisitModal && activeLead && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-[60] bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
            onClick={() => setShowVisitModal(false)}
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onSubmit={handleQuickScheduleVisit}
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
                      Schedule Visit · {activeLead.name}
                    </h2>
                    <p className="text-[11px] text-[#77736D]">
                      Updates enquiry &amp; advances lead to Site Visit.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowVisitModal(false)}
                  aria-label="Close modal"
                  className="w-8 h-8 rounded-[4px] hover:bg-[#F2EFE8] flex items-center justify-center text-[#57534E] hover:text-[#171717] cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
              <label className="flex flex-col gap-1 text-[11px] font-medium text-[#57534E]">
                Property
                <select
                  value={visitPropertyId}
                  onChange={(e) => setVisitPropertyId(e.target.value)}
                  className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2 text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
                >
                  {properties.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} · {p.title} ({p.locality})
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
                      required
                      value={visitDate}
                      onChange={(e) => setVisitDate(e.target.value)}
                      placeholder="Tomorrow"
                      className="w-full pl-9 pr-3 py-2 rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
                    />
                  </div>
                </label>
                <label className="flex flex-col gap-1 text-[11px] font-medium text-[#57534E]">
                  Time
                  <div className="relative">
                    <Clock className="w-3.5 h-3.5 text-[#8E8880] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                    <input
                      type="text"
                      required
                      value={visitSlot}
                      onChange={(e) => setVisitSlot(e.target.value)}
                      placeholder="11:00 AM"
                      className="w-full pl-9 pr-3 py-2 rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
                    />
                  </div>
                </label>
              </div>
              <label className="flex flex-col gap-1 text-[11px] font-medium text-[#57534E]">
                Tour Format
                <select
                  value={visitType}
                  onChange={(e) => setVisitType(e.target.value as typeof visitType)}
                  className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2 text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
                >
                  <option value="In-Person Tour">In-Person Tour</option>
                  <option value="Video Walkthrough">Video Walkthrough</option>
                </select>
              </label>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowVisitModal(false)}
                  className="lux-btn-ghost px-4 py-2 rounded-[4px] text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[4px] bg-[#B06E08] text-white text-xs font-semibold hover:brightness-95 transition-all cursor-pointer"
                >
                  <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
                  Confirm &amp; Advance Lead
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add Lead Modal */}
      <AnimatePresence>
        {showAddModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
            onClick={() => setShowAddModal(false)}
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onSubmit={handleCreateLead}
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
                      Add New Lead
                    </h2>
                    <p className="text-[11px] text-[#77736D]">
                      Starts in New stage with a 15-minute response SLA.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  aria-label="Close modal"
                  className="w-8 h-8 rounded-[4px] hover:bg-[#F2EFE8] flex items-center justify-center text-[#57534E] hover:text-[#171717] cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
              <label className="flex flex-col gap-1 text-[11px] font-medium text-[#57534E]">
                Customer Full Name
                <div className="relative">
                  <User className="w-3.5 h-3.5 text-[#8E8880] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                  <input
                    type="text"
                    required
                    placeholder="Full name"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
                  />
                </div>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1 text-[11px] font-medium text-[#57534E]">
                  Phone / WhatsApp
                  <div className="relative">
                    <Phone className="w-3.5 h-3.5 text-[#8E8880] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                    <input
                      type="tel"
                      placeholder="+91 98200 00000"
                      value={newPhone}
                      onChange={(e) => setNewPhone(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
                    />
                  </div>
                </label>
                <label className="flex flex-col gap-1 text-[11px] font-medium text-[#57534E]">
                  Email (optional)
                  <div className="relative">
                    <Mail className="w-3.5 h-3.5 text-[#8E8880] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                    <input
                      type="email"
                      placeholder="name@email.com"
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
                    />
                  </div>
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1 text-[11px] font-medium text-[#57534E]">
                  Purpose
                  <select
                    value={newPurpose}
                    onChange={(e) => setNewPurpose(e.target.value as LeadRecord['purpose'])}
                    className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2 text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
                  >
                    <option value="Buy">Buy</option>
                    <option value="Rent">Rent</option>
                    <option value="PG">PG</option>
                    <option value="Commercial">Commercial</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1 text-[11px] font-medium text-[#57534E]">
                  Configuration
                  <input
                    type="text"
                    value={newConfig}
                    onChange={(e) => setNewConfig(e.target.value)}
                    placeholder="3 BHK"
                    className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2 text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
                  />
                </label>
                <label className="flex flex-col gap-1 text-[11px] font-medium text-[#57534E]">
                  Locality
                  <input
                    type="text"
                    value={newLocality}
                    onChange={(e) => setNewLocality(e.target.value)}
                    placeholder="Vashi"
                    className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2 text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
                  />
                </label>
                <label className="flex flex-col gap-1 text-[11px] font-medium text-[#57534E]">
                  Budget
                  <input
                    type="text"
                    value={newBudget}
                    onChange={(e) => setNewBudget(e.target.value)}
                    placeholder="₹2.50 Cr"
                    className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2 text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
                  />
                </label>
                <label className="flex flex-col gap-1 text-[11px] font-medium text-[#57534E]">
                  Source
                  <select
                    value={newSource}
                    onChange={(e) => setNewSource(e.target.value)}
                    className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2 text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
                  >
                    <option value="WhatsApp">WhatsApp</option>
                    <option value="Website">Website</option>
                    <option value="Instagram">Instagram</option>
                    <option value="Referral">Referral</option>
                    <option value="Phone">Phone</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1 text-[11px] font-medium text-[#57534E]">
                  Assign Advisor
                  <select
                    value={newAgent}
                    onChange={(e) => setNewAgent(e.target.value)}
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
                  onClick={() => setShowAddModal(false)}
                  className="lux-btn-ghost px-4 py-2 rounded-[4px] text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="lux-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-[4px] text-xs font-medium cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                  Create Lead
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </AdminLayout>
  );
};

interface LeadEditableFieldsProps {
  lead: LeadRecord;
  agents: { id: string; name: string }[];
  onSave: (updates: Partial<LeadRecord>) => Promise<void>;
}

const LeadEditableFields: React.FC<LeadEditableFieldsProps> = ({ lead, agents, onSave }) => {
  const [agentName, setAgentName] = useState(lead.agentName);
  const [nextFollowUp, setNextFollowUp] = useState(lead.nextFollowUp || '');
  const [notes, setNotes] = useState(lead.notes || '');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave({
        agentName,
        nextFollowUp: nextFollowUp.slice(0, 80),
        notes: notes.slice(0, 1500),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-3 text-xs border-t border-[#E8E3DA] pt-4">
      <label className="flex flex-col gap-1">
        <span className="font-medium text-[#57534E]">Assigned Agent</span>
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

      <label className="flex flex-col gap-1">
        <span className="font-medium text-[#57534E]">Next Follow-up</span>
        <input
          type="text"
          maxLength={80}
          value={nextFollowUp}
          onChange={(e) => setNextFollowUp(e.target.value)}
          className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2 text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
        />
      </label>

      <label className="flex flex-col gap-1">
        <span className="font-medium text-[#57534E]">Advisor Notes</span>
        <textarea
          rows={3}
          maxLength={1500}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2 text-sm text-[#171717] resize-none focus:outline-none focus:border-[#B99A68]"
        />
      </label>

      <button
        type="button"
        disabled={saving}
        onClick={() => void handleSave()}
        className="lux-btn-primary self-end inline-flex items-center gap-1.5 px-4 py-2 rounded-[4px] text-xs font-medium disabled:opacity-60 cursor-pointer"
      >
        <Save className="w-3.5 h-3.5" aria-hidden="true" />
        {saving ? 'Saving...' : 'Save Notes & Owner'}
      </button>
    </div>
  );
};
