import React, { useState } from 'react';
import { AdminLayout } from '../../components/AdminLayout';
import { SafeImage } from '../../components/SafeImage';
import { useApp } from '../../context/AppContext';
import { DEFAULT_SITE_SETTINGS, STITCH_IMAGES, THEME_PRESETS } from '../../data/seedData';
import { applyBrandCssVariables } from '../../lib/utils';
import { isValidPhoneNumber } from '../../lib/enquiryHelpers';

export const BrandSettingsPage: React.FC = () => {
  const { settings, saveSettings, showToast } = useApp();
  const [draft, setDraft] = useState(settings);
  const [saving, setSaving] = useState(false);

  const applyPreset = (preset: (typeof THEME_PRESETS)[number]) => {
    const next = {
      ...draft,
      primaryColor: preset.primary,
      secondaryColor: preset.secondary,
      accentColor: preset.accent,
      surfaceColor: preset.surface,
      textColor: preset.text,
    };
    setDraft(next);
    applyBrandCssVariables(next);
  };

  const handleSave = async () => {
    const wa = draft.whatsapp.trim();
    if (wa && !isValidPhoneNumber(wa)) {
      showToast('Please enter a valid 8–15 digit WhatsApp number (including country code).', 'error');
      return;
    }
    setSaving(true);
    try {
      await saveSettings({ ...draft, whatsapp: wa });
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setDraft(DEFAULT_SITE_SETTINGS);
    applyBrandCssVariables(DEFAULT_SITE_SETTINGS);
  };

  return (
    <AdminLayout
      title="Brand & Website Settings"
      subtitle="Live white-label brand configuration inherited across every public page and CRM console."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="lux-btn-ghost px-3.5 py-2 rounded-[4px] text-xs font-medium whitespace-nowrap"
          >
            Reset Defaults
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="lux-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-[4px] text-xs font-medium whitespace-nowrap disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-[16px] text-[#B99A68]">publish</span>
            {saving ? 'Publishing...' : 'Save & Publish Brand'}
          </button>
        </div>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 flex flex-col gap-6">
          {/* 1. Identity */}
          <section className="p-6 rounded-[6px] bg-white border border-[#E8E3DA] flex flex-col gap-4">
            <div>
              <h2 className="font-display text-lg font-medium text-[#171717]">
                1. Agency Identity
              </h2>
              <p className="text-xs text-[#77736D]">
                Core brand name and tagline inherited across all public pages
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1 text-xs">
                <span className="font-medium text-[#57534E]">Company Name</span>
                <input
                  type="text"
                  value={draft.companyName}
                  onChange={(e) => setDraft({ ...draft, companyName: e.target.value })}
                  className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2.5 text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs">
                <span className="font-medium text-[#57534E]">Company Tagline</span>
                <input
                  type="text"
                  value={draft.tagline}
                  onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
                  className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2.5 text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
                />
              </label>
            </div>
          </section>

          {/* 2. Theme & Color Tokens */}
          <section className="p-6 rounded-[6px] bg-white border border-[#E8E3DA] flex flex-col gap-4">
            <div>
              <h2 className="font-display text-lg font-medium text-[#171717]">
                2. Theme &amp; Color Tokens
              </h2>
              <p className="text-xs text-[#77736D]">
                Choose a curated palette preset or customize individual semantic tokens
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {THEME_PRESETS.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => applyPreset(p)}
                  className="lux-btn-ghost inline-flex items-center gap-2 px-3.5 py-2 rounded-[4px] text-xs font-medium"
                >
                  <span
                    className="w-3.5 h-3.5 rounded-[2px] border border-black/15"
                    style={{ backgroundColor: p.primary }}
                  />
                  {p.name}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 pt-2">
              {(
                [
                  ['primaryColor', 'Primary Color'],
                  ['secondaryColor', 'Secondary Color'],
                  ['accentColor', 'Accent Color'],
                  ['surfaceColor', 'Surface Color'],
                  ['textColor', 'Text Color'],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex flex-col gap-1 text-xs">
                  <span className="font-medium text-[#57534E]">{label}</span>
                  <div className="flex items-center gap-2 p-1.5 rounded-[4px] border border-[#E8E3DA] bg-[#FAF8F4]">
                    <input
                      type="color"
                      value={draft[key]}
                      onChange={(e) => {
                        const next = { ...draft, [key]: e.target.value };
                        setDraft(next);
                        applyBrandCssVariables(next);
                      }}
                      className="w-7 h-7 rounded-[3px] cursor-pointer border-0 bg-transparent"
                    />
                    <input
                      type="text"
                      value={draft[key]}
                      onChange={(e) => {
                        const next = { ...draft, [key]: e.target.value };
                        setDraft(next);
                        applyBrandCssVariables(next);
                      }}
                      className="w-full text-xs font-mono bg-transparent text-[#171717] focus:outline-none tabular-nums"
                    />
                  </div>
                </label>
              ))}
            </div>
          </section>

          {/* 3. Contact & Service Locations */}
          <section className="p-6 rounded-[6px] bg-white border border-[#E8E3DA] flex flex-col gap-4">
            <div>
              <h2 className="font-display text-lg font-medium text-[#171717]">
                3. Contact, WhatsApp &amp; Service Locations
              </h2>
              <p className="text-xs text-[#77736D]">
                Powers all Call, WhatsApp CTAs, and footer office details
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1 text-xs">
                <span className="font-medium text-[#57534E]">Company Phone</span>
                <input
                  type="text"
                  value={draft.phone}
                  onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                  className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2 text-sm text-[#171717] tabular-nums focus:outline-none focus:border-[#B99A68]"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs">
                <span className="font-medium text-[#57534E]">WhatsApp Number</span>
                <input
                  type="text"
                  value={draft.whatsapp}
                  onChange={(e) => setDraft({ ...draft, whatsapp: e.target.value })}
                  className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2 text-sm text-[#171717] tabular-nums focus:outline-none focus:border-[#B99A68]"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs">
                <span className="font-medium text-[#57534E]">Official Email</span>
                <input
                  type="email"
                  value={draft.email}
                  onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                  className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2 text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs">
                <span className="font-medium text-[#57534E]">Active Service Localities</span>
                <input
                  type="text"
                  value={draft.serviceLocalities}
                  onChange={(e) => setDraft({ ...draft, serviceLocalities: e.target.value })}
                  className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2 text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs sm:col-span-2">
                <span className="font-medium text-[#57534E]">Office Address</span>
                <input
                  type="text"
                  value={draft.officeAddress}
                  onChange={(e) => setDraft({ ...draft, officeAddress: e.target.value })}
                  className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2 text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
                />
              </label>
            </div>
          </section>

          {/* 4. Regulatory & Domain */}
          <section className="p-6 rounded-[6px] bg-white border border-[#E8E3DA] flex flex-col gap-4">
            <h2 className="font-display text-lg font-medium text-[#171717]">
              4. MahaRERA, Custom Domain &amp; Socials
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1 text-xs">
                <span className="font-medium text-[#57534E]">MahaRERA Registration</span>
                <input
                  type="text"
                  value={draft.mahareraId}
                  onChange={(e) => setDraft({ ...draft, mahareraId: e.target.value })}
                  className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2 text-sm text-[#171717] tabular-nums focus:outline-none focus:border-[#B99A68]"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs">
                <span className="font-medium text-[#57534E]">Website Domain</span>
                <input
                  type="text"
                  value={draft.domain}
                  onChange={(e) => setDraft({ ...draft, domain: e.target.value })}
                  className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2 text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs">
                <span className="font-medium text-[#57534E]">Instagram URL</span>
                <input
                  type="url"
                  value={draft.instagramUrl}
                  onChange={(e) => setDraft({ ...draft, instagramUrl: e.target.value })}
                  className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2 text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs">
                <span className="font-medium text-[#57534E]">LinkedIn URL</span>
                <input
                  type="url"
                  value={draft.linkedinUrl}
                  onChange={(e) => setDraft({ ...draft, linkedinUrl: e.target.value })}
                  className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2 text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
                />
              </label>
            </div>
          </section>
        </div>

        {/* Live Preview Column */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 flex flex-col gap-4">
          <div className="bg-white border border-[#E8E3DA] rounded-[6px] overflow-hidden">
            <div className="px-4 py-2.5 bg-[#171717] text-[#F7F5F0] text-[11px] font-medium flex items-center justify-between">
              <span>Live Public Site Preview</span>
              <span className="truncate max-w-[140px] text-[#B99A68]">{draft.domain}</span>
            </div>
            <div className="p-4 flex flex-col gap-4" style={{ backgroundColor: draft.surfaceColor }}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span
                    className="w-7 h-7 rounded-[4px] text-white flex items-center justify-center"
                    style={{ backgroundColor: draft.primaryColor }}
                  >
                    <span className="material-symbols-outlined text-[16px]">apartment</span>
                  </span>
                  <span
                    className="font-display text-sm font-medium"
                    style={{ color: draft.primaryColor }}
                  >
                    {draft.companyName}
                  </span>
                </div>
                <span
                  className="px-2.5 py-1 rounded-[4px] text-[10px] font-medium text-white"
                  style={{ backgroundColor: draft.primaryColor }}
                >
                  WhatsApp
                </span>
              </div>
              <div className="rounded-[4px] overflow-hidden border border-[#E8E3DA] bg-white">
                <div className="aspect-[16/10] bg-[#EFECE6]">
                  <SafeImage
                    src={STITCH_IMAGES.propVashi3Bhk}
                    alt="Preview property"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-3">
                  <p
                    className="font-display text-lg font-medium tabular-nums"
                    style={{ color: draft.primaryColor }}
                  >
                    ₹3.45 Cr
                  </p>
                  <p className="text-xs font-semibold text-[#171717]">Palm Beach Sea-View 3 BHK</p>
                  <p className="text-[11px] text-[#77736D]">Sector 14, Vashi</p>
                </div>
              </div>
              <div className="pt-2 border-t border-[#E8E3DA] text-[10px] text-[#77736D] tabular-nums">
                © 2026 {draft.companyName} · MahaRERA: {draft.mahareraId}
              </div>
            </div>
          </div>
          <div className="p-4 rounded-[6px] bg-[#E8F3ED] border border-[#B5D7C6] text-xs text-[#1A593D] flex items-start gap-2">
            <span className="material-symbols-outlined text-[18px] shrink-0 text-[#216E4E]">
              check_circle
            </span>
            <span>
              <strong>Accessibility Check:</strong> Live preview tokens apply instantly across
              storefront and CRM views.
            </span>
          </div>
        </aside>
      </div>
    </AdminLayout>
  );
};
