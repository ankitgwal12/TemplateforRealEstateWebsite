import React, { useMemo, useState } from 'react';
import { AdminLayout } from '../../components/AdminLayout';
import { useApp } from '../../context/AppContext';
import { formatWhatsAppUrl } from '../../lib/utils';

export const EnquiriesVisitsPage: React.FC = () => {
  const {
    enquiries,
    siteVisits,
    agents,
    properties,
    navigate,
    updateEnquiryStatus,
    createSiteVisit,
    updateSiteVisitStatus,
    showToast,
  } = useApp();

  const [tab, setTab] = useState<'enquiries' | 'visits'>('enquiries');
  const [sourceFilter, setSourceFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [showSchedule, setShowSchedule] = useState(false);

  const [prospectName, setProspectName] = useState('');
  const [prospectPhone, setProspectPhone] = useState('');
  const [propertyId, setPropertyId] = useState(properties[0]?.id || '');
  const [dateLabel, setDateLabel] = useState('Tomorrow');
  const [timeSlot, setTimeSlot] = useState('11:00 AM');
  const [tourType, setTourType] = useState<'In-Person Tour' | 'Video Walkthrough'>(
    'In-Person Tour'
  );
  const [agentName, setAgentName] = useState(agents[0]?.name || 'Rohan Kulkarni');

  const filteredEnquiries = useMemo(() => {
    return enquiries.filter((e) => {
      if (sourceFilter !== 'All' && e.source !== sourceFilter) return false;
      if (statusFilter !== 'All' && e.status !== statusFilter) return false;
      return true;
    });
  }, [enquiries, sourceFilter, statusFilter]);

  const openScheduleFor = (name: string, phone: string, propTitle: string) => {
    setProspectName(name);
    setProspectPhone(phone);
    const match = properties.find((p) => p.title === propTitle);
    if (match) setPropertyId(match.id);
    setShowSchedule(true);
  };

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prospectName.trim()) return;
    const prop = properties.find((p) => p.id === propertyId);
    await createSiteVisit({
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
    });
    setShowSchedule(false);
    setTab('visits');
    setProspectName('');
    setProspectPhone('');
  };

  return (
    <AdminLayout
      title="Enquiries & Site Visits"
      subtitle="Respond to incoming buyer leads and coordinate in-person or video property tours."
      actions={
        <button
          type="button"
          onClick={() => setShowSchedule(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container whitespace-nowrap"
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
          },
          {
            label: 'Upcoming Site Visits',
            value: String(
              siteVisits.filter((v) => v.status === 'Confirmed' || v.status === 'Pending').length
            ),
            sub: `${siteVisits.filter((v) => v.tourType === 'In-Person Tour').length} In-Person · ${siteVisits.filter((v) => v.tourType === 'Video Walkthrough').length} Video`,
          },
          { label: 'Avg. First Response', value: '11 min', sub: 'Within 15 min SLA' },
          { label: 'Visit-to-Offer Rate', value: '34%', sub: 'Last 30 days' },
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

      {/* Main Card */}
      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden">
        <div className="px-5 pt-4 border-b border-outline-variant flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('enquiries')}
              className={`px-3.5 py-2.5 text-xs font-medium border-b-2 transition-colors ${
                tab === 'enquiries'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-on-surface-variant'
              }`}
            >
              Enquiries Inbox ({enquiries.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('visits')}
              className={`px-3.5 py-2.5 text-xs font-medium border-b-2 transition-colors ${
                tab === 'visits'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-on-surface-variant'
              }`}
            >
              Site Visits Queue ({siteVisits.length})
            </button>
          </div>

          {tab === 'enquiries' && (
            <div className="flex items-center gap-2 pb-2">
              <select
                value={sourceFilter}
                onChange={(e) => setSourceFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant text-xs"
              >
                <option value="All">All Sources</option>
                <option value="Website">Website Form</option>
                <option value="WhatsApp">WhatsApp</option>
                <option value="Owner">Owner Listing</option>
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant text-xs"
              >
                <option value="All">All Statuses</option>
                <option value="New">New</option>
                <option value="Contacted">Contacted</option>
                <option value="Visit Scheduled">Visit Scheduled</option>
              </select>
            </div>
          )}
        </div>

        {tab === 'enquiries' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-container-low border-b border-outline-variant text-on-surface-variant">
                <tr>
                  <th className="py-3 pl-5 pr-4 font-semibold">Prospect</th>
                  <th className="py-3 pr-4 font-semibold">Property Interested</th>
                  <th className="py-3 pr-4 font-semibold">Source</th>
                  <th className="py-3 pr-4 font-semibold">Status</th>
                  <th className="py-3 pr-5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/50">
                {filteredEnquiries.map((e) => (
                  <tr key={e.id} className="hover:bg-surface-container-low/60">
                    <td className="py-3.5 pl-5 pr-4">
                      <p className="font-semibold text-on-surface">{e.name}</p>
                      <p className="text-on-surface-variant tabular-nums">{e.phone}</p>
                    </td>
                    <td className="py-3.5 pr-4">
                      <p className="font-medium text-on-surface">{e.propertyTitle}</p>
                      <p className="text-on-surface-variant">
                        {e.propertyCode ? `${e.propertyCode} · ` : ''}
                        {e.locality}
                      </p>
                    </td>
                    <td className="py-3.5 pr-4 text-on-surface-variant">{e.source}</td>
                    <td className="py-3.5 pr-4 font-medium text-primary">{e.status}</td>
                    <td className="py-3.5 pr-5">
                      <div className="flex items-center justify-end gap-2">
                        {e.source === 'Owner' ? (
                          <button
                            type="button"
                            onClick={() => navigate('/admin/properties/new')}
                            className="px-2.5 py-1.5 rounded-lg bg-primary text-on-primary font-medium"
                          >
                            Create Listing
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openScheduleFor(e.name, e.phone, e.propertyTitle)}
                            className="px-2.5 py-1.5 rounded-lg bg-primary text-on-primary font-medium"
                          >
                            Schedule Visit
                          </button>
                        )}
                        {e.status === 'New' && (
                          <button
                            type="button"
                            onClick={() => void updateEnquiryStatus(e.id, 'Contacted')}
                            className="px-2.5 py-1.5 rounded-lg border border-outline-variant hover:bg-surface-container font-medium"
                          >
                            Mark Contacted
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="divide-y divide-outline-variant/60">
            {siteVisits.map((v) => (
              <div
                key={v.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-surface-container-low/50"
              >
                <div className="flex flex-col gap-1">
                  <p className="text-xs font-semibold text-primary tabular-nums">
                    {v.dateLabel} · {v.timeSlot} · {v.status}
                  </p>
                  <p className="font-headline text-base font-semibold text-on-surface">
                    {v.prospectName} — {v.propertyTitle}
                  </p>
                  <p className="text-xs text-on-surface-variant">
                    {v.locality} · {v.tourType} · {v.propertyCode} · Agent: {v.agentName}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {v.status !== 'Completed' && (
                    <button
                      type="button"
                      onClick={() => void updateSiteVisitStatus(v.id, 'Completed')}
                      className="px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-medium"
                    >
                      Mark Completed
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
                    className="px-3 py-1.5 rounded-lg border border-outline-variant text-xs font-medium hover:bg-surface-container"
                  >
                    Send Reminder
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Schedule Visit Modal */}
      {showSchedule && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setShowSchedule(false)}
        >
          <form
            onSubmit={handleSchedule}
            onClick={(e) => e.stopPropagation()}
            className="max-w-md w-full bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 flex flex-col gap-4"
          >
            <h2 className="font-headline text-lg font-semibold">Schedule Site Visit</h2>
            <input
              type="text"
              required
              placeholder="Prospect Name"
              value={prospectName}
              onChange={(e) => setProspectName(e.target.value)}
              className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
            />
            <input
              type="tel"
              placeholder="Prospect Phone / WhatsApp"
              value={prospectPhone}
              onChange={(e) => setProspectPhone(e.target.value)}
              className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
            />
            <select
              value={propertyId}
              onChange={(e) => setPropertyId(e.target.value)}
              className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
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
                className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                placeholder="Time (e.g. 11:00 AM)"
                className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <select
                value={tourType}
                onChange={(e) => setTourType(e.target.value as typeof tourType)}
                className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
              >
                <option value="In-Person Tour">In-Person Tour</option>
                <option value="Video Walkthrough">Video Walkthrough</option>
              </select>
              <select
                value={agentName}
                onChange={(e) => setAgentName(e.target.value)}
                className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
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
                className="px-4 py-2 rounded-lg border border-outline-variant text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold"
              >
                Confirm Visit
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminLayout>
  );
};
