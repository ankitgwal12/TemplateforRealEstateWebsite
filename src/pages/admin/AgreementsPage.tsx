import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  Eye,
  FilePlus2,
  FileText,
  Highlighter,
  History,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { AgreementPreview } from '../../components/AgreementPreview';
import { useApp } from '../../context/AppContext';
import {
  SAMPLE_LEAVE_AND_LICENSE,
  computeAgreementReadiness,
  computeEndDate,
  createBlankAgreementDraft,
  formatRupeesWithWords,
  loadSavedAgreements,
  persistSavedAgreements,
  type LeaveAndLicenseDraft,
  type PartyGender,
  type PaymentMode,
  type PremisesPurpose,
  type Salutation,
} from '../../lib/leaveAndLicense';
import { downloadLeaveAndLicensePdf } from '../../lib/leaveAndLicensePdf';

type EditorTab = 'parties' | 'premises' | 'terms' | 'clauses' | 'amenities' | 'receipt';
type PageFilter = 'all' | 'p1' | 'p2' | 'p3' | 'p4' | 'schedule' | 'receipt';

const SALUTATIONS: Salutation[] = ['MR.', 'MRS.', 'MS.', 'SMT.', 'SHRI', 'M/S.', 'DR.'];
const PAYMENT_MODES: PaymentMode[] = [
  'cheque/online',
  'UPI',
  'NEFT / RTGS',
  'Bank Transfer',
  'Cheque',
  'Cash',
];

const inputCls =
  'w-full min-w-0 rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2 text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]';
const labelCls = 'flex flex-col gap-1 text-xs min-w-0';
const labelTextCls = 'font-semibold text-[#57534E] uppercase tracking-[0.05em] text-[10.5px]';

