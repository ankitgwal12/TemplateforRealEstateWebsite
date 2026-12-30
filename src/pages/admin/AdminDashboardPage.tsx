import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  Building2,
  Calendar,
  CalendarClock,
  Footprints,
  Globe,
  Handshake,
  Home,
  Inbox,
  IndianRupee,
  KeyRound,
  MailWarning,
  MapPin,
  MessageCircle,
  PhoneCall,
  Plus,
  ShieldCheck,
  TrendingUp,
  Trophy,
  UserCheck,
  Users,
} from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { CrmKpiCard } from '../../components/CrmKpiCard';
import { StatusTag } from '../../components/StatusTag';
import { useApp } from '../../context/AppContext';
import { getInitials } from '../../lib/utils';
import { buildWhatsAppUrl } from '../../lib/whatsappHelpers';
import { isRealPhone } from '../../lib/enquiryHelpers';
import { useBarSweep } from '../../hooks/useAnimations';
import {
  ACTIVE_PIPELINE_STAGES,
  computePipelineMetrics,
  isNewsletterEnquiry,
} from '../../lib/pipelineCycle';
import {
  CRM_CHART_COLORS,
  ENQUIRY_STATUS_TONE,
  LEAD_STAGE_TONE,
  LUX_PALETTE,
  VISIT_STATUS_TONE,
  getSourceTone,
} from '../../lib/crmTheme';
import type { LeadStage } from '../../types';

const STAGE_ICON: Record<
  LeadStage,
  React.ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>
> = {
  New: Inbox,
  Contacted: PhoneCall,
  Qualified: BadgeCheck,
  'Site Visit': Footprints,
  Negotiation: Handshake,
  Converted: Trophy,
  Lost: MailWarning,
};

const SOURCE_ICON: Record<
  string,
  React.ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>
> = {
  whatsapp: MessageCircle,
  website: Globe,
  owner: Home,
  referral: PhoneCall,
};

