import React, { useEffect, useState } from 'react';
import { z } from 'zod';
import { MapPin, Phone, Mail, MessageCircle, Clock, CheckCircle2, ArrowUpRight } from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { SafeImage } from '../../components/SafeImage';
import { useApp } from '../../context/AppContext';
import { LUXURY_IMAGES } from '../../assets/luxuryImages';
import { buildContactWhatsAppMessage, buildWhatsAppUrl } from '../../lib/whatsappHelpers';
import {
  useParallax,
  useStaggeredText,
  useSlowZoomMount,
  useMaskReveal,
  usePanelTransition,
} from '../../hooks/useAnimations';

import {
  ENQUIRY_FIELD_LIMITS,
  isValidPhoneNumber,
  mapCanonicalPropertyPurpose,
  saveLocalEnquirySummary,
  todayIsoDate,
} from '../../lib/enquiryHelpers';

type ContactMode = 'enquiry' | 'list' | 'visit';

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your full name.').max(ENQUIRY_FIELD_LIMITS.name),
  phone: z
    .string()
    .trim()
    .refine(isValidPhoneNumber, 'Please enter a valid 8–15 digit phone or WhatsApp number.'),
  email: z
    .string()
    .trim()
    .max(ENQUIRY_FIELD_LIMITS.email)
    .email('Please enter a valid email address.')
    .or(z.literal(''))
    .optional(),
  locality: z.string().trim().min(2, 'Please select or enter a locality.').max(ENQUIRY_FIELD_LIMITS.locality),
  budget: z.string().trim().max(ENQUIRY_FIELD_LIMITS.budget).optional(),
  message: z.string().trim().max(1000).optional(),
});

