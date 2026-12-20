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
import { formatWhatsAppUrl } from '../../lib/utils';

export const AdminDashboardPage: React.FC = () => {
  const { navigate, properties, enquiries, siteVisits, settings } = useApp();
  const [range, setRange] = useState<'30d' | '90d' | 'ytd'>('30d');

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
      { label: 'WhatsApp Direct', count: wa, pct: Math.round((wa / total) * 100) },
      { label: 'Website Search & Forms', count: web, pct: Math.round((web / total) * 100) },
      { label: 'Owner Submissions', count: owner, pct: Math.round((owner / total) * 100) },
      { label: 'Phone & Referral', count: other, pct: Math.round((other / total) * 100) },
    ];
  }, [enquiries]);

  const kpis = [
    { label: 'Total Properties', value: String(counts.total), delta: '+8.4% vs prev', icon: 'apartment' },
    { label: 'Active Listings', value: String(counts.published), delta: '+5.2% vs prev', icon: 'verified' },
    { label: 'Sold Properties', value: String(counts.sold), delta: '+16.7% vs prev', icon: 'sell' },
    { label: 'Rented Properties', value: String(counts.rented), delta: '+12.0% vs prev', icon: 'key' },
    { label: 'New Enquiries', value: String(counts.newEnq), delta: 'Action needed', icon: 'mark_email_unread' },
    { label: 'Total Enquiries', value: String(enquiries.length), delta: 'All channels', icon: 'schedule' },
    { label: 'Scheduled Visits', value: String(counts.upcomingVisits), delta: 'Active queue', icon: 'directions_walk' },
    { label: 'Closed Volume', value: '₹18.4 Cr', delta: '9 mandates', icon: 'handshake' },
  ];

  return (
    <AdminLayout
      title="Dashboard Overview"
      subtitle={`Live inventory, enquiry pipeline, and site visit schedule for ${settings.companyName}.`}
      actions={
        <div className="inline-flex p-1 rounded-lg bg-surface-container border border-outline-variant text-xs">
          {(
            [
              { id: '30d', label: 'Last 30 Days' },
              { id: '90d', label: 'Last 90 Days' },
              { id: 'ytd', label: 'Year to Date' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setRange(item.id)}
              className={`px-3 py-1.5 rounded-md font-medium transition-colors whitespace-nowrap ${
                range === item.id ? 'bg-primary text-on-primary' : 'text-on-surface-variant'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      }
    >
      {/* 8 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="p-5 rounded-xl bg-surface-container-lowest border border-outline-variant flex flex-col gap-2"
          >
            <div className="flex items-center justify-between text-on-surface-variant">
              <span className="text-xs font-medium">{kpi.label}</span>
              <span className="material-symbols-outlined text-[18px] text-primary">{kpi.icon}</span>
            </div>
            <p className="font-headline text-2xl font-bold text-on-surface tabular-nums">
              {kpi.value}
            </p>
            <p className="text-xs text-on-surface-variant tabular-nums">{kpi.delta}</p>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 p-6 rounded-xl bg-surface-container-lowest border border-outline-variant flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-headline text-lg font-semibold text-on-surface">
                Monthly Enquiries &amp; Closures
              </h2>
              <p className="text-xs text-on-surface-variant">
                Inbound enquiries vs closed deals (Jul – Dec)
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-on-surface-variant">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-primary" /> Enquiries
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-accent" /> Closures
              </span>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8E2DA" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#414844' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#414844' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #C1C8C2',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="enquiries" fill="#012D1D" radius={[6, 6, 0, 0]} />
                <Bar dataKey="closures" fill="#B8860B" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 p-6 rounded-xl bg-surface-container-lowest border border-outline-variant flex flex-col gap-5">
          <div>
            <h2 className="font-headline text-lg font-semibold text-on-surface">Leads by Source</h2>
            <p className="text-xs text-on-surface-variant">
              Channel distribution across {enquiries.length} active enquiries
            </p>
          </div>
          <div className="flex flex-col gap-4">
            {sourceStats.map((s) => (
              <div key={s.label} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-on-surface">{s.label}</span>
                  <span className="text-on-surface-variant tabular-nums">
                    {s.count} ({s.pct}%)
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-surface-container overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-300"
                    style={{ width: `${Math.max(s.pct, s.count > 0 ? 6 : 0)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Tables Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 p-6 rounded-xl bg-surface-container-lowest border border-outline-variant flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-headline text-lg font-semibold text-on-surface">
                Recent Enquiries
              </h2>
              <p className="text-xs text-on-surface-variant">
                Latest buyer and tenant leads requiring response
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/admin/leads')}
              className="text-xs font-medium text-primary hover:underline"
            >
              View all leads
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-outline-variant text-on-surface-variant">
                <tr>
                  <th className="py-2.5 pr-4 font-semibold">Customer</th>
                  <th className="py-2.5 pr-4 font-semibold">Interested Property</th>
                  <th className="py-2.5 pr-4 font-semibold">Source</th>
                  <th className="py-2.5 pr-4 font-semibold">Status</th>
                  <th className="py-2.5 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/50">
                {enquiries.slice(0, 5).map((enq) => (
                  <tr key={enq.id} className="hover:bg-surface-container-low/60">
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-on-surface">{enq.name}</p>
                      <p className="text-on-surface-variant tabular-nums">{enq.phone}</p>
                    </td>
                    <td className="py-3 pr-4">
                      <p className="font-medium text-on-surface">{enq.propertyTitle}</p>
                      <p className="text-on-surface-variant">{enq.locality}</p>
                    </td>
                    <td className="py-3 pr-4 text-on-surface-variant">{enq.source}</td>
                    <td className="py-3 pr-4 font-medium text-primary">{enq.status}</td>
                    <td className="py-3 text-right">
                      <a
                        href={formatWhatsAppUrl(
                          enq.phone,
                          `Hi ${enq.name}, following up on your enquiry for ${enq.propertyTitle}.`
                        )}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-outline-variant hover:bg-surface-container text-on-surface"
                      >
                        <span className="material-symbols-outlined text-[14px]">chat</span>
                        Reply
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-4 p-6 rounded-xl bg-surface-container-lowest border border-outline-variant flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-headline text-lg font-semibold text-on-surface">
                Upcoming Site Visits
              </h2>
              <p className="text-xs text-on-surface-variant">Scheduled walkthroughs</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/admin/enquiries')}
              className="text-xs font-medium text-primary hover:underline"
            >
              Queue
            </button>
          </div>
          <div className="flex flex-col divide-y divide-outline-variant/60">
            {siteVisits.slice(0, 4).map((v) => (
              <div key={v.id} className="py-3 flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-on-surface">{v.prospectName}</span>
                  <span className="text-[11px] font-medium text-primary">{v.status}</span>
                </div>
                <p className="text-xs text-on-surface-variant truncate">
                  {v.propertyTitle} · {v.locality}
                </p>
                <p className="text-[11px] text-on-surface-variant tabular-nums">
                  {v.dateLabel}, {v.timeSlot} · Agent: {v.agentName}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};