export const AdminDashboardPage: React.FC = () => {
  const { navigate, properties, enquiries, leads, siteVisits, settings } = useApp();
  const [range, setRange] = useState<'30d' | '90d' | 'ytd'>('30d');
  const [chartType, setChartType] = useState<'bar' | 'area'>('bar');
  const sourceBarsRef = useBarSweep<HTMLDivElement>(range);

  const pipelineMetrics = useMemo(
    () => computePipelineMetrics(enquiries, leads, siteVisits, properties),
    [enquiries, leads, siteVisits, properties]
  );

  const counts = useMemo(() => {
    const published = properties.filter((p) => p.status === 'Published').length;
    const sold = properties.filter((p) => p.status === 'Sold').length;
    const rented = properties.filter((p) => p.status === 'Rented').length;
    const newEnq = enquiries.filter((e) => e.status === 'New').length;
    const upcomingVisits = siteVisits.filter(
      (v) => v.status === 'Confirmed' || v.status === 'Pending'
    ).length;
    const pendingVisits = siteVisits.filter((v) => v.status === 'Pending').length;
    return {
      total: properties.length,
      published,
      sold,
      rented,
      newEnq,
      upcomingVisits,
      pendingVisits,
    };
  }, [properties, enquiries, siteVisits]);

  const chartData = useMemo(() => {
    const mult = range === '30d' ? 1 : range === '90d' ? 1.35 : 1.7;
    return [
      { month: 'Jul', enquiries: Math.round(42 * mult), closures: Math.round(7 * mult) },
      { month: 'Aug', enquiries: Math.round(54 * mult), closures: Math.round(9 * mult) },
      { month: 'Sep', enquiries: Math.round(49 * mult), closures: Math.round(8 * mult) },
      { month: 'Oct', enquiries: Math.round(61 * mult), closures: Math.round(11 * mult) },
      { month: 'Nov', enquiries: Math.round(58 * mult), closures: Math.round(10 * mult) },
      { month: 'Dec', enquiries: Math.round(64 * mult), closures: Math.round(12 * mult) },
    ];
  }, [range]);

  const sourceStats = useMemo(() => {
    const total = Math.max(enquiries.length, 1);
    const wa = enquiries.filter((e) => e.source === 'WhatsApp').length;
    const web = enquiries.filter((e) => e.source === 'Website').length;
    const owner = enquiries.filter((e) => e.source === 'Owner').length;
    const other = Math.max(0, enquiries.length - wa - web - owner);
    return [
      { label: 'WhatsApp Direct', key: 'whatsapp', count: wa, pct: Math.round((wa / total) * 100) },
      { label: 'Website Search & Forms', key: 'website', count: web, pct: Math.round((web / total) * 100) },
      { label: 'Owner Submissions', key: 'owner', count: owner, pct: Math.round((owner / total) * 100) },
      { label: 'Phone & Referral', key: 'referral', count: other, pct: Math.round((other / total) * 100) },
    ];
  }, [enquiries]);

  const quickActions = [
    {
      label: 'Add Property',
      desc: 'Launch new verified mandate',
      icon: Plus,
      path: '/admin/properties/new',
      primary: true,
    },
    {
      label: 'Triage Enquiries',
      desc: `${counts.newEnq} awaiting response`,
      icon: Inbox,
      path: '/admin/enquiries',
      primary: false,
    },
    {
      label: 'Leads Pipeline',
      desc: `${pipelineMetrics.activeLeads} active opportunities`,
      icon: Handshake,
      path: '/admin/leads',
      primary: false,
    },
    {
      label: 'Team & Routing',
      desc: 'Manage advisors & invites',
      icon: Users,
      path: '/admin/agents',
      primary: false,
    },
  ];

  const kpis = [
    {
      label: 'Total Properties',
      value: String(counts.total),
      subtitle: `${counts.published} published live`,
      icon: Building2,
      accentColor: LUX_PALETTE.obsidian,
      subtitleColor: '#57534E',
      onClick: () => navigate('/admin/properties'),
    },
    {
      label: 'Active Listings',
      value: String(counts.published),
      subtitle: 'Visible on storefront',
      icon: ShieldCheck,
      accentColor: '#216E4E',
      subtitleColor: '#1A593D',
      onClick: () => navigate('/admin/properties'),
    },
    {
      label: 'Sold Properties',
      value: String(counts.sold),
      subtitle: 'Closed sale mandates',
      icon: Handshake,
      accentColor: LUX_PALETTE.gold,
      subtitleColor: '#755928',
      onClick: () => navigate('/admin/properties'),
    },
    {
      label: 'Rented Properties',
      value: String(counts.rented),
      subtitle: 'Leased portfolio',
      icon: KeyRound,
      accentColor: '#5C549F',
      subtitleColor: '#463F80',
      onClick: () => navigate('/admin/properties'),
    },
    {
      label: 'New Enquiries',
      value: String(counts.newEnq),
      subtitle: counts.newEnq > 0 ? 'Action needed' : 'All triaged',
      icon: MailWarning,
      accentColor: counts.newEnq > 0 ? '#B06E08' : '#216E4E',
      subtitleColor: counts.newEnq > 0 ? '#875000' : '#1A593D',
      onClick: () => navigate('/admin/enquiries'),
    },
    {
      label: 'Total Enquiries',
      value: String(enquiries.length),
      subtitle: 'Across all channels',
      icon: Inbox,
      accentColor: '#2B6E9B',
      subtitleColor: '#1D547A',
      onClick: () => navigate('/admin/enquiries'),
    },
    {
      label: 'Scheduled Visits',
      value: String(counts.upcomingVisits),
      subtitle:
        counts.pendingVisits > 0
          ? `${counts.pendingVisits} pending confirm`
          : 'Active walkthrough queue',
      icon: CalendarClock,
      accentColor: '#B06E08',
      subtitleColor: '#875000',
      onClick: () => navigate('/admin/enquiries'),
    },
    {
      label: 'Closed Volume',
      value: '₹18.4 Cr',
      subtitle: `${pipelineMetrics.winRatePct}% pipeline win rate`,
      icon: IndianRupee,
      accentColor: LUX_PALETTE.gold,
      subtitleColor: '#755928',
      onClick: () => navigate('/admin/analytics'),
    },
  ];

  const totalActiveInStages = Math.max(
    ACTIVE_PIPELINE_STAGES.reduce((sum, s) => sum + pipelineMetrics.countsByStage[s], 0),
    1
  );

  return (
    <AdminLayout
      title="Dashboard Overview"
      subtitle={`Executive command center for ${settings.companyName} — inventory, enquiries, pipeline, and tours.`}
      actions={
        <div className="inline-flex flex-wrap max-w-full p-1 rounded-[4px] bg-[#EFECE6] border border-[#E8E3DA] text-xs">
          {(
            [
              { id: '30d', label: 'Last 30 Days' },
              { id: '90d', label: 'Last 90 Days' },
              { id: 'ytd', label: 'Year to Date' },
            ] as const
          ).map((item) => {
            const active = range === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setRange(item.id)}
                className={`relative px-2.5 sm:px-3 py-1.5 rounded-[3px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active ? 'text-[#F7F5F0]' : 'text-[#57534E] hover:text-[#171717]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="dash-range-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-[3px] bg-[#171717]"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </div>
      }
    >
      {/* Quick Command Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {quickActions.map((qa) => {
          const Icon = qa.icon;
          return (
            <button
              key={qa.label}
              type="button"
              onClick={() => navigate(qa.path)}
              className={`group p-3.5 rounded-[6px] border flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                qa.primary
                  ? 'bg-[#171717] border-[#171717] text-white hover:bg-[#242424]'
                  : 'bg-white border-[#E8E3DA] text-[#171717] hover:border-[#B99A68]'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`w-9 h-9 rounded-[4px] flex items-center justify-center shrink-0 ${
                    qa.primary
                      ? 'bg-[#B99A68] text-[#171717]'
                      : 'bg-[#FAF8F4] border border-[#EFECE6] text-[#967641]'
                  }`}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate">{qa.label}</p>
                  <p
                    className={`text-[11px] truncate tabular-nums ${
                      qa.primary ? 'text-white/70' : 'text-[#77736D]'
                    }`}
                  >
                    {qa.desc}
                  </p>
                </div>
              </div>
              <ArrowRight
                className={`w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${
                  qa.primary ? 'text-[#D4BE98]' : 'text-[#969087]'
                }`}
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>

      {/* 8 Interactive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <CrmKpiCard key={kpi.label} {...kpi} />
        ))}
      </div>

      {/* Live Pipeline Cycle Health */}
      <div className="p-5 sm:p-6 rounded-[6px] bg-white border border-[#E8E3DA] flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-[4px] bg-[#171717] text-[#D4BE98] flex items-center justify-center shrink-0">
              <Handshake className="w-4 h-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-xl font-medium text-[#171717] leading-tight">
                Pipeline Cycle Health
              </h2>
              <p className="text-xs text-[#77736D] mt-0.5 tabular-nums">
                {pipelineMetrics.openEnquiries} open enquiries · {pipelineMetrics.activeLeads} active leads ·{' '}
                {pipelineMetrics.underNegotiationProperties} under negotiation ·{' '}
                <span className="text-[#1A593D] font-semibold">
                  {pipelineMetrics.winRatePct}% win rate
                </span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('/admin/leads')}
            className="lux-btn-ghost inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[4px] text-xs font-medium whitespace-nowrap cursor-pointer"
          >
            <span>Open Pipeline Board</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {ACTIVE_PIPELINE_STAGES.map((stage, idx) => {
            const tone = LEAD_STAGE_TONE[stage];
            const StageIcon = STAGE_ICON[stage];
            const count = pipelineMetrics.countsByStage[stage];
            const sharePct = Math.round((count / totalActiveInStages) * 100);
            return (
              <button
                key={stage}
                type="button"
                onClick={() => navigate('/admin/leads')}
                className="lux-card-interactive relative overflow-hidden p-3.5 rounded-[4px] border text-left transition-colors cursor-pointer"
                style={{
                  backgroundColor: tone.bg,
                  borderColor: tone.border,
                }}
              >
                <span
                  className="absolute top-0 inset-x-0 h-[2px]"
                  style={{ backgroundColor: tone.accent }}
                  aria-hidden="true"
                />
                <div className="flex items-center justify-between text-[10px] font-mono">
                  <span style={{ color: tone.text }}>0{idx + 1}</span>
                  <span style={{ color: tone.accent }}>
                    <StageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </div>
                <p className="text-xs font-semibold mt-2 truncate" style={{ color: tone.text }}>
                  {stage}
                </p>
                <div className="flex items-baseline justify-between gap-1 mt-0.5">
                  <p className="font-display text-2xl font-medium text-[#171717] tabular-nums leading-tight">
                    {count}
                  </p>
                  <span className="text-[10px] font-mono text-[#77736D] tabular-nums">
                    {sharePct}%
                  </span>
                </div>
                <div className="w-full h-1 rounded-[2px] bg-black/8 mt-2 overflow-hidden">
                  <div
                    className="h-full rounded-[2px]"
                    style={{
                      width: `${Math.max(sharePct, count > 0 ? 8 : 0)}%`,
                      backgroundColor: tone.accent,
                    }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 p-6 rounded-[6px] bg-white border border-[#E8E3DA] flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-medium text-[#171717]">
                Monthly Enquiries &amp; Closures
              </h2>
              <p className="text-xs text-[#77736D] mt-0.5">
                Inbound demand vs closed mandates ({range === '30d' ? 'Jul – Dec' : range === '90d' ? '90-Day Pace' : 'YTD Indexed'})
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="hidden sm:flex items-center gap-3.5 text-xs text-[#57534E]">
                <span className="flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-[2px]"
                    style={{ backgroundColor: CRM_CHART_COLORS.primarySeries }}
                  />
                  Enquiries
                </span>
                <span className="flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-[2px]"
                    style={{ backgroundColor: CRM_CHART_COLORS.accentSeries }}
                  />
                  Closures
                </span>
              </div>
              <div className="inline-flex border border-[#E8E3DA] rounded-[4px] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setChartType('bar')}
                  aria-label="Bar chart"
                  title="Bar chart"
                  className={`w-8 h-8 flex items-center justify-center transition-colors cursor-pointer ${
                    chartType === 'bar'
                      ? 'bg-[#171717] text-[#D4BE98]'
                      : 'bg-white text-[#77736D] hover:text-[#171717]'
                  }`}
                >
                  <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setChartType('area')}
                  aria-label="Trend chart"
                  title="Trend chart"
                  className={`w-8 h-8 flex items-center justify-center transition-colors cursor-pointer ${
                    chartType === 'area'
                      ? 'bg-[#171717] text-[#D4BE98]'
                      : 'bg-white text-[#77736D] hover:text-[#171717]'
                  }`}
                >
                  <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {chartType === 'bar' ? (
                <BarChart data={chartData} barGap={6}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={CRM_CHART_COLORS.gridStroke}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 12, fill: CRM_CHART_COLORS.axisTick }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 12, fill: CRM_CHART_COLORS.axisTick }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: '#F7F5F0' }}
                    contentStyle={{
                      borderRadius: '4px',
                      border: '1px solid #E8E3DA',
                      backgroundColor: '#FFFFFF',
                      boxShadow: '0 10px 28px -14px rgba(23,23,23,0.22)',
                      fontSize: '12px',
                      color: '#171717',
                    }}
                  />
                  <Bar
                    dataKey="enquiries"
                    name="Enquiries"
                    fill={CRM_CHART_COLORS.primarySeries}
                    radius={[3, 3, 0, 0]}
                  />
                  <Bar
                    dataKey="closures"
                    name="Closures"
                    fill={CRM_CHART_COLORS.accentSeries}
                    radius={[3, 3, 0, 0]}
                  />
                </BarChart>
              ) : (
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="dashEnqGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={CRM_CHART_COLORS.primarySeries} stopOpacity={0.22} />
                      <stop offset="95%" stopColor={CRM_CHART_COLORS.primarySeries} stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="dashClsGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={CRM_CHART_COLORS.accentSeries} stopOpacity={0.32} />
                      <stop offset="95%" stopColor={CRM_CHART_COLORS.accentSeries} stopOpacity={0.03} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={CRM_CHART_COLORS.gridStroke}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 12, fill: CRM_CHART_COLORS.axisTick }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 12, fill: CRM_CHART_COLORS.axisTick }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '4px',
                      border: '1px solid #E8E3DA',
                      backgroundColor: '#FFFFFF',
                      boxShadow: '0 10px 28px -14px rgba(23,23,23,0.22)',
                      fontSize: '12px',
                      color: '#171717',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="enquiries"
                    name="Enquiries"
                    stroke={CRM_CHART_COLORS.primarySeries}
                    strokeWidth={2}
                    fill="url(#dashEnqGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="closures"
                    name="Closures"
                    stroke={CRM_CHART_COLORS.accentSeries}
                    strokeWidth={2}
                    fill="url(#dashClsGrad)"
                  />
                </AreaChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 p-6 rounded-[6px] bg-white border border-[#E8E3DA] flex flex-col gap-5">
          <div>
            <h2 className="font-display text-xl font-medium text-[#171717]">Leads by Source</h2>
            <p className="text-xs text-[#77736D] mt-0.5 tabular-nums">
              Channel share across {enquiries.length} active enquiries
            </p>
          </div>
          <div ref={sourceBarsRef} className="flex flex-col gap-4">
            {sourceStats.map((s) => {
              const tone = getSourceTone(s.key);
              const SrcIcon = SOURCE_ICON[s.key] || Globe;
              return (
                <div key={s.label} className="flex flex-col gap-2">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="inline-flex items-center gap-2 font-medium text-[#171717] truncate">
                      <span
                        className="w-7 h-7 rounded-[4px] bg-[#FAF8F4] border border-[#EFECE6] flex items-center justify-center shrink-0"
                        style={{ color: tone.accent }}
                      >
                        <SrcIcon className="w-3.5 h-3.5" aria-hidden="true" />
                      </span>
                      <span className="truncate">{s.label}</span>
                    </span>
                    <span className="font-mono text-[11px] text-[#57534E] tabular-nums shrink-0">
                      {s.count} · {s.pct}%
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-[2px] bg-[#F2EFE8] overflow-hidden">
                    <div
                      data-cine-bar
                      className="h-full rounded-[2px]"
                      style={{
                        width: `${Math.max(s.pct, s.count > 0 ? 6 : 0)}%`,
                        backgroundColor: tone.accent,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Tables Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 p-6 rounded-[6px] bg-white border border-[#E8E3DA] flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-medium text-[#171717]">
                Recent Enquiries
              </h2>
              <p className="text-xs text-[#77736D] mt-0.5">
                Latest buyer and tenant leads requiring response
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/admin/enquiries')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#755928] hover:text-[#171717] transition-colors whitespace-nowrap cursor-pointer"
            >
              Open inbox
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="border-b border-[#E8E3DA] text-[#77736D] uppercase tracking-[0.05em] text-[10px]">
                <tr>
                  <th className="py-2.5 pr-4 font-semibold">Customer</th>
                  <th className="py-2.5 pr-4 font-semibold">Interested Property</th>
                  <th className="py-2.5 pr-4 font-semibold">Source</th>
                  <th className="py-2.5 pr-4 font-semibold">Status</th>
                  <th className="py-2.5 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE6]">
                {enquiries.slice(0, 5).map((enq) => {
                  const canWhatsApp = isRealPhone(enq.phone) && !isNewsletterEnquiry(enq);
                  const replyHref = canWhatsApp
                    ? buildWhatsAppUrl(
                        enq.phone,
                        `Hi ${enq.name}, following up on your enquiry for ${enq.propertyTitle}.`
                      )
                    : '';
                  return (
                    <tr key={enq.id} className="lux-row-interactive">
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-2.5">
                          <span className="w-8 h-8 rounded-[4px] bg-[#171717] text-[#D4BE98] text-[10px] font-semibold flex items-center justify-center shrink-0">
                            {getInitials(enq.name)}
                          </span>
                          <div className="min-w-0">
                            <p className="font-semibold text-[#171717] truncate">{enq.name}</p>
                            <p className="text-[#77736D] tabular-nums truncate">{enq.phone}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 pr-4">
                        <p className="font-medium text-[#171717] truncate max-w-[210px]">
                          {enq.propertyTitle}
                        </p>
                        <p className="text-[#77736D] truncate">{enq.locality}</p>
                      </td>
                      <td className="py-3 pr-4">
                        <StatusTag tone={getSourceTone(enq.source)} compact />
                      </td>
                      <td className="py-3 pr-4">
                        <StatusTag tone={ENQUIRY_STATUS_TONE[enq.status]} showDot compact />
                      </td>
                      <td className="py-3 text-right">
                        {replyHref ? (
                          <a
                            href={replyHref}
                            target="_blank"
                            rel="noreferrer"
                            className="lux-btn-ghost inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[4px] whitespace-nowrap font-medium"
                          >
                            <MessageCircle className="w-3.5 h-3.5 text-[#216E4E]" aria-hidden="true" />
                            Reply
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() => navigate('/admin/enquiries')}
                            className="lux-btn-ghost inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[4px] whitespace-nowrap font-medium text-[#77736D] cursor-pointer"
                            title="No valid WhatsApp number — view enquiry details"
                          >
                            View
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-4 p-6 rounded-[6px] bg-white border border-[#E8E3DA] flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-medium text-[#171717]">
                Upcoming Site Visits
              </h2>
              <p className="text-xs text-[#77736D] mt-0.5">Scheduled walkthroughs</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/admin/enquiries')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#755928] hover:text-[#171717] transition-colors whitespace-nowrap cursor-pointer"
            >
              Queue
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
          <div className="flex flex-col divide-y divide-[#EFECE6]">
            {siteVisits.slice(0, 4).map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => navigate('/admin/enquiries')}
                className="lux-row-interactive py-3 px-2.5 -mx-2.5 rounded-[4px] flex flex-col gap-1.5 text-left cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#171717] truncate">
                    {v.prospectName}
                  </span>
                  <StatusTag tone={VISIT_STATUS_TONE[v.status]} showDot compact />
                </div>
                <p className="text-xs text-[#57534E] inline-flex items-center gap-1.5 truncate">
                  <MapPin className="w-3 h-3 text-[#967641] shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    {v.propertyTitle} · {v.locality}
                  </span>
                </p>
                <div className="flex items-center justify-between gap-2 text-[11px] text-[#77736D] tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3 h-3 shrink-0" aria-hidden="true" />
                    {v.dateLabel}, {v.timeSlot}
                  </span>
                  <span className="inline-flex items-center gap-1 truncate">
                    <UserCheck className="w-3 h-3 shrink-0" aria-hidden="true" />
                    {v.agentName.split(' ')[0]}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};
