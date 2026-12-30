import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AdminLayout } from '../../components/AdminLayout';
import { StatusTag } from '../../components/StatusTag';
import { useApp } from '../../context/AppContext';
import { STITCH_IMAGES } from '../../data/seedData';
import { TESTIMONIAL_STATUS_TONE } from '../../lib/crmTheme';
import { getInitials } from '../../lib/utils';
import { usePanelTransition } from '../../hooks/useAnimations';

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
  const tabPanelRef = usePanelTransition<HTMLDivElement>(tab, {
    y: 10,
    duration: 0.34,
    blur: 1.5,
  });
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
    { label: 'Architectural Pavilion Dusk', url: STITCH_IMAGES.heroApartment },
    { label: 'Sea-View 3 BHK Living', url: STITCH_IMAGES.propVashi3Bhk },
    { label: 'Duplex Sky Penthouse', url: STITCH_IMAGES.propPowaiPenthouse },
  ];

  return (
    <AdminLayout
      title="Website Content & Testimonials"
      subtitle="Manage homepage hero copy, section visibility, client stories, and search metadata."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAdd(true)}
            className="lux-btn-ghost inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[4px] text-xs font-medium whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[16px]">add_comment</span>
            Add Testimonial
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handlePublish()}
            className="lux-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-[4px] text-xs font-medium whitespace-nowrap disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-[16px] text-[#B99A68]">publish</span>
            {saving ? 'Publishing...' : 'Publish Changes'}
          </button>
        </div>
      }
    >
      <div className="flex items-center gap-1 border-b border-[#E8E3DA] overflow-x-auto">
        {(
          [
            { id: 'hero', label: 'Homepage & Hero' },
            { id: 'testimonials', label: `Client Testimonials (${testimonials.length})` },
            { id: 'seo', label: 'SEO & Meta Tags' },
          ] as const
        ).map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`relative px-4 py-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                active ? 'text-[#171717]' : 'text-[#77736D] hover:text-[#171717]'
              }`}
            >
              {t.label}
              {active && (
                <motion.span
                  layoutId="content-tab-underline"
                  transition={{ type: 'spring', stiffness: 440, damping: 36 }}
                  className="absolute bottom-0 inset-x-0 h-[2px] bg-[#B99A68]"
                />
              )}
            </button>
          );
        })}
      </div>

      <div ref={tabPanelRef}>
        {tab === 'hero' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-[#E8E3DA] rounded-[6px] p-4 sm:p-6 flex flex-col gap-4">
              <h2 className="font-display text-lg font-medium text-[#171717]">Hero Banner Copy</h2>
              <label className="flex flex-col gap-1 text-xs">
                <span className="font-medium text-[#57534E]">Hero Headline</span>
                <input
                  type="text"
                  value={draft.heroHeadline}
                  onChange={(e) => setDraft({ ...draft, heroHeadline: e.target.value })}
                  className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2.5 text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs">
                <span className="font-medium text-[#57534E]">Hero Subtitle</span>
                <textarea
                  rows={3}
                  value={draft.heroSubtitle}
                  onChange={(e) => setDraft({ ...draft, heroSubtitle: e.target.value })}
                  className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2.5 text-sm text-[#171717] resize-none focus:outline-none focus:border-[#B99A68]"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs">
                <span className="font-medium text-[#57534E]">Primary CTA Text</span>
                <input
                  type="text"
                  value={draft.heroCtaText}
                  onChange={(e) => setDraft({ ...draft, heroCtaText: e.target.value })}
                  className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2.5 text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
                />
              </label>
              <div className="flex flex-col gap-2 text-xs">
                <span className="font-medium text-[#57534E]">Hero Background</span>
                <div className="flex flex-wrap gap-2">
                  {bgChoices.map((c) => {
                    const active = draft.heroBackgroundUrl === c.url;
                    return (
                      <button
                        key={c.label}
                        type="button"
                        onClick={() => setDraft({ ...draft, heroBackgroundUrl: c.url })}
                        className={`px-3 py-2 rounded-[4px] border text-xs transition-colors ${
                          active
                            ? 'border-[#B99A68] bg-[#F7F1E5] text-[#755928] font-semibold'
                            : 'border-[#E8E3DA] bg-[#FAF8F4] text-[#57534E] hover:border-[#171717]'
                        }`}
                      >
                        {c.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white border border-[#E8E3DA] rounded-[6px] p-4 sm:p-6 flex flex-col gap-4">
              <div>
                <h2 className="font-display text-lg font-medium text-[#171717]">
                  Homepage Sections
                </h2>
                <p className="text-xs text-[#77736D] mt-0.5">
                  Enable or hide modules on the public landing page
                </p>
              </div>
              <div className="flex flex-col divide-y divide-[#EFECE6]">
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
                      <span className="text-[#222222]">{label}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            sectionsEnabled: { ...draft.sectionsEnabled, [key]: !enabled },
                          })
                        }
                        className="w-11 h-6 rounded-full p-0.5 transition-colors"
                        style={{ backgroundColor: enabled ? '#216E4E' : '#D7D2C9' }}
                        aria-label={`Toggle ${label}`}
                      >
                        <span
                          className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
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
                className="lux-card-interactive p-6 rounded-[6px] bg-white border border-[#E8E3DA] flex flex-col justify-between gap-4"
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <StatusTag tone={TESTIMONIAL_STATUS_TONE[t.status]} showDot compact />
                    <span className="text-[#77736D] truncate">{t.localityTag}</span>
                  </div>
                  <p className="text-sm text-[#222222] leading-relaxed font-display">“{t.quote}”</p>
                </div>
                <div className="pt-3 border-t border-[#EFECE6] flex items-center justify-between gap-2">
                  <div className="text-xs">
                    <p className="font-semibold text-[#171717]">{t.authorName}</p>
                    <p className="text-[#77736D]">{t.role}</p>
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
                      className="lux-btn-ghost px-2.5 py-1 rounded-[4px] text-xs font-medium"
                    >
                      {t.status === 'Published' ? 'Hide' : 'Publish'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteTestimonial(t.id)}
                      aria-label="Delete testimonial"
                      className="w-7 h-7 rounded-[4px] hover:bg-[#FAECEC] text-[#77736D] hover:text-[#A62626] flex items-center justify-center transition-colors"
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
            <div className="lg:col-span-7 bg-white border border-[#E8E3DA] rounded-[6px] p-4 sm:p-6 flex flex-col gap-4">
              <h2 className="font-display text-lg font-medium text-[#171717]">
                Homepage SEO &amp; OpenGraph
              </h2>
              <label className="flex flex-col gap-1 text-xs">
                <span className="font-medium text-[#57534E]">Meta Title (max 60 chars)</span>
                <input
                  type="text"
                  maxLength={80}
                  value={draft.metaTitle}
                  onChange={(e) => setDraft({ ...draft, metaTitle: e.target.value })}
                  className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2.5 text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs">
                <span className="font-medium text-[#57534E]">Meta Description (max 155 chars)</span>
                <textarea
                  rows={3}
                  maxLength={220}
                  value={draft.metaDescription}
                  onChange={(e) => setDraft({ ...draft, metaDescription: e.target.value })}
                  className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2.5 text-sm text-[#171717] resize-none focus:outline-none focus:border-[#B99A68]"
                />
              </label>
            </div>
            <div className="lg:col-span-5 bg-white border border-[#E8E3DA] rounded-[6px] p-4 sm:p-6 flex flex-col gap-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#77736D]">
                Google Search Preview
              </p>
              <div className="p-4 rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] flex flex-col gap-1">
                <p className="text-[11px] text-[#77736D]">https://{draft.domain}</p>
                <p className="text-base font-medium text-[#1a0dab] leading-snug">
                  {draft.metaTitle}
                </p>
                <p className="text-xs text-[#57534E] leading-relaxed">{draft.metaDescription}</p>
              </div>
            </div>
          </div>
        )}
      </div>

      <AnimatePresence>
        {showAdd && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
            onClick={() => setShowAdd(false)}
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onSubmit={handleAddTestimonial}
              onClick={(e) => e.stopPropagation()}
              className="max-w-md w-full bg-white border border-[#E8E3DA] rounded-[6px] p-6 flex flex-col gap-4 shadow-2xl"
            >
              <h2 className="font-display text-xl font-medium text-[#171717]">
                Add Client Testimonial
              </h2>
              <input
                type="text"
                required
                placeholder="Client Name (e.g. Dr. Rajesh Iyer)"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2 text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="Role"
                  className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2 text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
                />
                <input
                  type="text"
                  value={localityTag}
                  onChange={(e) => setLocalityTag(e.target.value)}
                  placeholder="Tag (e.g. Vashi · 3 BHK)"
                  className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2 text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
                />
              </div>
              <textarea
                rows={4}
                required
                placeholder="Client quote..."
                value={quote}
                onChange={(e) => setQuote(e.target.value)}
                className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2 text-sm text-[#171717] resize-none focus:outline-none focus:border-[#B99A68]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="lux-btn-ghost px-4 py-2 rounded-[4px] text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="lux-btn-primary px-4 py-2 rounded-[4px] text-xs font-medium"
                >
                  Save Testimonial
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </AdminLayout>
  );
};
