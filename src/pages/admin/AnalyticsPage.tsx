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
import { AdminLayout } from '../../components/AdminLayout';
import { StatusTag } from '../../components/StatusTag';
import { useApp } from '../../context/AppContext';
import { exportToCsv } from '../../lib/utils';
import { useBarSweep } from '../../hooks/useAnimations';
import {
  CRM_CHART_COLORS,
  LEAD_STAGE_TONE,
  LUX_PALETTE,
  LISTING_STATUS_TONE,
} from '../../lib/crmTheme';

export const AnalyticsPage: React.FC = () => {
  const { properties, agents, showToast } = useApp();
  const [period, setPeriod] = useState<'30d' | '90d' | 'ytd'>('30d');
  const funnelBarsRef = useBarSweep<HTMLDivElement>(period);

  const localityRevenue = useMemo(() => {
    const mult = period === '30d' ? 1 : period === '90d' ? 2.6 : 4.2;
    return [
      { locality: 'Powai', value: Number((14.2 * mult).toFixed(1)), share: '37%' },
      { locality: 'Vashi', value: Number((10.6 * mult).toFixed(1)), share: '28%' },
      { locality: 'Seawoods', value: Number((6.8 * mult).toFixed(1)), share: '18%' },
      { locality: 'Nerul', value: Number((4.1 * mult).toFixed(1)), share: '11%' },
      { locality: 'Kharghar', value: Number((2.7 * mult).toFixed(1)), share: '6%' },
    ];
  }, [period]);

  const funnel = [
    {
      stage: '1. Listing Page Views',
      value: '14,820',
      pct: 100,
      color: LUX_PALETTE.obsidian,
    },
    {
      stage: '2. Website & WhatsApp Enquiries',
      value: '428',
      pct: 68,
      color: LEAD_STAGE_TONE.Contacted.accent,
    },
    {
      stage: '3. Qualified Leads',
      value: '214',
      pct: 48,
      color: LEAD_STAGE_TONE.Qualified.accent,
    },
    {
      stage: '4. Completed Site Visits',
      value: '112',
      pct: 32,
      color: LEAD_STAGE_TONE['Site Visit'].accent,
    },
    {
      stage: '5. Closed Deals',
      value: '40',
      pct: 18,
      color: LEAD_STAGE_TONE.Converted.accent,
    },
  ];

  const topListings = useMemo(() => {
    return [...properties].sort((a, b) => b.views - a.views).slice(0, 5);
  }, [properties]);

  const handleExport = () => {
    exportToCsv(
      `aurelia-analytics-${period}.csv`,
      ['Locality', 'Revenue (Cr)', 'Share'],
      localityRevenue.map((r) => [r.locality, r.value, r.share])
    );
    showToast('CSV report exported.');
  };

  return (
    <AdminLayout
      title="Analytics & Reports"
      subtitle="Track transaction volume, buyer conversion funnel, micro-market demand, and advisor SLA."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 rounded-[4px] bg-[#EFECE6] border border-[#E8E3DA] text-xs">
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
                  className={`relative px-3 py-1.5 rounded-[3px] font-medium whitespace-nowrap transition-colors ${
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
            className="lux-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[4px] text-xs font-medium whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[16px]">download</span>
            Export CSV
          </button>
        </div>
      }
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Gross Transaction Volume',
            value: period === '30d' ? '₹38.4 Cr' : period === '90d' ? '₹99.8 Cr' : '₹161.2 Cr',
            sub: '+18.4% vs prior period',
            accent: LUX_PALETTE.obsidian,
            subColor: '#1A593D',
          },
          {
            label: 'Estimated Brokerage',
            value: period === '30d' ? '₹76.8 L' : period === '90d' ? '₹1.99 Cr' : '₹3.22 Cr',
            sub: '2.0% avg blended yield',
            accent: LUX_PALETTE.gold,
            subColor: '#755928',
          },
          {
            label: 'Lead-to-Deal Conversion',
            value: '9.4%',
            sub: '+1.2% vs prior period',
            accent: '#216E4E',
            subColor: '#1A593D',
          },
          {
            label: 'Avg. Days to Close',
            value: '38 Days',
            sub: '5 days faster than target',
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 p-6 rounded-[6px] bg-white border border-[#E8E3DA] flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-medium text-[#171717]">
                Buyer Conversion Funnel
              </h2>
              <p className="text-xs text-[#77736D]">
                Stage-by-stage progression from listing views to closed mandates
              </p>
            </div>
            <StatusTag tone={LEAD_STAGE_TONE.Converted} label="40 Closures" showDot />
          </div>
          <div ref={funnelBarsRef} className="flex flex-col gap-3.5 pt-2">
            {funnel.map((step) => (
              <div key={step.stage} className="flex flex-col gap-1.5">
                <div className="flex justify-between items-center text-xs gap-2">
                  <span className="inline-flex items-center gap-2 font-medium text-[#222222]">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: step.color }}
                      aria-hidden="true"
                    />
                    {step.stage}
                  </span>
                  <span className="font-semibold text-[#171717] tabular-nums">{step.value}</span>
                </div>
                <div className="w-full h-2.5 rounded-[2px] bg-[#F2EFE8] overflow-hidden">
                  <div
                    data-cine-bar
                    className="h-full rounded-[2px]"
                    style={{ width: `${step.pct}%`, backgroundColor: step.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 p-6 rounded-[6px] bg-white border border-[#E8E3DA] flex flex-col gap-4">
          <div>
            <h2 className="font-display text-lg font-medium text-[#171717]">
              Revenue by Locality (₹ Cr)
            </h2>
            <p className="text-xs text-[#77736D]">
              Closed transaction value across core micro-markets
            </p>
          </div>
          <div className="h-64 w-full">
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
                  contentStyle={{
                    borderRadius: '4px',
                    border: '1px solid #E8E3DA',
                    backgroundColor: '#FFFFFF',
                    boxShadow: '0 8px 24px -12px rgba(23,23,23,0.18)',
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
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 p-6 rounded-[6px] bg-white border border-[#E8E3DA]">
          <h2 className="font-display text-lg font-medium text-[#171717] mb-4">
            Agent Performance
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E8E3DA] text-[#77736D] uppercase tracking-[0.05em] text-[10px]">
                <tr>
                  <th className="py-2 font-semibold">Advisor</th>
                  <th className="py-2 font-semibold text-right">Deals</th>
                  <th className="py-2 font-semibold text-right">Volume</th>
                  <th className="py-2 font-semibold text-right">Avg. SLA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE6]">
                {agents.slice(0, 4).map((a) => (
                  <tr key={a.id} className="lux-row-interactive">
                    <td className="py-2.5 font-medium text-[#171717]">{a.name}</td>
                    <td className="py-2.5 text-right tabular-nums text-[#57534E]">
                      {a.dealsCount}
                    </td>
                    <td className="py-2.5 text-right font-semibold text-[#755928] tabular-nums">
                      {a.volumeLabel}
                    </td>
                    <td className="py-2.5 text-right tabular-nums text-[#57534E]">
                      {a.avgSlaMinutes} min
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-7 p-6 rounded-[6px] bg-white border border-[#E8E3DA]">
          <h2 className="font-display text-lg font-medium text-[#171717] mb-4">
            Top Performing Listings
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E8E3DA] text-[#77736D] uppercase tracking-[0.05em] text-[10px]">
                <tr>
                  <th className="py-2 pr-3 font-semibold">Property</th>
                  <th className="py-2 pr-3 font-semibold">Status</th>
                  <th className="py-2 px-2 font-semibold text-right">Views</th>
                  <th className="py-2 px-2 font-semibold text-right">Enquiries</th>
                  <th className="py-2 pl-2 font-semibold text-right">Visits</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE6]">
                {topListings.map((p) => (
                  <tr key={p.id} className="lux-row-interactive">
                    <td className="py-2.5 pr-3">
                      <p className="font-medium text-[#171717]">{p.title}</p>
                      <p className="text-[#77736D] tabular-nums">
                        {p.code} · {p.locality}
                      </p>
                    </td>
                    <td className="py-2.5 pr-3">
                      <StatusTag tone={LISTING_STATUS_TONE[p.status]} compact />
                    </td>
                    <td className="py-2.5 px-2 text-right tabular-nums text-[#222222]">
                      {p.views.toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-2 text-right tabular-nums text-[#222222]">
                      {p.enquiriesCount}
                    </td>
                    <td className="py-2.5 pl-2 text-right tabular-nums text-[#222222]">
                      {p.visitsCount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};
