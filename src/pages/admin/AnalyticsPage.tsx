import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Award,
  CalendarCheck,
  Clock,
  Download,
  Eye,
  Footprints,
  Handshake,
  Inbox,
  IndianRupee,
  MapPin,
  Percent,
  TrendingUp,
  Trophy,
  Users,
} from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { CrmKpiCard } from '../../components/CrmKpiCard';
import { SafeImage } from '../../components/SafeImage';
import { StatusTag } from '../../components/StatusTag';
import { useApp } from '../../context/AppContext';
import { exportToCsv, getInitials } from '../../lib/utils';
import { useBarSweep } from '../../hooks/useAnimations';
import {
  CRM_CHART_COLORS,
  LEAD_STAGE_TONE,
  LUX_PALETTE,
  LISTING_STATUS_TONE,
} from '../../lib/crmTheme';

export const AnalyticsPage: React.FC = () => {
  const { properties, agents, navigate, showToast } = useApp();
  const [period, setPeriod] = useState<'30d' | '90d' | 'ytd'>('30d');
  const funnelBarsRef = useBarSweep<HTMLDivElement>(period);

  const localityRevenue = useMemo(() => {
    const mult = period === '30d' ? 1 : period === '90d' ? 2.6 : 4.2;
    return [
      { locality: 'Powai', value: Number((14.2 * mult).toFixed(1)), share: 37 },
      { locality: 'Vashi', value: Number((10.6 * mult).toFixed(1)), share: 28 },
      { locality: 'Seawoods', value: Number((6.8 * mult).toFixed(1)), share: 18 },
      { locality: 'Nerul', value: Number((4.1 * mult).toFixed(1)), share: 11 },
      { locality: 'Kharghar', value: Number((2.7 * mult).toFixed(1)), share: 6 },
    ];
  }, [period]);

  const funnel = [
    {
      stage: 'Listing Page Views',
      value: 14820,
      pct: 100,
      rateLabel: 'Top of funnel',
      color: LUX_PALETTE.obsidian,
      icon: Eye,
    },
    {
      stage: 'Website & WhatsApp Enquiries',
      value: 428,
      pct: 68,
      rateLabel: '2.9% of views',
      color: LEAD_STAGE_TONE.Contacted.accent,
      icon: Inbox,
    },
    {
      stage: 'Qualified Leads',
      value: 214,
      pct: 48,
      rateLabel: '50.0% qualified',
      color: LEAD_STAGE_TONE.Qualified.accent,
      icon: Users,
    },
    {
      stage: 'Completed Site Visits',
      value: 112,
      pct: 32,
      rateLabel: '52.3% toured',
      color: LEAD_STAGE_TONE['Site Visit'].accent,
      icon: Footprints,
    },
    {
      stage: 'Closed Deals',
      value: 40,
      pct: 18,
      rateLabel: '35.7% closed',
      color: LEAD_STAGE_TONE.Converted.accent,
      icon: Trophy,
    },
  ];

  const topListings = useMemo(() => {
    return [...properties].sort((a, b) => b.views - a.views).slice(0, 5);
  }, [properties]);

  const handleExport = () => {
    exportToCsv(
      `aurelia-analytics-${period}.csv`,
      ['Locality', 'Revenue (Cr)', 'Share (%)'],
      localityRevenue.map((r) => [r.locality, r.value, `${r.share}%`])
    );
    showToast('Locality revenue CSV exported.');
  };

  const handleExportListings = () => {
    exportToCsv(
      `aurelia-top-listings-${period}.csv`,
      ['Code', 'Title', 'Locality', 'Status', 'Views', 'Enquiries', 'Visits'],
      topListings.map((p) => [
        p.code,
        p.title,
        p.locality,
        p.status,
        p.views,
        p.enquiriesCount,
        p.visitsCount,
      ])
    );
    showToast('Top listings CSV exported.');
  };

  return (
    <AdminLayout
      title="Analytics & Reports"
      subtitle="Track transaction volume, buyer conversion funnel, micro-market demand, and advisor SLA."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex flex-wrap max-w-full p-1 rounded-[4px] bg-[#EFECE6] border border-[#E8E3DA] text-xs">
            {(
              [
                { id: '30d', label: 'Last 30 Days' },
                { id: '90d', label: 'Last 90 Days' },
                { id: 'ytd', label: 'Year to Date' },
              ] as const
            ).map((p) => {
              const active = period === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPeriod(p.id)}
                  className={`relative px-2.5 sm:px-3 py-1.5 rounded-[3px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    active ? 'text-[#F7F5F0]' : 'text-[#57534E] hover:text-[#171717]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="analytics-period-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-[3px] bg-[#171717]"
                    />
                  )}
                  <span className="relative z-10">{p.label}</span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={handleExport}
            className="lux-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[4px] text-xs font-medium whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Export CSV
          </button>
        </div>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <CrmKpiCard
          label="Gross Transaction Volume"
          value={period === '30d' ? '₹38.4 Cr' : period === '90d' ? '₹99.8 Cr' : '₹161.2 Cr'}
          subtitle="+18.4% vs prior period"
          icon={IndianRupee}
          accentColor={LUX_PALETTE.obsidian}
          subtitleColor="#1A593D"
        />
        <CrmKpiCard
          label="Estimated Brokerage"
          value={period === '30d' ? '₹76.8 L' : period === '90d' ? '₹1.99 Cr' : '₹3.22 Cr'}
          subtitle="2.0% avg blended yield"
          icon={Handshake}
          accentColor={LUX_PALETTE.gold}
          subtitleColor="#755928"
        />
        <CrmKpiCard
          label="Lead-to-Deal Conversion"
          value="9.4%"
          subtitle="+1.2% vs prior period"
          icon={Percent}
          accentColor="#216E4E"
          subtitleColor="#1A593D"
        />
        <CrmKpiCard
          label="Avg. Days to Close"
          value="38 Days"
          subtitle="5 days faster than target"
          icon={Clock}
          accentColor="#2B6E9B"
          subtitleColor="#1D547A"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Funnel */}
        <div className="lg:col-span-6 p-4 sm:p-6 rounded-[6px] bg-white border border-[#E8E3DA] flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-[4px] bg-[#171717] text-[#D4BE98] flex items-center justify-center shrink-0">
                <TrendingUp className="w-4 h-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-xl font-medium text-[#171717] leading-tight">
                  Buyer Conversion Funnel
                </h2>
                <p className="text-xs text-[#77736D] mt-0.5">
                  Stage-by-stage progression from views to closed mandates
                </p>
              </div>
            </div>
            <StatusTag tone={LEAD_STAGE_TONE.Converted} label="40 Closures" showDot />
          </div>

          <div ref={funnelBarsRef} className="flex flex-col gap-4">
            {funnel.map((step, idx) => {
              const Icon = step.icon;
              return (
                <div key={step.stage} className="flex flex-col gap-1.5">
                  <div className="flex justify-between items-center text-xs gap-2">
                    <span className="inline-flex items-center gap-2 font-medium text-[#171717] min-w-0">
                      <span
                        className="w-6 h-6 rounded-[4px] bg-[#FAF8F4] border border-[#EFECE6] flex items-center justify-center shrink-0"
                        style={{ color: step.color }}
                      >
                        <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                      </span>
                      <span className="font-mono text-[10px] text-[#8E8880]">0{idx + 1}</span>
                      <span className="truncate">{step.stage}</span>
                    </span>
                    <span className="flex items-baseline gap-2 shrink-0">
                      <span className="text-[10px] font-mono text-[#77736D] hidden sm:inline">
                        {step.rateLabel}
                      </span>
                      <span className="font-semibold text-[#171717] tabular-nums">
                        {step.value.toLocaleString('en-IN')}
                      </span>
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-[2px] bg-[#F2EFE8] overflow-hidden">
                    <div
                      data-cine-bar
                      className="h-full rounded-[2px]"
                      style={{ width: `${step.pct}%`, backgroundColor: step.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Locality Revenue */}
        <div className="lg:col-span-6 p-4 sm:p-6 rounded-[6px] bg-white border border-[#E8E3DA] flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-[4px] bg-[#171717] text-[#D4BE98] flex items-center justify-center shrink-0">
              <MapPin className="w-4 h-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-xl font-medium text-[#171717] leading-tight">
                Revenue by Locality (₹ Cr)
              </h2>
              <p className="text-xs text-[#77736D] mt-0.5">
                Closed transaction value across core micro-markets
              </p>
            </div>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={localityRevenue} layout="vertical">
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={CRM_CHART_COLORS.gridStroke}
                  horizontal={false}
                />
                <XAxis
                  type="number"
                  tick={{ fontSize: 12, fill: CRM_CHART_COLORS.axisTick }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  dataKey="locality"
                  type="category"
                  tick={{ fontSize: 12, fill: '#222222' }}
                  width={75}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#F7F5F0' }}
                  formatter={(val: unknown) => [`₹${String(val)} Cr`, 'Revenue']}
                  contentStyle={{
                    borderRadius: '4px',
                    border: '1px solid #E8E3DA',
                    backgroundColor: '#FFFFFF',
                    boxShadow: '0 10px 28px -14px rgba(23,23,23,0.22)',
                    fontSize: '12px',
                    color: '#171717',
                  }}
                />
                <Bar dataKey="value" name="Revenue (₹ Cr)" radius={[0, 3, 3, 0]}>
                  {localityRevenue.map((entry, idx) => (
                    <Cell
                      key={entry.locality}
                      fill={
                        idx === 0
                          ? CRM_CHART_COLORS.primarySeries
                          : idx === 1
                            ? CRM_CHART_COLORS.accentSeries
                            : idx === 2
                              ? CRM_CHART_COLORS.infoSeries
                              : '#8A847A'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="pt-3 border-t border-[#EFECE6] grid grid-cols-3 sm:grid-cols-5 gap-2 text-center">
            {localityRevenue.map((loc) => (
              <div key={loc.locality} className="min-w-0">
                <p className="text-[10px] text-[#77736D] truncate">{loc.locality}</p>
                <p className="font-mono text-xs font-semibold text-[#171717] tabular-nums mt-0.5">
                  {loc.share}%
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Agent Performance */}
        <div className="lg:col-span-5 p-4 sm:p-6 rounded-[6px] bg-white border border-[#E8E3DA] flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-[4px] bg-[#FAF8F4] border border-[#EFECE6] text-[#967641] flex items-center justify-center shrink-0">
                <Award className="w-4 h-4" aria-hidden="true" />
              </span>
              <h2 className="font-display text-xl font-medium text-[#171717]">
                Advisor Leaderboard
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/admin/agents')}
              className="text-xs font-medium text-[#755928] hover:text-[#171717] transition-colors cursor-pointer"
            >
              Manage team
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E8E3DA] text-[#77736D] uppercase tracking-[0.05em] text-[10px]">
                <tr>
                  <th className="py-2.5 font-semibold">Advisor</th>
                  <th className="py-2.5 font-semibold text-right">Deals</th>
                  <th className="py-2.5 font-semibold text-right">Volume</th>
                  <th className="py-2.5 font-semibold text-right">Avg. SLA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE6]">
                {agents.slice(0, 5).map((a) => (
                  <tr key={a.id} className="lux-row-interactive">
                    <td className="py-3 pr-2">
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-[4px] bg-[#171717] text-[#D4BE98] text-[10px] font-semibold flex items-center justify-center shrink-0">
                          {getInitials(a.name)}
                        </span>
                        <div className="min-w-0">
                          <p className="font-semibold text-[#171717] truncate">{a.name}</p>
                          <p className="text-[10px] text-[#77736D] truncate">{a.role}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 text-right tabular-nums text-[#57534E] font-medium">
                      {a.dealsCount}
                    </td>
                    <td className="py-3 text-right font-semibold text-[#755928] tabular-nums whitespace-nowrap">
                      {a.volumeLabel}
                    </td>
                    <td className="py-3 text-right tabular-nums text-[#57534E] whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 justify-end">
                        <Clock className="w-3 h-3 text-[#969087]" aria-hidden="true" />
                        {a.avgSlaMinutes}m
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Top Performing Listings */}
        <div className="lg:col-span-7 p-4 sm:p-6 rounded-[6px] bg-white border border-[#E8E3DA] flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-medium text-[#171717]">
              Top Performing Listings
            </h2>
            <button
              type="button"
              onClick={handleExportListings}
              className="lux-btn-ghost inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] text-[11px] font-medium cursor-pointer"
            >
              <Download className="w-3 h-3" aria-hidden="true" />
              Export Listings
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E8E3DA] text-[#77736D] uppercase tracking-[0.05em] text-[10px]">
                <tr>
                  <th className="py-2.5 pr-3 font-semibold">Property</th>
                  <th className="py-2.5 pr-3 font-semibold">Status</th>
                  <th className="py-2.5 px-2 font-semibold text-right">
                    <span className="inline-flex items-center gap-1 justify-end">
                      <Eye className="w-3 h-3" aria-hidden="true" />
                      Views
                    </span>
                  </th>
                  <th className="py-2.5 px-2 font-semibold text-right">
                    <span className="inline-flex items-center gap-1 justify-end">
                      <Inbox className="w-3 h-3" aria-hidden="true" />
                      Enq.
                    </span>
                  </th>
                  <th className="py-2.5 px-2 font-semibold text-right">
                    <span className="inline-flex items-center gap-1 justify-end">
                      <CalendarCheck className="w-3 h-3" aria-hidden="true" />
                      Visits
                    </span>
                  </th>
                  <th className="py-2.5 pl-2 font-semibold text-right">Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE6]">
                {topListings.map((p) => {
                  const enqRate = p.views > 0 ? ((p.enquiriesCount / p.views) * 100).toFixed(1) : '0.0';
                  return (
                    <tr key={p.id} className="lux-row-interactive">
                      <td className="py-2.5 pr-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-10 h-8 rounded-[3px] overflow-hidden bg-[#EFECE6] border border-[#E8E3DA] shrink-0">
                            <SafeImage
                              src={p.imageUrl}
                              alt={p.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => navigate(`/properties/${p.id}`)}
                              className="font-semibold text-[#171717] hover:text-[#755928] transition-colors truncate block max-w-[200px] text-left cursor-pointer"
                            >
                              {p.title}
                            </button>
                            <p className="text-[11px] text-[#77736D] font-mono tabular-nums">
                              {p.code} · {p.locality}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 pr-3">
                        <StatusTag tone={LISTING_STATUS_TONE[p.status]} compact />
                      </td>
                      <td className="py-2.5 px-2 text-right tabular-nums text-[#222222]">
                        {p.views.toLocaleString('en-IN')}
                      </td>
                      <td className="py-2.5 px-2 text-right tabular-nums text-[#222222] font-medium">
                        {p.enquiriesCount}
                      </td>
                      <td className="py-2.5 px-2 text-right tabular-nums text-[#222222]">
                        {p.visitsCount}
                      </td>
                      <td className="py-2.5 pl-2 text-right font-mono text-[11px] text-[#755928] tabular-nums">
                        {enqRate}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};
