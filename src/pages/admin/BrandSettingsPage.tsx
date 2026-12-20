import React, { useState } from 'react';
import { AdminLayout } from '../../components/AdminLayout';
import { SafeImage } from '../../components/SafeImage';
import { useApp } from '../../context/AppContext';
import { DEFAULT_SITE_SETTINGS, STITCH_IMAGES, THEME_PRESETS } from '../../data/seedData';
import { applyBrandCssVariables } from '../../lib/utils';

export const BrandSettingsPage: React.FC = () => {
  const { settings, saveSettings } = useApp();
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
    setSaving(true);
    try {
      await saveSettings(draft);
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
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="px-3.5 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-xs font-medium hover:bg-surface-container"
          >
            Reset Defaults
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container"
          >
            <span className="material-symbols-outlined text-[16px]">publish</span>
            {saving ? 'Publishing...' : 'Save & Publish Brand'}
          </button>
        </div>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 flex flex-col gap-6">
          {/* 1. Identity */}
          <section className="p-6 rounded-xl bg-surface-container-lowest border border-outline-variant flex flex-col gap-4">
            <div>
              <h2 className="font-headline text-lg font-semibold">1. Agency Identity</h2>
              <p className="text-xs text-on-surface-variant">
                Core brand name and tagline inherited across all public pages
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1 text-xs">
                <span className="font-medium">Company Name</span>
                <input
                  type="text"
                  value={draft.companyName}
                  onChange={(e) => setDraft({ ...draft, companyName: e.target.value })}
                  className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2.5 text-sm"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs">
                <span className="font-medium">Company Tagline</span>
                <input
                  type="text"
                  value={draft.tagline}
                  onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
                  className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2.5 text-sm"
                />
              </label>
            </div>
          </section>

          {/* 2. Theme & Color Tokens */}
          <section className="p-6 rounded-xl bg-surface-container-lowest border border-outline-variant flex flex-col gap-4">
            <div>
              <h2 className="font-headline text-lg font-semibold">2. Theme &amp; Color Tokens</h2>
              <p className="text-xs text-on-surface-variant">
                Choose a curated palette preset or customize individual semantic tokens
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {THEME_PRESETS.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => applyPreset(p)}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-outline-variant hover:border-primary text-xs font-medium bg-surface-container-low"
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full"
                    style={{ backgroundColor: p.primary }}
                  />
                  {p.name}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-2">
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
                  <span className="font-medium text-on-surface-variant">{label}</span>
                  <div className="flex items-center gap-2 p-1.5 rounded-lg border border-outline-variant bg-surface-container-low">
                    <input
                      type="color"
                      value={draft[key]}
                      onChange={(e) => {
                        const next = { ...draft, [key]: e.target.value };
                        setDraft(next);
                        applyBrandCssVariables(next);
                      }}
                      className="w-7 h-7 rounded cursor-pointer border-0 bg-transparent"
                    />
                    <input
                      type="text"
                      value={draft[key]}
                      onChange={(e) => {
                        const next = { ...draft, [key]: e.target.value };
                        setDraft(next);
                        applyBrandCssVariables(next);
                      }}
                      className="w-full text-xs font-mono bg-transparent focus:outline-none tabular-nums"
                    />
                  </div>
                </label>
              ))}
            </div>
          </section>

          {/* 3. Contact & Service Locations */}
          <section className="p-6 rounded-xl bg-surface-container-lowest border border-outline-variant flex flex-col gap-4">
            <div>
              <h2 className="font-headline text-lg font-semibold">
                3. Contact, WhatsApp &amp; Service Locations
              </h2>
              <p className="text-xs text-on-surface-variant">
                Powers all Call, WhatsApp CTAs, and footer office details
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1 text-xs">
                <span className="font-medium">Company Phone</span>
                <input
                  type="text"
                  value={draft.phone}
                  onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                  className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2 text-sm tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs">
                <span className="font-medium">WhatsApp Number</span>
                <input
                  type="text"
                  value={draft.whatsapp}
                  onChange={(e) => setDraft({ ...draft, whatsapp: e.target.value })}
                  className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2 text-sm tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs">
                <span className="font-medium">Official Email</span>
                <input
                  type="email"
                  value={draft.email}
                  onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                  className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs">
                <span className="font-medium">Active Service Localities</span>
                <input
                  type="text"
                  value={draft.serviceLocalities}
                  onChange={(e) => setDraft({ ...draft, serviceLocalities: e.target.value })}
                  className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs sm:col-span-2">
                <span className="font-medium">Office Address</span>
                <input
                  type="text"
                  value={draft.officeAddress}
                  onChange={(e) => setDraft({ ...draft, officeAddress: e.target.value })}
                  className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
                />
              </label>
            </div>
          </section>

          {/* 4. Regulatory & Domain */}
          <section className="p-6 rounded-xl bg-surface-container-lowest border border-outline-variant flex flex-col gap-4">
            <h2 className="font-headline text-lg font-semibold">
              4. MahaRERA, Custom Domain &amp; Socials
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1 text-xs">
                <span className="font-medium">MahaRERA Registration</span>
                <input
                  type="text"
                  value={draft.mahareraId}
                  onChange={(e) => setDraft({ ...draft, mahareraId: e.target.value })}
                  className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2 text-sm tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs">
                <span className="font-medium">Website Domain</span>
                <input
                  type="text"
                  value={draft.domain}
                  onChange={(e) => setDraft({ ...draft, domain: e.target.value })}
                  className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs">
                <span className="font-medium">Instagram URL</span>
                <input
                  type="url"
                  value={draft.instagramUrl}
                  onChange={(e) => setDraft({ ...draft, instagramUrl: e.target.value })}
                  className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs">
                <span className="font-medium">LinkedIn URL</span>
                <input
                  type="url"
                  value={draft.linkedinUrl}
                  onChange={(e) => setDraft({ ...draft, linkedinUrl: e.target.value })}
                  className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
                />
              </label>
            </div>
          </section>
        </div>

        {/* Live Preview Column */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 flex flex-col gap-4">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden">
            <div className="px-4 py-2.5 bg-surface-container border-b border-outline-variant text-[11px] font-medium text-on-surface-variant flex items-center justify-between">
              <span>Live Public Site Preview</span>
              <span className="truncate max-w-[140px]">{draft.domain}</span>
            </div>
            <div className="p-4 flex flex-col gap-4" style={{ backgroundColor: draft.surfaceColor }}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span
                    className="w-7 h-7 rounded-md text-white flex items-center justify-center"
                    style={{ backgroundColor: draft.primaryColor }}
                  >
                    <span className="material-symbols-outlined text-[16px]">apartment</span>
                  </span>
                  <span
                    className="font-headline text-sm font-bold"
                    style={{ color: draft.primaryColor }}
                  >
                    {draft.companyName}
                  </span>
                </div>
                <span
                  className="px-2.5 py-1 rounded-md text-[10px] font-medium text-white"
                  style={{ backgroundColor: draft.primaryColor }}
                >
                  WhatsApp
                </span>
              </div>
              <div className="rounded-xl overflow-hidden border border-outline-variant/60 bg-white">
                <div className="aspect-[16/10] bg-surface-container">
                  <SafeImage
                    src={STITCH_IMAGES.propVashi3Bhk}
                    alt="Preview property"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-3">
                  <p
                    className="font-headline text-base font-bold tabular-nums"
                    style={{ color: draft.primaryColor }}
                  >
                    ₹3.45 Cr
                  </p>
                  <p className="text-xs font-semibold text-on-surface">Palm Beach Sea-View 3 BHK</p>
                  <p className="text-[11px] text-on-surface-variant">Sector 14, Vashi</p>
                </div>
              </div>
              <div className="pt-2 border-t border-outline-variant/50 text-[10px] text-on-surface-variant tabular-nums">
                © 2026 {draft.companyName} · MahaRERA: {draft.mahareraId}
              </div>
            </div>
          </div>
          <div className="p-4 rounded-xl bg-secondary-container/40 border border-outline-variant/60 text-xs text-primary flex items-start gap-2">
            <span className="material-symbols-outlined text-[18px] shrink-0">check_circle</span>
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