export const AgreementsPage: React.FC = () => {
  const { properties, leads, showToast } = useApp();

  const [savedList, setSavedList] = useState<LeaveAndLicenseDraft[]>(() => loadSavedAgreements());
  const [draft, setDraft] = useState<LeaveAndLicenseDraft>(() => ({
    ...SAMPLE_LEAVE_AND_LICENSE,
    amenities: SAMPLE_LEAVE_AND_LICENSE.amenities.map((a) => ({ ...a })),
  }));
  const [activeTab, setActiveTab] = useState<EditorTab>('parties');
  const [mobilePane, setMobilePane] = useState<'edit' | 'preview'>('edit');
  const [pageFilter, setPageFilter] = useState<PageFilter>('all');
  const [highlightBold, setHighlightBold] = useState(true);
  const [autoCalcEndDate, setAutoCalcEndDate] = useState(true);
  const [showSavedDrawer, setShowSavedDrawer] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const readiness = useMemo(() => computeAgreementReadiness(draft), [draft]);

  const patchDraft = (patch: Partial<LeaveAndLicenseDraft>) => {
    setDraft((prev) => ({
      ...prev,
      ...patch,
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleStartDateChange = (nextStart: string) => {
    const computedEnd = autoCalcEndDate ? computeEndDate(nextStart, draft.durationMonths) : draft.endDate;
    patchDraft({ startDate: nextStart, endDate: computedEnd || draft.endDate });
  };

  const handleDurationChange = (monthsRaw: string) => {
    const months = Math.max(1, Math.min(60, Number(monthsRaw) || 1));
    const computedEnd = autoCalcEndDate ? computeEndDate(draft.startDate, months) : draft.endDate;
    patchDraft({ durationMonths: months, endDate: computedEnd || draft.endDate });
  };

  const handlePickProperty = (propertyId: string) => {
    const prop = properties.find((p) => p.id === propertyId);
    if (!prop) return;
    const isRent = prop.purpose === 'rent' || prop.purpose === 'pg';
    patchDraft({
      linkedPropertyId: prop.id,
      premisesDescription: [prop.title, prop.society, prop.address, prop.locality, prop.city]
        .filter(Boolean)
        .join(', '),
      premisesAreaSqFt: String(prop.carpetArea || prop.superBuiltUpArea || ''),
      premisesPurpose: prop.purpose === 'commercial' ? 'COMMERCIAL' : 'RESIDENTIAL',
      ...(isRent && prop.priceNumeric > 0 ? { monthlyLicenseFee: Math.round(prop.priceNumeric) } : {}),
      label: `${prop.title} — ${draft.licenseeName || 'Draft'}`,
    });
    showToast(`Filled premises details from ${prop.code}.`, 'info');
  };

  const handlePickLead = (leadId: string) => {
    const lead = leads.find((l) => l.id === leadId);
    if (!lead) return;
    patchDraft({
      linkedLeadId: lead.id,
      licenseeName: lead.name.toUpperCase(),
      label: `${draft.premisesDescription.split(',')[0] || 'Agreement'} — ${lead.name}`,
    });
    showToast(`Filled licensee name from lead: ${lead.name}.`, 'info');
  };

  const handleSaveDraft = () => {
    const cleanLabel =
      draft.label.trim() ||
      `${draft.premisesDescription.split(',')[0] || 'Leave & License'} — ${
        draft.licenseeName || 'Draft'
      }`;
    const record: LeaveAndLicenseDraft = {
      ...draft,
      label: cleanLabel,
      updatedAt: new Date().toISOString(),
    };
    const next = [record, ...savedList.filter((item) => item.id !== record.id)].slice(0, 30);
    setDraft(record);
    setSavedList(next);
    persistSavedAgreements(next);
    showToast('Agreement draft saved to your CRM library.');
  };

  const handleDeleteSaved = (id: string) => {
    const next = savedList.filter((item) => item.id !== id);
    setSavedList(next);
    persistSavedAgreements(next);
    showToast('Saved draft removed.', 'info');
  };

  const handleLoadSample = () => {
    setDraft({
      ...SAMPLE_LEAVE_AND_LICENSE,
      id: `ll-sample-${Date.now().toString(36)}`,
      amenities: SAMPLE_LEAVE_AND_LICENSE.amenities.map((a) => ({ ...a })),
      updatedAt: new Date().toISOString(),
    });
    setAutoCalcEndDate(true);
    showToast('Loaded sample Maharashtra Leave & License template.', 'info');
  };

  const handleNewBlank = () => {
    setDraft(createBlankAgreementDraft());
    setAutoCalcEndDate(true);
    showToast('Started a fresh blank agreement draft.', 'info');
  };

  const handleDuplicate = () => {
    const copy: LeaveAndLicenseDraft = {
      ...draft,
      id: `ll-${Date.now().toString(36)}`,
      label: `${draft.label || 'Agreement'} (Copy)`,
      amenities: draft.amenities.map((a) => ({ ...a })),
      updatedAt: new Date().toISOString(),
    };
    setDraft(copy);
    showToast('Created editable copy of current agreement.', 'info');
  };

  const handleDownloadPdf = () => {
    setDownloading(true);
    try {
      const filename = downloadLeaveAndLicensePdf(draft);
      showToast(`Downloaded ${filename}`);
    } catch (error) {
      console.error('PDF generation failed:', error);
      showToast('Could not generate PDF. Please check your agreement fields and retry.', 'error');
    } finally {
      setDownloading(false);
    }
  };

  const addAmenityRow = () => {
    patchDraft({
      amenities: [
        ...draft.amenities,
        { id: `am-${Date.now().toString(36)}`, label: '', quantity: '' },
      ],
    });
  };

  const updateAmenity = (id: string, field: 'label' | 'quantity', value: string) => {
    patchDraft({
      amenities: draft.amenities.map((a) => (a.id === id ? { ...a, [field]: value } : a)),
    });
  };

  const removeAmenity = (id: string) => {
    patchDraft({
      amenities: draft.amenities.filter((a) => a.id !== id),
    });
  };

  const editorTabs: { id: EditorTab; label: string }[] = [
    { id: 'parties', label: '1. Parties' },
    { id: 'premises', label: '2. Premises' },
    { id: 'terms', label: '3. Terms & Fees' },
    { id: 'clauses', label: '4. Clauses' },
    { id: 'amenities', label: '5. Amenities' },
    { id: 'receipt', label: '6. Receipt' },
  ];

  const pageFilters: { id: PageFilter; label: string }[] = [
    { id: 'all', label: 'All (6)' },
    { id: 'p1', label: 'P1' },
    { id: 'p2', label: 'P2' },
    { id: 'p3', label: 'P3' },
    { id: 'p4', label: 'P4' },
    { id: 'schedule', label: 'Schedule' },
    { id: 'receipt', label: 'Receipt' },
  ];

  return (
    <AdminLayout
      title="Leave & License Agreements"
      subtitle="Structured Maharashtra rental & license deed template with auto-bolded fields, Indian Rupee words, and instant vector PDF export."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowSavedDrawer((v) => !v)}
            className="lux-btn-ghost inline-flex items-center gap-1.5 px-3 py-2 rounded-[4px] text-xs font-medium whitespace-nowrap cursor-pointer"
          >
            <History className="w-3.5 h-3.5" aria-hidden="true" />
            Saved ({savedList.length})
          </button>
          <button
            type="button"
            onClick={handleSaveDraft}
            className="lux-btn-ghost inline-flex items-center gap-1.5 px-3 py-2 rounded-[4px] text-xs font-medium whitespace-nowrap cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" aria-hidden="true" />
            Save Draft
          </button>
          <button
            type="button"
            disabled={downloading}
            onClick={handleDownloadPdf}
            className="lux-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-[4px] text-xs font-medium whitespace-nowrap cursor-pointer disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5 text-[#B99A68]" aria-hidden="true" />
            {downloading ? 'Generating PDF...' : 'Download PDF'}
          </button>
        </div>
      }
    >
      {/* Top Status & Quick Controls Bar */}
      <div className="bg-white border border-[#E8E3DA] rounded-[6px] p-4 flex flex-col gap-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Readiness meter */}
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-10 h-10 rounded-[4px] flex items-center justify-center shrink-0 ${
                readiness.pct === 100
                  ? 'bg-[#EAF5EE] text-[#216E4E]'
                  : 'bg-[#F7F1E5] text-[#755928]'
              }`}
            >
              {readiness.pct === 100 ? (
                <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
              ) : (
                <FileText className="w-5 h-5" aria-hidden="true" />
              )}
            </div>
            <div className="flex flex-col gap-1 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                <span className="font-semibold text-[#171717] tabular-nums">
                  {readiness.filled} / {readiness.total} bold fields filled ({readiness.pct}%)
                </span>
                {readiness.missing.length > 0 && (
                  <span className="text-[#77736D] truncate">
                    Missing: {readiness.missing.slice(0, 3).join(', ')}
                    {readiness.missing.length > 3 ? ` +${readiness.missing.length - 3}` : ''}
                  </span>
                )}
              </div>
              <div className="w-full max-w-xs h-1.5 rounded-full bg-[#EFECE6] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${readiness.pct}%`,
                    backgroundColor: readiness.pct === 100 ? '#216E4E' : '#B99A68',
                  }}
                />
              </div>
            </div>
          </div>

          {/* Quick template actions */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleLoadSample}
              className="lux-btn-ghost inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[4px] text-[11px] font-medium cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              Load PDF Sample
            </button>
            <button
              type="button"
              onClick={handleDuplicate}
              className="lux-btn-ghost inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[4px] text-[11px] font-medium cursor-pointer"
            >
              <Copy className="w-3 h-3" aria-hidden="true" />
              Duplicate
            </button>
            <button
              type="button"
              onClick={handleNewBlank}
              className="lux-btn-ghost inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[4px] text-[11px] font-medium cursor-pointer"
            >
              <FilePlus2 className="w-3 h-3" aria-hidden="true" />
              New Blank
            </button>
          </div>
        </div>

        {/* CRM Auto-Fill Row */}
        <div className="pt-3 border-t border-[#EFECE6] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 items-end">
          <label className={labelCls}>
            <span className={labelTextCls}>Draft Name / Reference</span>
            <input
              type="text"
              value={draft.label}
              onChange={(e) => patchDraft({ label: e.target.value })}
              placeholder="e.g. Room 102 — Ankit Gwal"
              className={inputCls}
            />
          </label>
          <label className={labelCls}>
            <span className={`${labelTextCls} inline-flex items-center gap-1`}>
              <Sparkles className="w-3 h-3 text-[#B99A68]" aria-hidden="true" />
              Auto-Fill Premises from Inventory
            </span>
            <select
              value={draft.linkedPropertyId || ''}
              onChange={(e) => handlePickProperty(e.target.value)}
              className={inputCls}
            >
              <option value="">Select a CRM property...</option>
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} · {p.title} ({p.locality})
                </option>
              ))}
            </select>
          </label>
          <label className={labelCls}>
            <span className={`${labelTextCls} inline-flex items-center gap-1`}>
              <Sparkles className="w-3 h-3 text-[#B99A68]" aria-hidden="true" />
              Auto-Fill Licensee from CRM Leads
            </span>
            <select
              value={draft.linkedLeadId || ''}
              onChange={(e) => handlePickLead(e.target.value)}
              className={inputCls}
            >
              <option value="">Select a CRM lead...</option>
              {leads.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name} ({l.purpose} · {l.locality})
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* Collapsible Saved Drafts Library */}
      {showSavedDrawer && (
        <div className="bg-white border border-[#E8E3DA] rounded-[6px] p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-medium text-[#171717]">
              Saved Agreement Drafts ({savedList.length})
            </h2>
            <button
              type="button"
              onClick={() => setShowSavedDrawer(false)}
              className="text-xs text-[#77736D] hover:text-[#171717] cursor-pointer"
            >
              Close
            </button>
          </div>
          {savedList.length === 0 ? (
            <p className="text-xs text-[#77736D]">
              No saved drafts yet. Click <strong>Save Draft</strong> to store this agreement in
              your browser library.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {savedList.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-[4px] border border-[#E8E3DA] bg-[#FAF8F4] flex flex-col gap-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#171717] truncate">{item.label}</p>
                      <p className="text-[11px] text-[#77736D] truncate">
                        {item.licensorName || 'No Licensor'} → {item.licenseeName || 'No Licensee'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteSaved(item.id)}
                      aria-label={`Delete draft ${item.label}`}
                      className="text-[#77736D] hover:text-[#A62626] p-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-console-mono text-[#77736D] tabular-nums">
                      Rs.{Math.round(item.monthlyLicenseFee || 0).toLocaleString('en-IN')}/mo
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setDraft({
                          ...item,
                          amenities: item.amenities.map((a) => ({ ...a })),
                        });
                        setShowSavedDrawer(false);
                        showToast(`Loaded draft: ${item.label}`, 'info');
                      }}
                      className="text-[#755928] font-semibold hover:underline cursor-pointer"
                    >
                      Open Draft
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Mobile / Tablet Pane Toggle */}
      <div className="flex xl:hidden items-center gap-2 bg-white border border-[#E8E3DA] rounded-[6px] p-1">
        <button
          type="button"
          onClick={() => setMobilePane('edit')}
          className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-[4px] text-xs font-semibold transition-colors cursor-pointer ${
            mobilePane === 'edit' ? 'bg-[#171717] text-white' : 'text-[#57534E]'
          }`}
        >
          <FileText className="w-3.5 h-3.5" aria-hidden="true" />
          Edit Fields
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('preview')}
          className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-[4px] text-xs font-semibold transition-colors cursor-pointer ${
            mobilePane === 'preview' ? 'bg-[#171717] text-white' : 'text-[#57534E]'
          }`}
        >
          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
          Live A4 Preview
        </button>
      </div>

      {/* Main Split Studio */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT: Structured Bold-Field Editor */}
        <section
          className={`xl:col-span-5 bg-white border border-[#E8E3DA] rounded-[6px] overflow-hidden ${
            mobilePane === 'preview' ? 'hidden xl:block' : 'block'
          }`}
        >
          {/* Step Tabs */}
          <div className="flex items-center overflow-x-auto border-b border-[#E8E3DA] bg-[#FAF8F4]">
            {editorTabs.map((t) => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`px-3.5 py-3 text-[11px] font-semibold uppercase tracking-[0.04em] whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'border-[#B99A68] text-[#171717] bg-white'
                      : 'border-transparent text-[#77736D] hover:text-[#171717]'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          <div className="p-4 sm:p-5 flex flex-col gap-5">
            {activeTab === 'parties' && (
              <>
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-base font-medium text-[#171717]">
                      Stamp Paper &amp; Execution
                    </h3>
                    <label className="inline-flex items-center gap-1.5 text-[11px] text-[#57534E] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draft.includeStampHeader}
                        onChange={(e) => patchDraft({ includeStampHeader: e.target.checked })}
                        className="accent-[#171717]"
                      />
                      Show Header
                    </label>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <label className={labelCls}>
                      <span className={labelTextCls}>State</span>
                      <input
                        type="text"
                        value={draft.stampState}
                        onChange={(e) => patchDraft({ stampState: e.target.value })}
                        className={inputCls}
                      />
                    </label>
                    <label className={labelCls}>
                      <span className={labelTextCls}>Stamp Rs.</span>
                      <input
                        type="text"
                        value={draft.stampDenomination}
                        onChange={(e) => patchDraft({ stampDenomination: e.target.value })}
                        className={inputCls}
                      />
                    </label>
                    <label className={labelCls}>
                      <span className={labelTextCls}>Year</span>
                      <input
                        type="text"
                        value={draft.stampYear}
                        onChange={(e) => patchDraft({ stampYear: e.target.value })}
                        className={inputCls}
                      />
                    </label>
                    <label className={labelCls}>
                      <span className={labelTextCls}>Serial No.</span>
                      <input
                        type="text"
                        value={draft.stampSerialNo}
                        onChange={(e) => patchDraft({ stampSerialNo: e.target.value })}
                        placeholder="66AB 907067"
                        className={inputCls}
                      />
                    </label>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className={labelCls}>
                      <span className={labelTextCls}>Execution Place *</span>
                      <input
                        type="text"
                        value={draft.executionPlace}
                        onChange={(e) => patchDraft({ executionPlace: e.target.value })}
                        placeholder="Kharghar, Navi Mumbai, Tal. Panvel"
                        className={inputCls}
                      />
                    </label>
                    <label className={labelCls}>
                      <span className={labelTextCls}>Execution Date *</span>
                      <input
                        type="date"
                        value={draft.executionDate}
                        onChange={(e) => patchDraft({ executionDate: e.target.value })}
                        className={inputCls}
                      />
                    </label>
                  </div>
                </div>

                {/* LICENSOR */}
                <div className="pt-4 border-t border-[#EFECE6] flex flex-col gap-3">
                  <h3 className="font-display text-base font-medium text-[#171717]">
                    Licensor (Owner) <span className="text-xs font-sans text-[#B99A68]">· Bold</span>
                  </h3>
                  <div className="grid grid-cols-12 gap-2.5">
                    <label className={`${labelCls} col-span-4 sm:col-span-3`}>
                      <span className={labelTextCls}>Title</span>
                      <select
                        value={draft.licensorSalutation}
                        onChange={(e) =>
                          patchDraft({ licensorSalutation: e.target.value as Salutation })
                        }
                        className={inputCls}
                      >
                        {SALUTATIONS.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className={`${labelCls} col-span-8 sm:col-span-9`}>
                      <span className={labelTextCls}>Full Name *</span>
                      <input
                        type="text"
                        value={draft.licensorName}
                        onChange={(e) => patchDraft({ licensorName: e.target.value })}
                        placeholder="CHHAYA ARVIND PATIL"
                        className={inputCls}
                      />
                    </label>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    <label className={labelCls}>
                      <span className={labelTextCls}>Age (Yrs)</span>
                      <input
                        type="number"
                        min={18}
                        max={120}
                        value={draft.licensorAge}
                        onChange={(e) => patchDraft({ licensorAge: e.target.value })}
                        placeholder="Blank line"
                        className={inputCls}
                      />
                    </label>
                    <label className={labelCls}>
                      <span className={labelTextCls}>Pronoun</span>
                      <select
                        value={draft.licensorGender}
                        onChange={(e) =>
                          patchDraft({ licensorGender: e.target.value as PartyGender })
                        }
                        className={inputCls}
                      >
                        <option value="female">She / Her</option>
                        <option value="male">He / His</option>
                        <option value="plural">Joint / Their</option>
                      </select>
                    </label>
                    <label className={`${labelCls} col-span-2 sm:col-span-1`}>
                      <span className={labelTextCls}>Inhabitant</span>
                      <input
                        type="text"
                        value={draft.licensorNationality}
                        onChange={(e) => patchDraft({ licensorNationality: e.target.value })}
                        className={inputCls}
                      />
                    </label>
                  </div>
                  <label className={labelCls}>
                    <span className={labelTextCls}>Residential Address *</span>
                    <textarea
                      rows={3}
                      value={draft.licensorAddress}
                      onChange={(e) => patchDraft({ licensorAddress: e.target.value })}
                      className={`${inputCls} resize-none`}
                    />
                  </label>
                </div>

                {/* LICENSEE */}
                <div className="pt-4 border-t border-[#EFECE6] flex flex-col gap-3">
                  <h3 className="font-display text-base font-medium text-[#171717]">
                    Licensee (Tenant) <span className="text-xs font-sans text-[#B99A68]">· Bold</span>
                  </h3>
                  <div className="grid grid-cols-12 gap-2.5">
                    <label className={`${labelCls} col-span-4 sm:col-span-3`}>
                      <span className={labelTextCls}>Title</span>
                      <select
                        value={draft.licenseeSalutation}
                        onChange={(e) =>
                          patchDraft({ licenseeSalutation: e.target.value as Salutation })
                        }
                        className={inputCls}
                      >
                        {SALUTATIONS.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className={`${labelCls} col-span-8 sm:col-span-9`}>
                      <span className={labelTextCls}>Full Name *</span>
                      <input
                        type="text"
                        value={draft.licenseeName}
                        onChange={(e) => patchDraft({ licenseeName: e.target.value })}
                        placeholder="ANKIT GWAL"
                        className={inputCls}
                      />
                    </label>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    <label className={labelCls}>
                      <span className={labelTextCls}>Age (Yrs)</span>
                      <input
                        type="number"
                        min={18}
                        max={120}
                        value={draft.licenseeAge}
                        onChange={(e) => patchDraft({ licenseeAge: e.target.value })}
                        placeholder="Blank line"
                        className={inputCls}
                      />
                    </label>
                    <label className={labelCls}>
                      <span className={labelTextCls}>Pronoun</span>
                      <select
                        value={draft.licenseeGender}
                        onChange={(e) =>
                          patchDraft({ licenseeGender: e.target.value as PartyGender })
                        }
                        className={inputCls}
                      >
                        <option value="male">He / His</option>
                        <option value="female">She / Her</option>
                        <option value="plural">Joint / Their</option>
                      </select>
                    </label>
                    <label className={`${labelCls} col-span-2 sm:col-span-1`}>
                      <span className={labelTextCls}>Inhabitant</span>
                      <input
                        type="text"
                        value={draft.licenseeNationality}
                        onChange={(e) => patchDraft({ licenseeNationality: e.target.value })}
                        className={inputCls}
                      />
                    </label>
                  </div>
                  <label className={labelCls}>
                    <span className={labelTextCls}>Permanent Address *</span>
                    <textarea
                      rows={3}
                      value={draft.licenseeAddress}
                      onChange={(e) => patchDraft({ licenseeAddress: e.target.value })}
                      className={`${inputCls} resize-none`}
                    />
                  </label>
                </div>
              </>
            )}

            {activeTab === 'premises' && (
              <div className="flex flex-col gap-4">
                <h3 className="font-display text-base font-medium text-[#171717]">
                  Licensed Premises &amp; Schedule
                </h3>
                <p className="text-xs text-[#77736D] bg-[#FAF8F4] border border-[#E8E3DA] rounded-[4px] p-3 leading-relaxed">
                  Single source of truth: changes here automatically sync across{' '}
                  <strong>Page 1 (WHEREAS)</strong>, <strong>Page 5 (Schedule of Property)</strong>,
                  and <strong>Page 6 (Security Deposit Receipt)</strong> so room/unit numbers never
                  mismatch.
                </p>
                <label className={labelCls}>
                  <span className={labelTextCls}>Full Premises Address * (Bold)</span>
                  <textarea
                    rows={4}
                    value={draft.premisesDescription}
                    onChange={(e) => patchDraft({ premisesDescription: e.target.value })}
                    placeholder="Room No. 102, 1st Floor, Arunchaya Niwas, Plot No E/140, Sector-12, Kharghar, Navi Mumbai 410 210"
                    className={`${inputCls} resize-none`}
                  />
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className={labelCls}>
                    <span className={labelTextCls}>Area (Sq. Ft.) * (Bold)</span>
                    <input
                      type="text"
                      value={draft.premisesAreaSqFt}
                      onChange={(e) => patchDraft({ premisesAreaSqFt: e.target.value })}
                      placeholder="200"
                      className={inputCls}
                    />
                  </label>
                  <label className={labelCls}>
                    <span className={labelTextCls}>Permitted Purpose (Bold)</span>
                    <select
                      value={draft.premisesPurpose}
                      onChange={(e) =>
                        patchDraft({ premisesPurpose: e.target.value as PremisesPurpose })
                      }
                      className={inputCls}
                    >
                      <option value="RESIDENTIAL">RESIDENTIAL</option>
                      <option value="COMMERCIAL">COMMERCIAL</option>
                    </select>
                  </label>
                </div>
              </div>
            )}

            {activeTab === 'terms' && (
              <div className="flex flex-col gap-4">
                <h3 className="font-display text-base font-medium text-[#171717]">
                  Term, License Fee &amp; Security Deposit
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className={labelCls}>
                    <span className={labelTextCls}>Duration (Months) *</span>
                    <input
                      type="number"
                      min={1}
                      max={60}
                      value={draft.durationMonths}
                      onChange={(e) => handleDurationChange(e.target.value)}
                      className={inputCls}
                    />
                  </label>
                  <label className={labelCls}>
                    <span className={labelTextCls}>Start Date *</span>
                    <input
                      type="date"
                      value={draft.startDate}
                      onChange={(e) => handleStartDateChange(e.target.value)}
                      className={inputCls}
                    />
                  </label>
                  <label className={labelCls}>
                    <span className={labelTextCls}>End Date *</span>
                    <input
                      type="date"
                      value={draft.endDate}
                      onChange={(e) => {
                        setAutoCalcEndDate(false);
                        patchDraft({ endDate: e.target.value });
                      }}
                      className={inputCls}
                    />
                  </label>
                </div>
                <label className="inline-flex items-center gap-2 text-xs text-[#57534E] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoCalcEndDate}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setAutoCalcEndDate(next);
                      if (next) {
                        patchDraft({
                          endDate: computeEndDate(draft.startDate, draft.durationMonths),
                        });
                      }
                    }}
                    className="accent-[#171717]"
                  />
                  Auto-calculate inclusive end date from start date + duration
                </label>

                <div className="pt-3 border-t border-[#EFECE6] flex flex-col gap-3">
                  <label className={labelCls}>
                    <span className={labelTextCls}>Monthly License Fee (INR) * (Bold)</span>
                    <input
                      type="number"
                      min={0}
                      step={500}
                      value={draft.monthlyLicenseFee || ''}
                      onChange={(e) =>
                        patchDraft({ monthlyLicenseFee: Math.max(0, Number(e.target.value) || 0) })
                      }
                      placeholder="12500"
                      className={inputCls}
                    />
                    <span className="text-[11px] text-[#755928] font-medium">
                      {formatRupeesWithWords(draft.monthlyLicenseFee)}
                    </span>
                  </label>

                  <label className={labelCls}>
                    <span className={labelTextCls}>Security Deposit (INR) * (Bold)</span>
                    <input
                      type="number"
                      min={0}
                      step={1000}
                      value={draft.securityDeposit || ''}
                      onChange={(e) =>
                        patchDraft({ securityDeposit: Math.max(0, Number(e.target.value) || 0) })
                      }
                      placeholder="30000"
                      className={inputCls}
                    />
                    <span className="text-[11px] text-[#755928] font-medium">
                      {formatRupeesWithWords(draft.securityDeposit)}
                    </span>
                  </label>

                  <label className="inline-flex items-center gap-2 text-xs text-[#57534E] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.interestFreeDeposit}
                      onChange={(e) => patchDraft({ interestFreeDeposit: e.target.checked })}
                      className="accent-[#171717]"
                    />
                    Mark deposit as <strong>(interest-free)</strong> refundable
                  </label>
                </div>
              </div>
            )}

            {activeTab === 'clauses' && (
              <div className="flex flex-col gap-4">
                <h3 className="font-display text-base font-medium text-[#171717]">
                  Key Covenants &amp; Special Clauses
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className={labelCls}>
                    <span className={labelTextCls}>Arrears Revocation Period</span>
                    <input
                      type="text"
                      value={draft.arrearsThreshold}
                      onChange={(e) => patchDraft({ arrearsThreshold: e.target.value })}
                      placeholder="one month"
                      className={inputCls}
                    />
                  </label>
                  <label className={labelCls}>
                    <span className={labelTextCls}>Termination Notice Period</span>
                    <input
                      type="text"
                      value={draft.noticePeriod}
                      onChange={(e) => patchDraft({ noticePeriod: e.target.value })}
                      placeholder="one month"
                      className={inputCls}
                    />
                  </label>
                </div>
                <label className={labelCls}>
                  <span className={labelTextCls}>Rent Payment Timing (Receipt)</span>
                  <select
                    value={draft.rentPaymentTiming}
                    onChange={(e) => patchDraft({ rentPaymentTiming: e.target.value })}
                    className={inputCls}
                  >
                    <option value="after the completion of the month">
                      After the completion of the month
                    </option>
                    <option value="in advance on or before the 5th day of each month">
                      In advance on or before the 5th of each month
                    </option>
                    <option value="in advance on or before the 1st day of each month">
                      In advance on or before the 1st of each month
                    </option>
                  </select>
                </label>
                <label className={labelCls}>
                  <span className={labelTextCls}>Original Agreement Retained By</span>
                  <select
                    value={draft.originalRetainedBy}
                    onChange={(e) =>
                      patchDraft({
                        originalRetainedBy: e.target
                          .value as LeaveAndLicenseDraft['originalRetainedBy'],
                      })
                    }
                    className={inputCls}
                  >
                    <option value="Licensor">Licensor (Single Original)</option>
                    <option value="Both Parties (Duplicate Executed)">
                      Both Parties (Duplicate Executed)
                    </option>
                  </select>
                </label>
                <label className={labelCls}>
                  <span className={labelTextCls}>Additional Custom Clause (Optional)</span>
                  <textarea
                    rows={4}
                    value={draft.customClause}
                    onChange={(e) => patchDraft({ customClause: e.target.value })}
                    placeholder="e.g. Lock-in period of 6 months applies; no pets permitted without written consent..."
                    className={`${inputCls} resize-none`}
                  />
                </label>
              </div>
            )}

            {activeTab === 'amenities' && (
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-medium text-[#171717]">
                      Fixtures &amp; Amenities Inventory
                    </h3>
                    <p className="text-[11px] text-[#77736D]">
                      Leave quantity blank for hand-filled lines on the printed copy.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addAmenityRow}
                    className="lux-btn-ghost inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[4px] text-[11px] font-semibold shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    Add Item
                  </button>
                </div>
                <div className="flex flex-col gap-2.5">
                  {draft.amenities.map((item, idx) => (
                    <div key={item.id} className="flex items-center gap-2">
                      <span className="text-xs font-console-mono text-[#77736D] w-5 shrink-0">
                        {idx + 1}.
                      </span>
                      <input
                        type="text"
                        value={item.label}
                        onChange={(e) => updateAmenity(item.id, 'label', e.target.value)}
                        placeholder="Amenity name"
                        className={`${inputCls} flex-1`}
                      />
                      <input
                        type="text"
                        value={item.quantity}
                        onChange={(e) => updateAmenity(item.id, 'quantity', e.target.value)}
                        placeholder="Qty"
                        className={`${inputCls} !w-20 shrink-0`}
                      />
                      <button
                        type="button"
                        onClick={() => removeAmenity(item.id)}
                        aria-label={`Remove ${item.label || 'amenity'}`}
                        className="p-2 text-[#77736D] hover:text-[#A62626] shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'receipt' && (
              <div className="flex flex-col gap-4">
                <h3 className="font-display text-base font-medium text-[#171717]">
                  Deposit Receipt &amp; Witnesses
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className={labelCls}>
                    <span className={labelTextCls}>Payment Mode</span>
                    <select
                      value={draft.receiptPaymentMode}
                      onChange={(e) =>
                        patchDraft({ receiptPaymentMode: e.target.value as PaymentMode })
                      }
                      className={inputCls}
                    >
                      {PAYMENT_MODES.map((mode) => (
                        <option key={mode} value={mode}>
                          {mode}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className={labelCls}>
                    <span className={labelTextCls}>Payment Date *</span>
                    <input
                      type="date"
                      value={draft.receiptDate}
                      onChange={(e) => patchDraft({ receiptDate: e.target.value })}
                      className={inputCls}
                    />
                  </label>
                </div>
                <label className={labelCls}>
                  <span className={labelTextCls}>Cheque / UTR / Reference No. (Optional)</span>
                  <input
                    type="text"
                    value={draft.receiptReferenceNo}
                    onChange={(e) => patchDraft({ receiptReferenceNo: e.target.value })}
                    placeholder="e.g. UTR42930188271 or Chq #002145"
                    className={inputCls}
                  />
                </label>

                <div className="pt-3 border-t border-[#EFECE6] grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className={labelCls}>
                    <span className={labelTextCls}>Licensor Witness 1</span>
                    <input
                      type="text"
                      value={draft.witness1Name}
                      onChange={(e) => patchDraft({ witness1Name: e.target.value })}
                      placeholder="Leave blank to sign by hand"
                      className={inputCls}
                    />
                  </label>
                  <label className={labelCls}>
                    <span className={labelTextCls}>Licensor Witness 2</span>
                    <input
                      type="text"
                      value={draft.witness2Name}
                      onChange={(e) => patchDraft({ witness2Name: e.target.value })}
                      placeholder="Leave blank to sign by hand"
                      className={inputCls}
                    />
                  </label>
                  <label className={labelCls}>
                    <span className={labelTextCls}>Licensee Witness 1</span>
                    <input
                      type="text"
                      value={draft.licenseeWitness1Name}
                      onChange={(e) => patchDraft({ licenseeWitness1Name: e.target.value })}
                      placeholder="Leave blank to sign by hand"
                      className={inputCls}
                    />
                  </label>
                  <label className={labelCls}>
                    <span className={labelTextCls}>Licensee Witness 2</span>
                    <input
                      type="text"
                      value={draft.licenseeWitness2Name}
                      onChange={(e) => patchDraft({ licenseeWitness2Name: e.target.value })}
                      placeholder="Leave blank to sign by hand"
                      className={inputCls}
                    />
                  </label>
                  <label className={labelCls}>
                    <span className={labelTextCls}>Receipt Witness 1</span>
                    <input
                      type="text"
                      value={draft.receiptWitness1Name}
                      onChange={(e) => patchDraft({ receiptWitness1Name: e.target.value })}
                      placeholder="Leave blank to sign by hand"
                      className={inputCls}
                    />
                  </label>
                  <label className={labelCls}>
                    <span className={labelTextCls}>Receipt Witness 2</span>
                    <input
                      type="text"
                      value={draft.receiptWitness2Name}
                      onChange={(e) => patchDraft({ receiptWitness2Name: e.target.value })}
                      placeholder="Leave blank to sign by hand"
                      className={inputCls}
                    />
                  </label>
                </div>
              </div>
            )}

            {/* Step Next/Prev Footer */}
            <div className="pt-3 border-t border-[#EFECE6] flex items-center justify-between gap-2">
              {(() => {
                const idx = editorTabs.findIndex((t) => t.id === activeTab);
                const prev = editorTabs[idx - 1];
                const next = editorTabs[idx + 1];
                return (
                  <>
                    {prev ? (
                      <button
                        type="button"
                        onClick={() => setActiveTab(prev.id)}
                        className="lux-btn-ghost px-3 py-1.5 rounded-[4px] text-xs font-medium cursor-pointer"
                      >
                        ← {prev.label}
                      </button>
                    ) : (
                      <span />
                    )}
                    {next ? (
                      <button
                        type="button"
                        onClick={() => setActiveTab(next.id)}
                        className="lux-btn-primary px-3.5 py-1.5 rounded-[4px] text-xs font-medium cursor-pointer"
                      >
                        Next: {next.label} →
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleDownloadPdf}
                        className="lux-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[4px] text-xs font-medium cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5 text-[#B99A68]" aria-hidden="true" />
                        Download PDF
                      </button>
                    )}
                  </>
                );
              })()}
            </div>
          </div>
        </section>

        {/* RIGHT: Sticky Live A4 Multi-Page Legal Preview */}
        <section
          className={`xl:col-span-7 flex flex-col gap-3 min-w-0 ${
            mobilePane === 'edit' ? 'hidden xl:flex' : 'flex'
          }`}
        >
          <div className="bg-white border border-[#E8E3DA] rounded-[6px] px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-1 overflow-x-auto max-w-full">
              {pageFilters.map((pf) => {
                const active = pageFilter === pf.id;
                return (
                  <button
                    key={pf.id}
                    type="button"
                    onClick={() => setPageFilter(pf.id)}
                    className={`px-2.5 py-1 rounded-[4px] text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#171717] text-white'
                        : 'text-[#57534E] hover:bg-[#FAF8F4] hover:text-[#171717]'
                    }`}
                  >
                    {pf.label}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setHighlightBold((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] border text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                highlightBold
                  ? 'border-[#B99A68] bg-[#F7F1E5] text-[#755928]'
                  : 'border-[#E8E3DA] bg-white text-[#57534E]'
              }`}
            >
              <Highlighter className="w-3.5 h-3.5" aria-hidden="true" />
              {highlightBold ? 'Bold Fields Highlighted' : 'Highlight Bold Fields'}
            </button>
          </div>

          <div className="bg-[#ECE8E0] border border-[#DFD8CA] rounded-[6px] p-3 sm:p-6 max-h-[82vh] overflow-y-auto">
            <AgreementPreview
              draft={draft}
              highlightBold={highlightBold}
              pageFilter={pageFilter}
            />
          </div>
        </section>
      </div>
    </AdminLayout>
  );
};
