import React, { useMemo, useState } from 'react';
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
import { useApp } from '../../context/AppContext';
import { exportToCsv } from '../../lib/utils';

export const AnalyticsPage: React.FC = () => {
  const { properties, agents, showToast } = useApp();
  const [period, setPeriod] = useState<'30d' | '90d' | 'ytd'>('30d');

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
    { stage: '1. Listing Page Views', value: '14,820', pct: 100 },
    { stage: '2. Website & WhatsApp Enquiries', value: '428', pct: 68 },
    { stage: '3. Qualified Leads', value: '214', pct: 48 },
    { stage: '4. Completed Site Visits', value: '112', pct: 32 },
    { stage: '5. Closed Deals', value: '40', pct: 18 },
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
        <div className="flex items-center gap-2">
          <div className="inline-flex p-1 rounded-lg bg-surface-container border border-outline-variant text-xs">
            {(
              [
                { id: '30d', label: 'Last 30 Days' },
                { id: '90d', label: 'Last 90 Days' },
                { id: 'ytd', label: 'Year to Date' },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPeriod(p.id)}
                className={`px-3 py-1.5 rounded-md font-medium whitespace-nowrap ${
                  period === p.id ? 'bg-primary text-on-primary' : 'text-on-surface-variant'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold whitespace-nowrap"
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
          },
          {
            label: 'Estimated Brokerage',
            value: period === '30d' ? '₹76.8 L' : period === '90d' ? '₹1.99 Cr' : '₹3.22 Cr',
            sub: '2.0% avg blended yield',
          },
          { label: 'Lead-to-Deal Conversion', value: '9.4%', sub: '+1.2% vs prior period' },
          { label: 'Avg. Days to Close', value: '38 Days', sub: '5 days faster than target' },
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 p-6 rounded-xl bg-surface-container-lowest border border-outline-variant flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-headline text-lg font-semibold">Buyer Conversion Funnel</h2>
              <p className="text-xs text-on-surface-variant">
                Stage-by-stage progression from listing views to closed mandates
              </p>
            </div>
            <span className="text-xs font-semibold text-primary tabular-nums">40 Closures</span>
          </div>
          <div className="flex flex-col gap-3.5 pt-2">
            {funnel.map((step) => (
              <div key={step.stage} className="flex flex-col gap-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-on-surface">{step.stage}</span>
                  <span className="font-semibold text-primary tabular-nums">{step.value}</span>
                </div>
                <div className="w-full h-3 rounded-md bg-surface-container overflow-hidden">
                  <div
                    className="h-full rounded-md bg-primary transition-all duration-300"
                    style={{ width: `${step.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 p-6 rounded-xl bg-surface-container-lowest border border-outline-variant flex flex-col gap-4">
          <div>
            <h2 className="font-headline text-lg font-semibold">Revenue by Locality (₹ Cr)</h2>
            <p className="text-xs text-on-surface-variant">
              Closed transaction value across core micro-markets
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={localityRevenue} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#E8E2DA" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 12, fill: '#414844' }} axisLine={false} tickLine={false} />
                <YAxis
                  dataKey="locality"
                  type="category"
                  tick={{ fontSize: 12, fill: '#1D1B17' }}
                  width={75}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip />
                <Bar dataKey="value" fill="#012D1D" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 p-6 rounded-xl bg-surface-container-lowest border border-outline-variant">
          <h2 className="font-headline text-lg font-semibold mb-4">Agent Performance</h2>
          <table className="w-full text-left text-xs">
            <thead className="border-b border-outline-variant text-on-surface-variant">
              <tr>
                <th className="py-2 font-semibold">Advisor</th>
                <th className="py-2 font-semibold text-right">Deals</th>
                <th className="py-2 font-semibold text-right">Volume</th>
                <th className="py-2 font-semibold text-right">Avg. SLA</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/50">
              {agents.slice(0, 4).map((a) => (
                <tr key={a.id}>
                  <td className="py-2.5 font-medium text-on-surface">{a.name}</td>
                  <td className="py-2.5 text-right tabular-nums">{a.dealsCount}</td>
                  <td className="py-2.5 text-right font-semibold text-primary tabular-nums">
                    {a.volumeLabel}
                  </td>
                  <td className="py-2.5 text-right tabular-nums">{a.avgSlaMinutes} min</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="lg:col-span-7 p-6 rounded-xl bg-surface-container-lowest border border-outline-variant">
          <h2 className="font-headline text-lg font-semibold mb-4">Top Performing Listings</h2>
          <table className="w-full text-left text-xs">
            <thead className="border-b border-outline-variant text-on-surface-variant">
              <tr>
                <th className="py-2 font-semibold">Property</th>
                <th className="py-2 font-semibold text-right">Views</th>
                <th className="py-2 font-semibold text-right">Enquiries</th>
                <th className="py-2 font-semibold text-right">Visits</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/50">
              {topListings.map((p) => (
                <tr key={p.id}>
                  <td className="py-2.5">
                    <p className="font-medium text-on-surface">{p.title}</p>
                    <p className="text-on-surface-variant tabular-nums">
                      {p.code} · {p.locality}
                    </p>
                  </td>
                  <td className="py-2.5 text-right tabular-nums">{p.views.toLocaleString('en-IN')}</td>
                  <td className="py-2.5 text-right tabular-nums">{p.enquiriesCount}</td>
                  <td className="py-2.5 text-right tabular-nums">{p.visitsCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
};
