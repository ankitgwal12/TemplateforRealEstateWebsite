import React, { useState } from 'react';
import { AdminLayout } from '../../components/AdminLayout';
import { useApp } from '../../context/AppContext';
import { STITCH_IMAGES } from '../../data/seedData';
import { getInitials } from '../../lib/utils';

export const WebsiteContentPage: React.FC = () => {
  const {
    settings,
    saveSettings,
    testimonials,
    createTestimonial,
    updateTestimonialStatus,
    deleteTestimonial,
  } = useApp();

  const [tab, setTab] = useState<'hero' | 'testimonials' | 'seo'>('hero');
  const [draft, setDraft] = useState(settings);
  const [saving, setSaving] = useState(false);

  const [showAdd, setShowAdd] = useState(false);
  const [authorName, setAuthorName] = useState('');
  const [role, setRole] = useState('Verified Buyer');
  const [localityTag, setLocalityTag] = useState('Vashi · 3 BHK');
  const [quote, setQuote] = useState('');

  const handlePublish = async () => {
    setSaving(true);
    try {
      await saveSettings(draft);
    } finally {
      setSaving(false);
    }
  };

  const handleAddTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authorName.trim() || quote.trim().length < 10) return;
    await createTestimonial({
      authorName: authorName.trim(),
      authorInitials: getInitials(authorName),
      role: role.trim(),
      localityTag: localityTag.trim(),
      quote: quote.trim(),
      status: 'Published',
    });
    setShowAdd(false);
    setAuthorName('');
    setQuote('');
  };

  const bgChoices = [
    { label: 'hero_apartment_exterior.jpg', url: STITCH_IMAGES.heroApartment },
    { label: 'prop_vashi_3bhk.jpg', url: STITCH_IMAGES.propVashi3Bhk },
    { label: 'prop_powai_penthouse.jpg', url: STITCH_IMAGES.propPowaiPenthouse },
  ];

  return (
    <AdminLayout
      title="Website Content & Testimonials"
      subtitle="Manage homepage hero copy, section visibility, client stories, and search metadata."
      actions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAdd(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-xs font-medium"
          >
            <span className="material-symbols-outlined text-[16px]">add_comment</span>
            Add Testimonial
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handlePublish()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container"
          >
            <span className="material-symbols-outlined text-[16px]">publish</span>
            {saving ? 'Publishing...' : 'Publish Changes'}
          </button>
        </div>
      }
    >
      <div className="flex items-center gap-2 border-b border-outline-variant">
        {[
          { id: 'hero', label: 'Homepage & Hero' },
          { id: 'testimonials', label: `Client Testimonials (${testimonials.length})` },
          { id: 'seo', label: 'SEO & Meta Tags' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`px-4 py-2.5 text-xs font-medium border-b-2 transition-colors ${
              tab === t.id
                ? 'border-primary text-primary'
                : 'border-transparent text-on-surface-variant'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'hero' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-surface-container-lowest border border-outline-variant rounded-xl p-6 flex flex-col gap-4">
            <h2 className="font-headline text-lg font-semibold">Hero Banner Copy</h2>
            <label className="flex flex-col gap-1 text-xs">
              <span className="font-medium">Hero Headline</span>
              <input
                type="text"
                value={draft.heroHeadline}
                onChange={(e) => setDraft({ ...draft, heroHeadline: e.target.value })}
                className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2.5 text-sm"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs">
              <span className="font-medium">Hero Subtitle</span>
              <textarea
                rows={3}
                value={draft.heroSubtitle}
                onChange={(e) => setDraft({ ...draft, heroSubtitle: e.target.value })}
                className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2.5 text-sm resize-none"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs">
              <span className="font-medium">Primary CTA Text</span>
              <input
                type="text"
                value={draft.heroCtaText}
                onChange={(e) => setDraft({ ...draft, heroCtaText: e.target.value })}
                className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2.5 text-sm"
              />
            </label>
            <div className="flex flex-col gap-2 text-xs">
              <span className="font-medium">Hero Background</span>
              <div className="flex flex-wrap gap-2">
                {bgChoices.map((c) => (
                  <button
                    key={c.label}
                    type="button"
                    onClick={() => setDraft({ ...draft, heroBackgroundUrl: c.url })}
                    className={`px-3 py-2 rounded-lg border text-xs ${
                      draft.heroBackgroundUrl === c.url
                        ? 'border-primary bg-secondary-container/40 text-primary font-medium'
                        : 'border-outline-variant'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant rounded-xl p-6 flex flex-col gap-4">
            <h2 className="font-headline text-lg font-semibold">Homepage Sections</h2>
            <p className="text-xs text-on-surface-variant">
              Enable or hide modules on the public landing page
            </p>
            <div className="flex flex-col divide-y divide-outline-variant/60">
              {(
                [
                  ['categories', 'Property Categories Grid'],
                  ['featured', 'Featured Properties'],
                  ['localities', 'Popular Localities'],
                  ['listProperty', 'List Your Property Form'],
                  ['testimonials', 'Client Stories'],
                ] as const
              ).map(([key, label]) => {
                const enabled = draft.sectionsEnabled[key];
                return (
                  <div key={key} className="py-3 flex items-center justify-between text-sm">
                    <span>{label}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          sectionsEnabled: { ...draft.sectionsEnabled, [key]: !enabled },
                        })
                      }
                      className={`w-11 h-6 rounded-full p-0.5 transition-colors ${
                        enabled ? 'bg-primary' : 'bg-outline-variant'
                      }`}
                    >
                      <span
                        className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                          enabled ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {tab === 'testimonials' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {testimonials.map((t) => (
            <div
              key={t.id}
              className="p-6 rounded-xl bg-surface-container-lowest border border-outline-variant flex flex-col justify-between gap-4"
            >
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-primary">{t.status}</span>
                  <span className="text-on-surface-variant">{t.localityTag}</span>
                </div>
                <p className="text-sm text-on-surface leading-relaxed">“{t.quote}”</p>
              </div>
              <div className="pt-3 border-t border-outline-variant/60 flex items-center justify-between gap-2">
                <div className="text-xs">
                  <p className="font-semibold text-on-surface">{t.authorName}</p>
                  <p className="text-on-surface-variant">{t.role}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      void updateTestimonialStatus(
                        t.id,
                        t.status === 'Published' ? 'Hidden' : 'Published'
                      )
                    }
                    className="px-2.5 py-1 rounded-lg border border-outline-variant text-xs font-medium hover:bg-surface-container"
                  >
                    {t.status === 'Published' ? 'Hide' : 'Publish'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteTestimonial(t.id)}
                    aria-label="Delete testimonial"
                    className="w-7 h-7 rounded-lg hover:bg-error-container/50 text-on-surface-variant hover:text-error flex items-center justify-center"
                  >
                    <span className="material-symbols-outlined text-[16px]">delete</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'seo' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-surface-container-lowest border border-outline-variant rounded-xl p-6 flex flex-col gap-4">
            <h2 className="font-headline text-lg font-semibold">Homepage SEO &amp; OpenGraph</h2>
            <label className="flex flex-col gap-1 text-xs">
              <span className="font-medium">Meta Title (max 60 chars)</span>
              <input
                type="text"
                maxLength={80}
                value={draft.metaTitle}
                onChange={(e) => setDraft({ ...draft, metaTitle: e.target.value })}
                className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2.5 text-sm"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs">
              <span className="font-medium">Meta Description (max 155 chars)</span>
              <textarea
                rows={3}
                maxLength={220}
                value={draft.metaDescription}
                onChange={(e) => setDraft({ ...draft, metaDescription: e.target.value })}
                className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2.5 text-sm resize-none"
              />
            </label>
          </div>
          <div className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant rounded-xl p-6 flex flex-col gap-3">
            <p className="text-xs font-semibold text-on-surface-variant">Google Search Preview</p>
            <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/60 flex flex-col gap-1">
              <p className="text-[11px] text-on-surface-variant">https://{draft.domain}</p>
              <p className="text-base font-medium text-[#1a0dab] leading-snug">{draft.metaTitle}</p>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                {draft.metaDescription}
              </p>
            </div>
          </div>
        </div>
      )}

      {showAdd && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setShowAdd(false)}
        >
          <form
            onSubmit={handleAddTestimonial}
            onClick={(e) => e.stopPropagation()}
            className="max-w-md w-full bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 flex flex-col gap-4"
          >
            <h2 className="font-headline text-lg font-semibold">Add Client Testimonial</h2>
            <input
              type="text"
              required
              placeholder="Client Name (e.g. Dr. Rajesh Iyer)"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="Role"
                className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={localityTag}
                onChange={(e) => setLocalityTag(e.target.value)}
                placeholder="Tag (e.g. Vashi · 3 BHK)"
                className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
              />
            </div>
            <textarea
              rows={4}
              required
              placeholder="Client quote..."
              value={quote}
              onChange={(e) => setQuote(e.target.value)}
              className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2 text-sm resize-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="px-4 py-2 rounded-lg border border-outline-variant text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold"
              >
                Save Testimonial
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminLayout>
  );
};