export const ContactPage: React.FC = () => {
  const { settings, route, user, submitEnquiry, showToast } = useApp();
  const [mode, setMode] = useState<ContactMode>('enquiry');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [locality, setLocality] = useState('Vashi');
  const [budget, setBudget] = useState('');
  const [propertyType, setPropertyType] = useState('3 BHK Residence');
  const [preferredDate, setPreferredDate] = useState('');
  const [tourFormat, setTourFormat] = useState<'In-Person Office' | 'Video Walkthrough'>(
    'In-Person Office'
  );
  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!user) return;
    if (user.displayName) setName((prev) => prev || user.displayName || '');
    if (user.email) setEmail((prev) => prev || user.email || '');
  }, [user]);
  const bannerParallaxRef = useParallax<HTMLDivElement>(48);
  const bannerZoomRef = useSlowZoomMount<HTMLDivElement>(1.08, 1.25);
  const heroTextRef = useStaggeredText<HTMLDivElement>('.reveal-line', 0.05);
  const modePanelRef = usePanelTransition<HTMLDivElement>(mode, { y: 12, duration: 0.42, blur: 4 });
  const officeMaskRef = useMaskReveal<HTMLDivElement>('right', 0.06);

  useEffect(() => {
    const qs = route.split('?')[1] || '';
    const params = new URLSearchParams(qs);
    const intent = params.get('intent') || params.get('mode');
    if (intent === 'list') setMode('list');
    else if (intent === 'visit' || intent === 'consultation') setMode('visit');
    else setMode('enquiry');
  }, [route]);

  const modeConfig: Record<ContactMode, { label: string; purpose: string; heading: string; desc: string }> = {
    enquiry: {
      label: 'General Enquiry',
      purpose: 'Buy',
      heading: 'Speak with an Advisor',
      desc: 'Whether you are exploring Palm Beach Road sea-views, Powai penthouses, or corporate suites, our desk responds within an hour.',
    },
    list: {
      label: 'List Your Property',
      purpose: 'List Property',
      heading: 'Mandate Your Residence',
      desc: 'Present your home or commercial asset to vetted HNI buyers and corporate tenants with architectural photography and RERA compliance.',
    },
    visit: {
      label: 'Schedule Consultation',
      purpose: 'Private Consultation',
      heading: 'Book a Private Briefing',
      desc: 'Reserve an in-person consultation at our Vashi private office or a live video walkthrough across shortlisted properties.',
    },
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const parsed = contactSchema.safeParse({ name, phone, email, locality, budget, message });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message || 'Please check the form fields.');
      return;
    }

    const resolvedPurpose =
      mode === 'list'
        ? 'List Property'
        : mode === 'visit'
        ? 'Private Consultation'
        : mapCanonicalPropertyPurpose(propertyType);

    const title =
      mode === 'list'
        ? `Owner Mandate: ${propertyType} in ${parsed.data.locality}`
        : mode === 'visit'
        ? `Private Consultation: ${propertyType}`
        : `General Enquiry: ${propertyType}`;

    const details = [
      mode === 'visit' ? `Format: ${tourFormat}.` : '',
      mode === 'visit' && preferredDate ? `Preferred date: ${preferredDate}.` : '',
      parsed.data.message || '',
    ]
      .filter(Boolean)
      .join(' ');

    setSubmitting(true);
    try {
      await submitEnquiry({
        name: parsed.data.name,
        phone: parsed.data.phone,
        email: parsed.data.email || undefined,
        propertyTitle: title,
        propertyCode: mode === 'list' ? 'MANDATE' : mode === 'visit' ? 'BRIEFING' : 'CONTACT',
        locality: parsed.data.locality,
        budget: parsed.data.budget || undefined,
        purpose: resolvedPurpose,
        source: mode === 'list' ? 'Owner' : 'Website',
        message: details,
      });
      saveLocalEnquirySummary({
        title,
        locality: parsed.data.locality,
        purpose: resolvedPurpose,
      });
      setSubmitted(true);
      if (!user) {
        setName('');
        setEmail('');
      }
      setPhone('');
      setBudget('');
      setPreferredDate('');
      setMessage('');
    } catch {
      showToast('Unable to send enquiry right now. Please try WhatsApp instead.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappHref =
    buildWhatsAppUrl(
      settings.whatsapp,
      buildContactWhatsAppMessage({
        companyName: settings.companyName,
        mode,
        propertyType,
        locality,
        budget,
        name,
        phone,
        preferredDate: mode === 'visit' ? preferredDate : undefined,
        tourFormat: mode === 'visit' ? tourFormat : undefined,
        message,
      }),
      '919820011223'
    ) || '#';

  const handleWhatsAppClick = () => {
    if (submitted) return;
    const cleanName = name.trim();
    const cleanPhone = phone.trim();
    if (cleanName.length < 2 || !isValidPhoneNumber(cleanPhone)) return;
    const resolvedPurpose =
      mode === 'list'
        ? 'List Property'
        : mode === 'visit'
        ? 'Private Consultation'
        : mapCanonicalPropertyPurpose(propertyType);
    const title =
      mode === 'list'
        ? `WhatsApp Mandate: ${propertyType} in ${locality.trim() || 'MMR'}`
        : mode === 'visit'
        ? `WhatsApp Consultation: ${propertyType}`
        : `WhatsApp Enquiry: ${propertyType}`;
    const details = [
      mode === 'visit' ? `Format: ${tourFormat}.` : '',
      mode === 'visit' && preferredDate ? `Preferred date: ${preferredDate}.` : '',
      message.trim(),
    ]
      .filter(Boolean)
      .join(' ');
    void submitEnquiry({
      name: cleanName,
      phone: cleanPhone,
      email: email.trim() || undefined,
      propertyTitle: title,
      propertyCode: mode === 'list' ? 'MANDATE' : mode === 'visit' ? 'BRIEFING' : 'WHATSAPP',
      locality: locality.trim() || 'Vashi',
      budget: budget.trim() || undefined,
      purpose: resolvedPurpose,
      source: 'WhatsApp',
      message: details || `Initiated via WhatsApp from Contact page (${mode}).`,
    }).catch(() => {
      // Non-blocking: WhatsApp handoff still proceeds smoothly
    });
    saveLocalEnquirySummary({
      title,
      locality: locality.trim() || 'Vashi',
      purpose: resolvedPurpose,
    });
  };

  return (
    <PublicLayout transparentHero>
      {/* Dusk Architectural Hero Banner */}
      <section className="relative h-[46vh] min-h-[360px] flex items-end overflow-hidden bg-[#171717]">
        <div ref={bannerParallaxRef} className="absolute -inset-y-10 inset-x-0 will-change-transform">
          <div ref={bannerZoomRef} className="w-full h-full">
            <SafeImage
              src={LUXURY_IMAGES.contactDusk}
              alt="Aurelia Estates private office consultation at dusk"
              className="w-full h-full object-cover opacity-70"
            />
          </div>
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-[#171717] via-[#171717]/40 to-black/30" />
        <div
          ref={heroTextRef}
          className="relative z-10 max-w-[1380px] mx-auto w-full px-4 sm:px-6 lg:px-10 pb-12 sm:pb-14"
        >
          <p className="reveal-line text-[11px] uppercase tracking-[0.22em] text-[#B99A68] mb-3">
            Concierge & Private Desk
          </p>
          <h1 className="reveal-line font-display text-3xl sm:text-5xl lg:text-[3.5rem] text-white font-normal tracking-[-0.02em]">
            Contact {settings.companyName}
          </h1>
        </div>
      </section>

      {/* Main Split Section */}
      <section className="py-12 sm:py-20 px-4 sm:px-6 lg:px-10">
        <div className="max-w-[1380px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
          {/* Left: Form Panel */}
          <div className="lg:col-span-7 space-y-8 min-w-0">
            <div className="flex flex-wrap gap-2 border-b border-[#E8E3DA] pb-4">
              {(['enquiry', 'list', 'visit'] as ContactMode[]).map((key) => {
                const active = mode === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setMode(key);
                      setSubmitted(false);
                      setErrorMsg(null);
                    }}
                    className={`px-3.5 sm:px-5 py-2.5 text-[11px] sm:text-xs uppercase tracking-[0.12em] sm:tracking-[0.14em] font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#171717] text-white'
                        : 'text-[#77736D] hover:text-[#171717] hover:bg-white'
                    }`}
                  >
                    {modeConfig[key].label}
                  </button>
                );
              })}
            </div>

            <div ref={modePanelRef} className="space-y-2">
              <h2 className="font-display text-3xl text-[#171717] font-normal">
                {modeConfig[mode].heading}
              </h2>
              <p className="text-sm text-[#77736D] leading-relaxed max-w-xl">
                {modeConfig[mode].desc}
              </p>
            </div>

            {submitted ? (
              <div className="bg-white border border-[#E8E3DA] p-10 text-center space-y-4">
                <CheckCircle2 className="w-11 h-11 text-[#B99A68] mx-auto" />
                <h3 className="font-display text-2xl text-[#171717]">
                  Thank You — Enquiry Logged
                </h3>
                <p className="text-sm text-[#77736D] max-w-md mx-auto leading-relaxed">
                  Your message has been delivered directly to our advisory CRM. A dedicated broker
                  will contact you shortly.
                </p>
                <div className="flex flex-wrap justify-center gap-4 pt-2">
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="bg-[#171717] text-white px-6 py-3 text-xs uppercase tracking-[0.16em] hover:bg-[#B99A68] hover:text-[#171717] transition-colors cursor-pointer"
                  >
                    Send Another Enquiry
                  </button>
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 border border-[#E8E3DA] px-6 py-3 text-xs uppercase tracking-[0.16em] text-[#171717] hover:border-[#171717] transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 text-[#B99A68]" />
                    Continue on WhatsApp
                  </a>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="bg-white border border-[#E8E3DA] p-5 sm:p-8 lg:p-10 space-y-6"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.14em] text-[#77736D] mb-2">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      maxLength={ENQUIRY_FIELD_LIMITS.name}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full bg-[#F7F5F0] border border-[#E8E3DA] px-4 py-3 text-sm text-[#222222] focus:outline-none focus:border-[#B99A68]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.14em] text-[#77736D] mb-2">
                      Mobile / WhatsApp *
                    </label>
                    <input
                      type="tel"
                      maxLength={ENQUIRY_FIELD_LIMITS.phone}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98200 00000"
                      className="w-full bg-[#F7F5F0] border border-[#E8E3DA] px-4 py-3 text-sm text-[#222222] focus:outline-none focus:border-[#B99A68]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.14em] text-[#77736D] mb-2">
                      Email Address
                    </label>
                    <input
                      type="email"
                      maxLength={ENQUIRY_FIELD_LIMITS.email}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full bg-[#F7F5F0] border border-[#E8E3DA] px-4 py-3 text-sm text-[#222222] focus:outline-none focus:border-[#B99A68]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.14em] text-[#77736D] mb-2">
                      Property Type
                    </label>
                    <select
                      value={propertyType}
                      onChange={(e) => setPropertyType(e.target.value)}
                      className="w-full bg-[#F7F5F0] border border-[#E8E3DA] px-4 py-3 text-sm text-[#222222] focus:outline-none focus:border-[#B99A68]"
                    >
                      <option>2 BHK Apartment</option>
                      <option>3 BHK Residence</option>
                      <option>4 BHK Penthouse / Villa</option>
                      <option>Commercial Office Suite</option>
                      <option>Rental / Co-Living</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.14em] text-[#77736D] mb-2">
                      Locality / Micro-Market *
                    </label>
                    <input
                      type="text"
                      maxLength={ENQUIRY_FIELD_LIMITS.locality}
                      value={locality}
                      onChange={(e) => setLocality(e.target.value)}
                      placeholder="e.g. Vashi Sector 14, Powai"
                      className="w-full bg-[#F7F5F0] border border-[#E8E3DA] px-4 py-3 text-sm text-[#222222] focus:outline-none focus:border-[#B99A68]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.14em] text-[#77736D] mb-2">
                      {mode === 'list' ? 'Expected Valuation' : 'Target Budget'}
                    </label>
                    <input
                      type="text"
                      maxLength={ENQUIRY_FIELD_LIMITS.budget}
                      value={budget}
                      onChange={(e) => setBudget(e.target.value)}
                      placeholder={mode === 'list' ? 'e.g. ₹3.50 Cr' : 'e.g. ₹2 Cr – ₹4 Cr'}
                      className="w-full bg-[#F7F5F0] border border-[#E8E3DA] px-4 py-3 text-sm text-[#222222] focus:outline-none focus:border-[#B99A68]"
                    />
                  </div>
                </div>

                {mode === 'visit' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-[11px] uppercase tracking-[0.14em] text-[#77736D] mb-2">
                        Preferred Date
                      </label>
                      <input
                        type="date"
                        min={todayIsoDate()}
                        value={preferredDate}
                        onChange={(e) => setPreferredDate(e.target.value)}
                        className="w-full bg-[#F7F5F0] border border-[#E8E3DA] px-4 py-3 text-sm text-[#222222] focus:outline-none focus:border-[#B99A68]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] uppercase tracking-[0.14em] text-[#77736D] mb-2">
                        Consultation Format
                      </label>
                      <select
                        value={tourFormat}
                        onChange={(e) =>
                          setTourFormat(
                            e.target.value === 'Video Walkthrough'
                              ? 'Video Walkthrough'
                              : 'In-Person Office'
                          )
                        }
                        className="w-full bg-[#F7F5F0] border border-[#E8E3DA] px-4 py-3 text-sm text-[#222222] focus:outline-none focus:border-[#B99A68]"
                      >
                        <option value="In-Person Office">In-Person Office</option>
                        <option value="Video Walkthrough">Video Walkthrough</option>
                      </select>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-[11px] uppercase tracking-[0.14em] text-[#77736D] mb-2">
                    Message & Preferred Timing
                  </label>
                  <textarea
                    rows={4}
                    maxLength={1000}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell us about your timeline, view preferences, parking needs, or society questions..."
                    className="w-full bg-[#F7F5F0] border border-[#E8E3DA] px-4 py-3 text-sm text-[#222222] focus:outline-none focus:border-[#B99A68] resize-none"
                  />
                </div>

                {errorMsg && <p className="text-xs text-red-700">{errorMsg}</p>}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full sm:w-auto bg-[#171717] text-white px-7 py-3.5 text-xs uppercase tracking-[0.16em] font-medium hover:bg-[#B99A68] hover:text-[#171717] transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {submitting
                      ? 'Submitting...'
                      : mode === 'list'
                      ? 'Submit Mandate'
                      : mode === 'visit'
                      ? 'Book Consultation'
                      : 'Send Enquiry'}
                  </button>
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noreferrer"
                    onClick={handleWhatsAppClick}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 border border-[#E8E3DA] px-5 py-3.5 text-xs uppercase tracking-[0.14em] font-medium text-[#171717] hover:border-[#216E4E] hover:text-[#216E4E] transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 text-[#216E4E] shrink-0" />
                    Send via WhatsApp
                  </a>
                </div>
                <p className="text-xs text-[#77736D]">
                  100% confidential · No third-party spam
                </p>
              </form>
            )}
          </div>

          {/* Right: Direct Advisory Channels */}
          <aside className="lg:col-span-5 space-y-6 min-w-0">
            <div ref={officeMaskRef} className="bg-[#171717] text-white p-6 sm:p-8 lg:p-10 space-y-7">
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#B99A68] mb-2">
                  Direct Office Details
                </p>
                <h3 className="font-display text-2xl font-normal">Vashi Private Office</h3>
              </div>

              <div className="space-y-5 text-sm">
                <div className="flex items-start gap-3.5">
                  <MapPin className="w-4 h-4 text-[#B99A68] shrink-0 mt-1" />
                  <p className="text-white/80 leading-relaxed min-w-0">{settings.officeAddress}</p>
                </div>
                <div className="flex items-center gap-3.5">
                  <Phone className="w-4 h-4 text-[#B99A68] shrink-0" />
                  <p className="text-white/80 font-mono text-xs break-words">{settings.phone}</p>
                </div>
                <div className="flex items-center gap-3.5 min-w-0">
                  <Mail className="w-4 h-4 text-[#B99A68] shrink-0" />
                  <p className="text-white/80 break-all min-w-0">{settings.email}</p>
                </div>
                <div className="flex items-center gap-3.5">
                  <Clock className="w-4 h-4 text-[#B99A68] shrink-0" />
                  <p className="text-white/75">Mon – Sun · 9:30 AM to 7:30 PM IST</p>
                </div>
              </div>

              <div className="pt-4 border-t border-white/10">
                <p className="font-mono text-[11px] text-white/50 tracking-wider uppercase mb-4 break-words">
                  MahaRERA Reg · {settings.mahareraId}
                </p>
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noreferrer"
                  onClick={handleWhatsAppClick}
                  className="w-full inline-flex items-center justify-center gap-2 bg-[#B99A68] text-[#171717] py-3.5 px-4 sm:px-6 text-xs uppercase tracking-[0.14em] font-semibold hover:bg-white transition-colors text-center"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>Instant WhatsApp Desk</span>
                  <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                </a>
              </div>
            </div>

            <div className="bg-white border border-[#E8E3DA] p-7 space-y-3">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#B99A68]">
                Service Corridors
              </p>
              <p className="text-sm text-[#77736D] leading-relaxed">
                {settings.serviceLocalities}
              </p>
            </div>
          </aside>
        </div>
      </section>
    </PublicLayout>
  );
};
