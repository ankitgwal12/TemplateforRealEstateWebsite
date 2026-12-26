import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AdminLayout } from '../../components/AdminLayout';
import { StatusTag } from '../../components/StatusTag';
import { useApp } from '../../context/AppContext';
import { formatWhatsAppUrl } from '../../lib/utils';
import { useBarSweep } from '../../hooks/useAnimations';
import {
  ACTIVE_PIPELINE_STAGES,
  computePipelineMetrics,
} from '../../lib/pipelineCycle';
import {
  CRM_CHART_COLORS,
  ENQUIRY_STATUS_TONE,
  LEAD_STAGE_TONE,
  LUX_PALETTE,
  VISIT_STATUS_TONE,
  getSourceTone,
} from '../../lib/crmTheme';

export const AdminDashboardPage: React.FC = () => {
  const { navigate, properties, enquiries, leads, siteVisits, settings } = useApp();
  const [range, setRange] = useState<'30d' | '90d' | 'ytd'>('30d');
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
    return {
      total: properties.length,
      published,
      sold,
      rented,
      newEnq,
      upcomingVisits,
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

  const kpis = [
    {
      label: 'Total Properties',
      value: String(counts.total),
      delta: '+8.4% vs prev',
      icon: 'apartment',
      accent: LUX_PALETTE.obsidian,
      deltaColor: '#1A593D',
    },
    {
      label: 'Active Listings',
      value: String(counts.published),
      delta: '+5.2% vs prev',
      icon: 'verified',
      accent: '#216E4E',
      deltaColor: '#1A593D',
    },
    {
      label: 'Sold Properties',
      value: String(counts.sold),
      delta: '+16.7% vs prev',
      icon: 'sell',
      accent: LUX_PALETTE.gold,
      deltaColor: '#755928',
    },
    {
      label: 'Rented Properties',
      value: String(counts.rented),
      delta: '+12.0% vs prev',
      icon: 'key',
      accent: '#5C549F',
      deltaColor: '#463F80',
    },
    {
      label: 'New Enquiries',
      value: String(counts.newEnq),
      delta: counts.newEnq > 0 ? 'Action needed' : 'All triaged',
      icon: 'mark_email_unread',
      accent: counts.newEnq > 0 ? '#B06E08' : '#216E4E',
      deltaColor: counts.newEnq > 0 ? '#875000' : '#1A593D',
    },
    {
      label: 'Total Enquiries',
      value: String(enquiries.length),
      delta: 'All channels',
      icon: 'schedule',
      accent: '#2B6E9B',
      deltaColor: '#77736D',
    },
    {
      label: 'Scheduled Visits',
      value: String(counts.upcomingVisits),
      delta: 'Active queue',
      icon: 'directions_walk',
      accent: '#B06E08',
      deltaColor: '#875000',
    },
    {
      label: 'Closed Volume',
      value: '₹18.4 Cr',
      delta: '9 mandates',
      icon: 'handshake',
      accent: LUX_PALETTE.gold,
      deltaColor: '#755928',
    },
  ];

  return (
    <AdminLayout
      title="Dashboard Overview"
      subtitle={`Live inventory, enquiry pipeline, and site visit schedule for ${settings.companyName}.`}
      actions={
        <div className="inline-flex p-1 rounded-[4px] bg-[#EFECE6] border border-[#E8E3DA] text-xs">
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
                className={`relative px-3 py-1.5 rounded-[3px] font-medium transition-colors whitespace-nowrap ${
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
      {/* 8 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="lux-card-interactive relative overflow-hidden p-5 rounded-[6px] bg-white border border-[#E8E3DA] flex flex-col gap-2"
          >
            <span
              className="absolute top-0 inset-x-0 h-[2px]"
              style={{ backgroundColor: kpi.accent }}
              aria-hidden="true"
            />
            <div className="flex items-center justify-between text-[#77736D]">
              <span className="text-[11px] font-medium uppercase tracking-[0.06em]">
                {kpi.label}
              </span>
              <span
                className="w-7 h-7 rounded-[4px] flex items-center justify-center border border-[#E8E3DA] bg-[#F7F5F0]"
                style={{ color: kpi.accent }}
              >
                <span className="material-symbols-outlined text-[16px]">{kpi.icon}</span>
              </span>
            </div>
            <p className="font-display text-[28px] leading-tight font-medium text-[#171717] tabular-nums">
              {kpi.value}
            </p>
            <p
              className="text-[11px] font-medium tabular-nums"
              style={{ color: kpi.deltaColor }}
            >
              {kpi.delta}
            </p>
          </div>
        ))}
      </div>

      {/* Live Pipeline Cycle Health */}
      <div className="p-5 sm:p-6 rounded-[6px] bg-white border border-[#E8E3DA] flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-medium text-[#171717]">
              Pipeline Cycle Health
            </h2>
            <p className="text-xs text-[#77736D] mt-0.5 tabular-nums">
              {pipelineMetrics.openEnquiries} open enquiries · {pipelineMetrics.activeLeads} active
              leads · {pipelineMetrics.underNegotiationProperties} listings under negotiation ·{' '}
              <span className="text-[#1A593D] font-semibold">
                {pipelineMetrics.winRatePct}% win rate
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/admin/leads')}
            className="lux-btn-ghost inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] text-xs font-medium whitespace-nowrap"
          >
            <span>Open Pipeline Board</span>
            <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {ACTIVE_PIPELINE_STAGES.map((stage, idx) => {
            const tone = LEAD_STAGE_TONE[stage];
            return (
              <button
                key={stage}
                type="button"
                onClick={() => navigate('/admin/leads')}
                className="lux-card-interactive relative overflow-hidden p-3.5 rounded-[4px] border text-left transition-colors"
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
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: tone.accent }}
                    aria-hidden="true"
                  />
                </div>
                <p
                  className="text-xs font-semibold mt-1.5 truncate"
                  style={{ color: tone.text }}
                >
                  {stage}
                </p>
                <p className="font-display text-2xl font-medium text-[#171717] tabular-nums leading-tight mt-0.5">
                  {pipelineMetrics.countsByStage[stage]}
                </p>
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
              <h2 className="font-display text-lg font-medium text-[#171717]">
                Monthly Enquiries &amp; Closures
              </h2>
              <p className="text-xs text-[#77736D]">
                Inbound enquiries vs closed mandates (Jul – Dec)
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-[#57534E]">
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
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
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
                    boxShadow: '0 8px 24px -12px rgba(23,23,23,0.18)',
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
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 p-6 rounded-[6px] bg-white border border-[#E8E3DA] flex flex-col gap-5">
          <div>
            <h2 className="font-display text-lg font-medium text-[#171717]">Leads by Source</h2>
            <p className="text-xs text-[#77736D]">
              Channel distribution across {enquiries.length} active enquiries
            </p>
          </div>
          <div ref={sourceBarsRef} className="flex flex-col gap-4">
            {sourceStats.map((s) => {
              const tone = getSourceTone(s.key);
              return (
                <div key={s.label} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="inline-flex items-center gap-2 font-medium text-[#222222] truncate">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: tone.accent }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{s.label}</span>
                    </span>
                    <span className="text-[#77736D] tabular-nums shrink-0">
                      {s.count} ({s.pct}%)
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
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-medium text-[#171717]">
                Recent Enquiries
              </h2>
              <p className="text-xs text-[#77736D]">
                Latest buyer and tenant leads requiring response
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/admin/leads')}
              className="text-xs font-medium text-[#755928] hover:text-[#171717] transition-colors whitespace-nowrap"
            >
              View all leads →
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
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
                {enquiries.slice(0, 5).map((enq) => (
                  <tr key={enq.id} className="lux-row-interactive">
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-[#171717]">{enq.name}</p>
                      <p className="text-[#77736D] tabular-nums">{enq.phone}</p>
                    </td>
                    <td className="py-3 pr-4">
                      <p className="font-medium text-[#222222]">{enq.propertyTitle}</p>
                      <p className="text-[#77736D]">{enq.locality}</p>
                    </td>
                    <td className="py-3 pr-4">
                      <StatusTag tone={getSourceTone(enq.source)} compact />
                    </td>
                    <td className="py-3 pr-4">
                      <StatusTag tone={ENQUIRY_STATUS_TONE[enq.status]} showDot compact />
                    </td>
                    <td className="py-3 text-right">
                      <a
                        href={formatWhatsAppUrl(
                          enq.phone,
                          `Hi ${enq.name}, following up on your enquiry for ${enq.propertyTitle}.`
                        )}
                        target="_blank"
                        rel="noreferrer"
                        className="lux-btn-ghost inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[4px] whitespace-nowrap"
                      >
                        <span className="material-symbols-outlined text-[14px] text-[#216E4E]">
                          chat
                        </span>
                        Reply
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-4 p-6 rounded-[6px] bg-white border border-[#E8E3DA] flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-medium text-[#171717]">
                Upcoming Site Visits
              </h2>
              <p className="text-xs text-[#77736D]">Scheduled walkthroughs</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/admin/enquiries')}
              className="text-xs font-medium text-[#755928] hover:text-[#171717] transition-colors whitespace-nowrap"
            >
              Queue →
            </button>
          </div>
          <div className="flex flex-col divide-y divide-[#EFECE6]">
            {siteVisits.slice(0, 4).map((v) => (
              <div key={v.id} className="lux-row-interactive py-3 px-2 -mx-2 rounded-[4px] flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#171717] truncate">
                    {v.prospectName}
                  </span>
                  <StatusTag tone={VISIT_STATUS_TONE[v.status]} showDot compact />
                </div>
                <p className="text-xs text-[#57534E] truncate">
                  {v.propertyTitle} · {v.locality}
                </p>
                <p className="text-[11px] text-[#77736D] tabular-nums">
                  {v.dateLabel}, {v.timeSlot} · Advisor: {v.agentName}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};
