import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ExternalLink, Pencil, RotateCcw } from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { StatusTag } from '../../components/StatusTag';
import { useApp } from '../../context/AppContext';
import { HERO_PRESET_URLS, LUXURY_IMAGES } from '../../assets/luxuryImages';
import {
  HERO_BG_PRESETS,
  isValidHeroBackgroundValue,
  normalizeHeroPresetKey,
  resolveHeroBackgroundUrl,
  resolveSectionsEnabled,
  splitHeroHeadlineLines,
} from '../../lib/heroContent';
import { TESTIMONIAL_STATUS_TONE } from '../../lib/crmTheme';
import { getInitials } from '../../lib/utils';
import { usePanelTransition } from '../../hooks/useAnimations';
import type { SiteSettings, TestimonialRecord } from '../../types';

function hydrateDraft(s: SiteSettings): SiteSettings {
  return {
    ...s,
    heroBackgroundUrl: normalizeHeroPresetKey(s.heroBackgroundUrl, HERO_PRESET_URLS),
    sectionsEnabled: resolveSectionsEnabled(s.sectionsEnabled),
  };
}

export const WebsiteContentPage: React.FC = () => {
  const {
    navigate,
    settings,
    saveSettings,
    showToast,
    testimonials,
    createTestimonial,
    updateTestimonial,
    updateTestimonialStatus,
    deleteTestimonial,
  } = useApp();

  const [tab, setTab] = useState<'hero' | 'testimonials' | 'seo'>('hero');
  const tabPanelRef = usePanelTransition<HTMLDivElement>(tab, {
    y: 10,
    duration: 0.34,
    blur: 1.5,
  });

  const [draft, setDraft] = useState<SiteSettings>(() => hydrateDraft(settings));
  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [customBgUrl, setCustomBgUrl] = useState(() => {
    const normalized = normalizeHeroPresetKey(settings.heroBackgroundUrl, HERO_PRESET_URLS);
    return /^https?:\/\//i.test(normalized) ? normalized : '';
  });

  // Sync draft whenever live Supabase settings finish loading (without clobbering unsaved edits).
  useEffect(() => {
    if (isDirty) return;
    const next = hydrateDraft(settings);
    setDraft(next);
    setCustomBgUrl(/^https?:\/\//i.test(next.heroBackgroundUrl) ? next.heroBackgroundUrl : '');
  }, [settings, isDirty]);

  const updateDraft = (patch: Partial<SiteSettings>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
    setIsDirty(true);
  };

  // Testimonial modal (supports both Add and Edit)
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [authorName, setAuthorName] = useState('');
  const [role, setRole] = useState('Verified Buyer');
  const [localityTag, setLocalityTag] = useState('Vashi · 3 BHK');
  const [quote, setQuote] = useState('');
  const [formError, setFormError] = useState('');
  const [savingTestimonial, setSavingTestimonial] = useState(false);

  const openAddModal = () => {
    setEditingId(null);
    setAuthorName('');
    setRole('Verified Buyer');
    setLocalityTag('Vashi · 3 BHK');
    setQuote('');
    setFormError('');
    setShowModal(true);
  };

  const openEditModal = (t: TestimonialRecord) => {
    setEditingId(t.id);
    setAuthorName(t.authorName);
    setRole(t.role);
    setLocalityTag(t.localityTag);
    setQuote(t.quote);
    setFormError('');
    setShowModal(true);
  };

  const resolvedPreviewBg = useMemo(
    () =>
      resolveHeroBackgroundUrl(
        draft.heroBackgroundUrl,
        HERO_PRESET_URLS,
        LUXURY_IMAGES.heroMansion
      ),
    [draft.heroBackgroundUrl]
  );

  const previewHeadlineLines = useMemo(
    () => splitHeroHeadlineLines(draft.heroHeadline),
    [draft.heroHeadline]
  );

  const isCustomBgValid =
    !customBgUrl.trim() || isValidHeroBackgroundValue(customBgUrl.trim());

  const handlePublish = async () => {
    const headline = draft.heroHeadline.trim();
    if (!headline) {
      showToast('Please enter a hero headline before publishing.', 'error');
      return;
    }

    const bgValue = draft.heroBackgroundUrl.trim();
    if (bgValue && !isValidHeroBackgroundValue(bgValue)) {
      showToast('Hero background must be a preset or a valid http/https image URL.', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload: SiteSettings = {
        ...draft,
        heroHeadline: headline,
        heroSubtitle: draft.heroSubtitle.trim(),
        heroCtaText: draft.heroCtaText.trim() || 'Explore Properties',
        heroBackgroundUrl: bgValue || HERO_BG_PRESETS[0].key,
        metaTitle: draft.metaTitle.trim(),
        metaDescription: draft.metaDescription.trim(),
        sectionsEnabled: resolveSectionsEnabled(draft.sectionsEnabled),
      };
      await saveSettings(payload);
      setDraft(payload);
      setIsDirty(false);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    const next = hydrateDraft(settings);
    setDraft(next);
    setCustomBgUrl(/^https?:\/\//i.test(next.heroBackgroundUrl) ? next.heroBackgroundUrl : '');
    setIsDirty(false);
  };

  const handleSaveTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = authorName.trim();
    const cleanRole = role.trim() || 'Verified Buyer';
    const cleanTag = localityTag.trim() || 'Mumbai';
    const cleanQuote = quote.trim();

    if (cleanName.length < 2) {
      setFormError('Client name must be at least 2 characters.');
      return;
    }
    if (cleanQuote.length < 10) {
      setFormError('Client quote must be at least 10 characters.');
      return;
    }
    if (cleanQuote.length > 600) {
      setFormError('Client quote must be 600 characters or fewer.');
      return;
    }

    setFormError('');
    setSavingTestimonial(true);
    try {
      if (editingId) {
        await updateTestimonial(editingId, {
          authorName: cleanName,
          authorInitials: getInitials(cleanName),
          role: cleanRole,
          localityTag: cleanTag,
          quote: cleanQuote,
        });
      } else {
        await createTestimonial({
          authorName: cleanName,
          authorInitials: getInitials(cleanName),
          role: cleanRole,
          localityTag: cleanTag,
          quote: cleanQuote,
          status: 'Published',
        });
      }
      setShowModal(false);
      setEditingId(null);
      setAuthorName('');
      setQuote('');
    } finally {
      setSavingTestimonial(false);
    }
  };

  const sections = resolveSectionsEnabled(draft.sectionsEnabled);

  return (
    <AdminLayout
      title="Website Content & Testimonials"
      subtitle="Manage homepage hero copy, section visibility, client stories, and search metadata."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="lux-btn-ghost inline-flex items-center gap-1.5 px-3 py-2 rounded-[4px] text-xs font-medium whitespace-nowrap cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            View Live Site
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="lux-btn-ghost inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[4px] text-xs font-medium whitespace-nowrap cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">add_comment</span>
            Add Testimonial
          </button>
          {isDirty && (
            <button
              type="button"
              onClick={handleReset}
              className="lux-btn-ghost inline-flex items-center gap-1.5 px-3 py-2 rounded-[4px] text-xs font-medium whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Discard
            </button>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={() => void handlePublish()}
            className="lux-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-[4px] text-xs font-medium whitespace-nowrap disabled:opacity-60 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px] text-[#B99A68]">publish</span>
            {saving ? 'Publishing...' : isDirty ? 'Publish Changes *' : 'Publish Changes'}
          </button>
        </div>
      }
    >
      <div className="flex items-center gap-1 border-b border-[#E8E3DA] overflow-x-auto max-w-full">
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
              className={`relative px-4 py-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
          <div className="flex flex-col gap-6">
            {/* Live Miniature Hero Preview */}
            <div className="relative overflow-hidden rounded-[6px] border border-[#E8E3DA] bg-[#171717] text-white min-h-[210px] sm:min-h-[240px] flex items-end">
              <img
                src={resolvedPreviewBg}
                alt="Hero preview background"
                className="absolute inset-0 w-full h-full object-cover opacity-75"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-[#171717]/95 via-[#171717]/50 to-[#171717]/30"
                aria-hidden="true"
              />
              <div className="relative z-10 w-full p-5 sm:p-7 flex flex-col gap-2.5 max-w-2xl">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-px bg-[#B99A68]" aria-hidden="true" />
                  <span className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#B99A68]">
                    Live Homepage Hero Preview
                  </span>
                </div>
                <h3 className="font-display text-2xl sm:text-3xl font-medium leading-[1.08] tracking-[-0.02em]">
                  {previewHeadlineLines.map((line, i) => (
                    <span key={i} className="block">
                      {line}
                    </span>
                  ))}
                </h3>
                <p className="text-xs sm:text-sm text-white/80 line-clamp-2 max-w-xl">
                  {draft.heroSubtitle || 'Your hero subtitle will appear here.'}
                </p>
                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <span className="inline-flex items-center px-4 py-2 rounded-[4px] bg-[#B99A68] text-[#171717] text-[10px] font-semibold uppercase tracking-[0.07em]">
                    {draft.heroCtaText.trim() || 'Explore Properties'} →
                  </span>
                  {sections.listProperty && (
                    <span className="inline-flex items-center px-4 py-2 rounded-[4px] border border-white/40 text-white text-[10px] font-medium uppercase tracking-[0.07em]">
                      List Your Property ↗
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-white border border-[#E8E3DA] rounded-[6px] p-4 sm:p-6 flex flex-col gap-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-lg font-medium text-[#171717]">
                    Hero Banner Copy
                  </h2>
                  {isDirty && (
                    <span className="text-[11px] font-medium text-[#755928]">
                      Unsaved changes
                    </span>
                  )}
                </div>
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium text-[#57534E]">
                    Hero Headline{' '}
                    <span className="text-[#77736D] font-normal">
                      (use Enter for custom line breaks)
                    </span>
                  </span>
                  <textarea
                    rows={2}
                    value={draft.heroHeadline}
                    onChange={(e) => updateDraft({ heroHeadline: e.target.value })}
                    placeholder="Discover a Place That Feels Like Home."
                    className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2.5 text-sm text-[#171717] resize-none focus:outline-none focus:border-[#B99A68]"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium text-[#57534E]">Hero Subtitle</span>
                  <textarea
                    rows={3}
                    value={draft.heroSubtitle}
                    onChange={(e) => updateDraft({ heroSubtitle: e.target.value })}
                    className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2.5 text-sm text-[#171717] resize-none focus:outline-none focus:border-[#B99A68]"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium text-[#57534E]">Primary CTA Text</span>
                  <input
                    type="text"
                    value={draft.heroCtaText}
                    onChange={(e) => updateDraft({ heroCtaText: e.target.value })}
                    placeholder="Explore Properties"
                    className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2.5 text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
                  />
                </label>

                <div className="flex flex-col gap-2 text-xs">
                  <span className="font-medium text-[#57534E]">Hero Background Preset</span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {HERO_BG_PRESETS.map((preset) => {
                      const active = draft.heroBackgroundUrl === preset.key;
                      return (
                        <button
                          key={preset.key}
                          type="button"
                          onClick={() => {
                            setCustomBgUrl('');
                            updateDraft({ heroBackgroundUrl: preset.key });
                          }}
                          className={`flex items-center gap-2.5 p-2 rounded-[4px] border text-left transition-colors cursor-pointer ${
                            active
                              ? 'border-[#B99A68] bg-[#F7F1E5] text-[#755928] font-semibold'
                              : 'border-[#E8E3DA] bg-[#FAF8F4] text-[#57534E] hover:border-[#171717]'
                          }`}
                        >
                          <img
                            src={HERO_PRESET_URLS[preset.key]}
                            alt={preset.label}
                            className="w-12 h-9 rounded-[3px] object-cover shrink-0 bg-[#171717]"
                          />
                          <span className="text-xs leading-tight">{preset.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium text-[#57534E]">
                    Or Custom Background Image URL{' '}
                    <span className="text-[#77736D] font-normal">(optional https:// URL)</span>
                  </span>
                  <input
                    type="url"
                    value={customBgUrl}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCustomBgUrl(val);
                      updateDraft({
                        heroBackgroundUrl: val.trim() ? val.trim() : HERO_BG_PRESETS[0].key,
                      });
                    }}
                    placeholder="https://images.unsplash.com/..."
                    className={`rounded-[4px] bg-[#FAF8F4] border px-3 py-2.5 text-sm text-[#171717] focus:outline-none ${
                      isCustomBgValid
                        ? 'border-[#E8E3DA] focus:border-[#B99A68]'
                        : 'border-[#A62626] focus:border-[#A62626]'
                    }`}
                  />
                  {!isCustomBgValid && (
                    <span className="text-[11px] text-[#A62626]">
                      Enter a valid image URL starting with https:// or http://.
                    </span>
                  )}
                </label>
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
                      ['featured', 'Featured Residences'],
                      ['localities', 'Explore Prime Enclaves (Map)'],
                      ['listProperty', 'List Your Property CTA (Hero)'],
                      ['testimonials', 'Client Stories Carousel'],
                    ] as const
                  ).map(([key, label]) => {
                    const enabled = sections[key];
                    return (
                      <div key={key} className="py-3 flex items-center justify-between gap-3 text-sm">
                        <span className="text-[#222222]">{label}</span>
                        <button
                          type="button"
                          onClick={() =>
                            updateDraft({
                              sectionsEnabled: { ...sections, [key]: !enabled },
                            })
                          }
                          className="w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 cursor-pointer"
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
                <p className="text-[11px] text-[#77736D] bg-[#FAF8F4] border border-[#E8E3DA] rounded-[4px] p-3 leading-relaxed">
                  Click <strong>Publish Changes</strong> to save Hero copy, background image,
                  section visibility, and SEO metadata live to the homepage.
                </p>
              </div>
            </div>
          </div>
        )}

        {tab === 'testimonials' && (
          testimonials.length === 0 ? (
            <div className="bg-white border border-[#E8E3DA] rounded-[6px] p-8 text-center flex flex-col items-center gap-3">
              <p className="font-display text-lg text-[#171717]">No testimonials yet</p>
              <p className="text-xs text-[#77736D] max-w-sm">
                Add your first client story to display it in the homepage carousel.
              </p>
              <button
                type="button"
                onClick={openAddModal}
                className="lux-btn-primary px-4 py-2 rounded-[4px] text-xs font-medium cursor-pointer"
              >
                Add Testimonial
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {testimonials.map((t) => (
                <div
                  key={t.id}
                  className="lux-card-interactive p-5 sm:p-6 rounded-[6px] bg-white border border-[#E8E3DA] flex flex-col justify-between gap-4"
                >
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <StatusTag tone={TESTIMONIAL_STATUS_TONE[t.status]} showDot compact />
                      <span className="text-[#77736D] truncate">{t.localityTag}</span>
                    </div>
                    <p className="text-sm text-[#222222] leading-relaxed font-display">
                      “{t.quote}”
                    </p>
                  </div>
                  <div className="pt-3 border-t border-[#EFECE6] flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs min-w-0">
                      <p className="font-semibold text-[#171717] truncate">{t.authorName}</p>
                      <p className="text-[#77736D] truncate">{t.role}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(t)}
                        aria-label={`Edit testimonial by ${t.authorName}`}
                        className="w-7 h-7 rounded-[4px] hover:bg-[#FAF8F4] text-[#77736D] hover:text-[#171717] flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void updateTestimonialStatus(
                            t.id,
                            t.status === 'Published' ? 'Hidden' : 'Published'
                          )
                        }
                        className="lux-btn-ghost px-2.5 py-1 rounded-[4px] text-xs font-medium cursor-pointer"
                      >
                        {t.status === 'Published' ? 'Hide' : 'Publish'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteTestimonial(t.id)}
                        aria-label="Delete testimonial"
                        className="w-7 h-7 rounded-[4px] hover:bg-[#FAECEC] text-[#77736D] hover:text-[#A62626] flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[16px]">delete</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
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
                  onChange={(e) => updateDraft({ metaTitle: e.target.value })}
                  className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2.5 text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs">
                <span className="font-medium text-[#57534E]">Meta Description (max 155 chars)</span>
                <textarea
                  rows={3}
                  maxLength={220}
                  value={draft.metaDescription}
                  onChange={(e) => updateDraft({ metaDescription: e.target.value })}
                  className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2.5 text-sm text-[#171717] resize-none focus:outline-none focus:border-[#B99A68]"
                />
              </label>
            </div>
            <div className="lg:col-span-5 bg-white border border-[#E8E3DA] rounded-[6px] p-4 sm:p-6 flex flex-col gap-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#77736D]">
                Google Search Preview
              </p>
              <div className="p-4 rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] flex flex-col gap-1">
                <p className="text-[11px] text-[#77736D] break-all">https://{draft.domain}</p>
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
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
            onClick={() => setShowModal(false)}
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onSubmit={(e) => void handleSaveTestimonial(e)}
              onClick={(e) => e.stopPropagation()}
              className="max-w-md w-full bg-white border border-[#E8E3DA] rounded-[6px] p-5 sm:p-6 flex flex-col gap-4 shadow-2xl"
            >
              <h2 className="font-display text-xl font-medium text-[#171717]">
                {editingId ? 'Edit Client Testimonial' : 'Add Client Testimonial'}
              </h2>
              <input
                type="text"
                required
                placeholder="Client Name (e.g. Dr. Rajesh Iyer)"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2 text-sm text-[#171717] focus:outline-none focus:border-[#B99A68]"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                maxLength={600}
                placeholder="Client quote (at least 10 characters)..."
                value={quote}
                onChange={(e) => {
                  setQuote(e.target.value);
                  if (formError) setFormError('');
                }}
                className="rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2 text-sm text-[#171717] resize-none focus:outline-none focus:border-[#B99A68]"
              />
              {formError && <p className="text-xs text-[#A62626]">{formError}</p>}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="lux-btn-ghost px-4 py-2 rounded-[4px] text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingTestimonial}
                  className="lux-btn-primary px-4 py-2 rounded-[4px] text-xs font-medium disabled:opacity-60 cursor-pointer"
                >
                  {savingTestimonial
                    ? 'Saving...'
                    : editingId
                    ? 'Save Changes'
                    : 'Save Testimonial'}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </AdminLayout>
  );
};
