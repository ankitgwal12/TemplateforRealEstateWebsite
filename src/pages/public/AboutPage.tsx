import React, { useEffect, useState } from 'react';
import { z } from 'zod';
import { ArrowUpRight, ShieldCheck, Building2, Compass, CheckCircle2, Phone } from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { SafeImage } from '../../components/SafeImage';
import { TiltCard, TiltLayer } from '../../components/TiltCard';
import { InteractiveFeatureCard } from '../../components/InteractiveFeatureCard';
import { AnimatedCounter } from '../../components/AnimatedCounter';
import { useApp } from '../../context/AppContext';
import { LUXURY_IMAGES } from '../../assets/luxuryImages';
import {
  useReveal,
  useTextReveal,
  useImageReveal,
  useScrollZoom,
  useStaggeredText,
  useBgTransform,
  useKineticRule,
  useMaskReveal,
  useBlurToFocus,
  useParallax,
} from '../../hooks/useAnimations';
import { gsap, useGSAP } from '../../hooks/useScrollAnimation';
import { buildWhatsAppUrl, resolveCallablePhone } from '../../lib/whatsappHelpers';
import {
  EMAIL_REGEX,
  ENQUIRY_FIELD_LIMITS,
  isValidPhoneNumber,
  mapCanonicalPropertyPurpose,
  saveLocalEnquirySummary,
} from '../../lib/enquiryHelpers';

const consultationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Please enter your full name.')
    .max(ENQUIRY_FIELD_LIMITS.name),
  phone: z
    .string()
    .trim()
    .refine(isValidPhoneNumber, 'Please enter a valid 8–15 digit phone or WhatsApp number.'),
  email: z
    .string()
    .trim()
    .max(ENQUIRY_FIELD_LIMITS.email)
    .refine((val) => !val || EMAIL_REGEX.test(val), 'Please enter a valid email address.')
    .optional(),
  budget: z.string().trim().max(ENQUIRY_FIELD_LIMITS.budget).optional(),
  purpose: z.string().min(1),
  locality: z.string().min(1).max(ENQUIRY_FIELD_LIMITS.locality),
  message: z.string().trim().max(800).optional(),
});

export const AboutPage: React.FC = () => {
  const { settings, agents, user, navigate, submitEnquiry, showToast } = useApp();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [budget, setBudget] = useState('');
  const [purpose, setPurpose] = useState('Buy a Residential Property');
  const [locality, setLocality] = useState('Vashi');
  const [message, setMessage] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!user) return;
    if (user.displayName) setName((prev) => prev || user.displayName || '');
    if (user.email) setEmail((prev) => prev || user.email || '');
  }, [user]);

  const heroSectionRef = React.useRef<HTMLElement | null>(null);
  const heroScrollCopyRef = React.useRef<HTMLDivElement | null>(null);
  const heroTitleRef = useTextReveal<HTMLHeadingElement>(0.05);
  const heroImageRef = useImageReveal<HTMLDivElement>(0.12);
  const heroParallaxRef = useParallax<HTMLDivElement>(58);
  const heroZoomRef = useScrollZoom<HTMLDivElement>(1.04, 1.14, { start: 'top top', end: 'bottom top' });
  const heroCopyRef = useStaggeredText<HTMLDivElement>('.reveal-line', 0.08);
  const pillarsRef = useReveal<HTMLDivElement>({ staggerSelector: '.pillar-item', y: 24 });
  const teamRef = useReveal<HTMLDivElement>({ staggerSelector: '.advisor-card', y: 26 });
  const darkBandBgRef = useBgTransform<HTMLElement>('#2A2622', '#171717', {
    start: 'top 90%',
    end: 'top 30%',
  });
  const pillarRuleRef = useKineticRule<HTMLDivElement>(0.06);
  const teamHeadingRef = useBlurToFocus<HTMLDivElement>(0.04);
  const consultMaskRef = useMaskReveal<HTMLDivElement>('right', 0.06);

  useGSAP(
    () => {
      const section = heroSectionRef.current;
      const copy = heroScrollCopyRef.current;
      if (!section || !copy) return;

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          copy,
          { y: 0, opacity: 1 },
          {
            y: -38,
            opacity: 0.35,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top top',
              end: 'bottom top',
              scrub: 0.5,
            },
          }
        );
      });
      return () => mm.revert();
    },
    { scope: heroSectionRef }
  );

  const displayAdvisors =
    agents.length > 0
      ? agents.slice(0, 4).map((a) => ({
          id: a.id,
          initials: a.initials,
          name: a.name,
          role: `${a.role} · ${a.territories}`,
          rera: a.reraId,
          phone: a.phone,
        }))
      : [
          {
            id: 'adv-1',
            initials: 'RK',
            name: 'Rohan Kulkarni',
            role: 'Principal Broker · Vashi, Palm Beach, Powai',
            rera: 'A51700001021',
            phone: settings.whatsapp,
          },
          {
            id: 'adv-2',
            initials: 'MN',
            name: 'Meera Nair',
            role: 'Senior Advisor · Seawoods & Nerul',
            rera: 'A51700002844',
            phone: settings.whatsapp,
          },
          {
            id: 'adv-3',
            initials: 'VJ',
            name: 'Vikram Joshi',
            role: 'Senior Advisor · Kharghar & Commercial',
            rera: 'A51700003190',
            phone: settings.whatsapp,
          },
        ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldError(null);
    const parsed = consultationSchema.safeParse({
      name,
      phone,
      email,
      budget,
      purpose,
      locality,
      message,
    });
    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message || 'Please check your details.');
      return;
    }
    const isListMandate = parsed.data.purpose.toLowerCase().includes('list my property');
    const canonicalPurpose = isListMandate
      ? 'List Property'
      : mapCanonicalPropertyPurpose(parsed.data.purpose);
    const requestTitle = `Consultation: ${parsed.data.purpose}`;

    setSubmitting(true);
    try {
      await submitEnquiry({
        name: parsed.data.name,
        phone: parsed.data.phone,
        email: parsed.data.email || undefined,
        budget: parsed.data.budget || undefined,
        propertyCode: 'CONSULT',
        propertyTitle: requestTitle,
        locality: parsed.data.locality,
        purpose: canonicalPurpose,
        source: isListMandate ? 'Owner' : 'Website',
        message: parsed.data.message || '',
      });
      saveLocalEnquirySummary({
        title: requestTitle,
        locality: parsed.data.locality,
        purpose: canonicalPurpose,
      });
      setSubmitted(true);
      setName(user?.displayName || '');
      setPhone('');
      setEmail(user?.email || '');
      setBudget('');
      setMessage('');
    } catch {
      showToast('Could not submit your request right now. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      {/* Editorial Hero Split */}
      <section ref={heroSectionRef} className="pt-32 pb-20 lg:pt-40 lg:pb-24 px-6 lg:px-10 overflow-x-clip">
        <div className="max-w-[1380px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          <div ref={heroScrollCopyRef} className="lg:col-span-6 will-change-transform">
            <div ref={heroCopyRef} className="space-y-7">
              <p className="reveal-line text-[11px] font-medium uppercase tracking-[0.22em] text-[#B99A68]">
                Our Heritage & Philosophy
              </p>
              <h1
                ref={heroTitleRef}
                className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-normal text-[#171717] tracking-[-0.025em] leading-[1.08]"
              >
                Local Market Mastery. Architectural Discretion.
              </h1>
              <p className="reveal-line text-base text-[#77736D] leading-relaxed max-w-xl">
                Founded in Navi Mumbai, {settings.companyName} brings boutique private-office rigor to
                luxury residential and Grade-A commercial real estate across Vashi, Nerul, Seawoods,
                Kharghar, Powai, and Thane. Every residence is personally inspected, title-checked,
                and MahaRERA-verified before entering our collection.
              </p>
              <div className="reveal-line grid grid-cols-3 gap-3 sm:gap-6 pt-4 border-t border-[#E8E3DA]">
                {[
                  { value: 12, prefix: '', suffix: '+', label: 'Years in MMR' },
                  { value: 850, prefix: '₹', suffix: ' Cr', label: 'Sample Volume' },
                  { value: 100, prefix: '', suffix: '%', label: 'RERA Verified' },
                ].map((stat, idx) => (
                  <div key={stat.label} className="min-w-0">
                    <p className="font-mono text-xl sm:text-3xl font-medium text-[#171717] tabular-nums">
                      <AnimatedCounter
                        value={stat.value}
                        prefix={stat.prefix}
                        suffix={stat.suffix}
                        delay={idx * 0.12}
                        duration={1.3}
                      />
                    </p>
                    <p className="text-xs text-[#77736D] mt-1 tracking-wide">{stat.label}</p>
                  </div>
                ))}
              </div>
              <p className="reveal-line text-[11px] text-[#77736D]/80">
                Note: Track-record figures above represent sample portfolio benchmarks for showcase purposes.
              </p>
              <div className="reveal-line flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => navigate('/properties')}
                  className="inline-flex items-center gap-2 bg-[#171717] text-white px-7 py-3.5 text-xs uppercase tracking-[0.16em] font-medium hover:bg-[#B99A68] hover:text-[#171717] transition-colors cursor-pointer"
                >
                  Explore Portfolio
                  <ArrowUpRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/contact')}
                  className="inline-flex items-center gap-2 border border-[#171717] text-[#171717] px-7 py-3.5 text-xs uppercase tracking-[0.16em] font-medium hover:bg-[#171717] hover:text-white transition-colors cursor-pointer"
                >
                  Arrange Consultation
                </button>
              </div>
            </div>
          </div>

          <div
            ref={heroImageRef}
            className="lg:col-span-6 aspect-[4/5] lg:aspect-[5/6] overflow-hidden bg-[#E8E3DA]"
          >
            <div ref={heroParallaxRef} className="w-full h-full will-change-transform">
              <div ref={heroZoomRef} className="w-full h-full will-change-transform">
                <SafeImage
                  src={LUXURY_IMAGES.storyInterior}
                  alt="Aurelia Estates curated architectural residence"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Three Pillars */}
      <section ref={darkBandBgRef} className="py-24 px-6 lg:px-10 bg-[#171717] text-white overflow-x-clip">
        <div className="max-w-[1380px] mx-auto">
          <div className="relative flex flex-col md:flex-row md:items-end justify-between gap-6 pb-14">
            <div ref={pillarRuleRef} className="absolute inset-x-0 bottom-0 h-px bg-white/15" aria-hidden="true" />
            <div>
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#B99A68] mb-3">
                The Advisory Standard
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-normal tracking-[-0.02em]">
                Built for Discerning Buyers & Owners
              </h2>
            </div>
            <p className="text-sm text-white/65 max-w-md leading-relaxed">
              We replace noisy classifieds with curated shortlists, transparent title scrutiny, and
              senior principal-led negotiation.
            </p>
          </div>

          <div ref={pillarsRef} className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-14">
            {[
              {
                icon: ShieldCheck,
                num: '01',
                title: 'MahaRERA & Title Scrutiny',
                desc: 'Every mandate undergoes society NOC checks, carpet-area reconciliation, and MahaRERA documentation review prior to private showing.',
              },
              {
                icon: Compass,
                num: '02',
                title: 'Micro-Market Intelligence',
                desc: 'Actionable pricing benchmarks by tower, floor band, and waterfront orientation across Navi Mumbai’s Palm Beach belt and Powai.',
              },
              {
                icon: Building2,
                num: '03',
                title: 'Discreet Execution',
                desc: 'From private off-market previews and valuation opinions to home-loan coordination and registered handover, handled by one senior advisor.',
              },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <div key={item.num} className="pillar-item h-full">
                  <InteractiveFeatureCard
                    tone="dark"
                    icon={<Icon className="w-6 h-6 stroke-[1.5]" aria-hidden="true" />}
                    index={item.num}
                    title={item.title}
                    description={item.desc}
                    float
                    floatOffset={idx * 0.7}
                    maxTilt={5.5}
                    className="p-8"
                  />
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Senior Advisory Team */}
      <section className="py-24 px-6 lg:px-10">
        <div className="max-w-[1380px] mx-auto">
          <div ref={teamHeadingRef} className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
            <div>
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#B99A68] mb-3">
                Leadership & Brokers
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-normal text-[#171717] tracking-[-0.02em]">
                Meet the Advisory Desk
              </h2>
            </div>
            <p className="text-sm text-[#77736D] max-w-sm">
              Dedicated territory principals offering private tours seven days a week by appointment.
            </p>
          </div>

          <div ref={teamRef} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {displayAdvisors.map((advisor) => (
              <div key={advisor.id} className="advisor-card h-full">
                <TiltCard
                  tone="light"
                  maxTilt={5.5}
                  scaleOnHover={1.02}
                  className="h-full border border-[#E8E3DA] bg-white p-7 flex flex-col justify-between gap-6"
                >
                  <div className="space-y-4">
                    <TiltLayer depth={22}>
                      <div className="w-14 h-14 bg-[#171717] text-[#B99A68] flex items-center justify-center font-display text-xl">
                        {advisor.initials}
                      </div>
                    </TiltLayer>
                    <TiltLayer depth={14}>
                      <h3 className="font-display text-2xl text-[#171717] font-normal">
                        {advisor.name}
                      </h3>
                      <p className="text-xs text-[#77736D] mt-1 leading-relaxed">{advisor.role}</p>
                    </TiltLayer>
                    <TiltLayer depth={10}>
                      <p className="font-mono text-[11px] text-[#77736D] tracking-wide">
                        MahaRERA · {advisor.rera}
                      </p>
                    </TiltLayer>
                  </div>

                  <TiltLayer depth={16} className="relative z-30">
                    <a
                      href={
                        buildWhatsAppUrl(
                          resolveCallablePhone(advisor.phone, settings.whatsapp),
                          `Hi ${advisor.name}, I would like to discuss properties with ${settings.companyName}.`,
                          '919820011223'
                        ) || '#'
                      }
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-[#171717] hover:text-[#B99A68] transition-colors font-medium pt-3 border-t border-[#E8E3DA] w-full"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      Connect via WhatsApp
                    </a>
                  </TiltLayer>
                </TiltCard>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Private Consultation Form Band */}
      <section className="py-20 px-6 lg:px-10 bg-white border-t border-[#E8E3DA]">
        <div className="max-w-[1380px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 space-y-5">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#B99A68]">
              Private Desk
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-normal text-[#171717] leading-tight">
              Begin a Confidential Conversation
            </h2>
            <p className="text-sm text-[#77736D] leading-relaxed">
              Share your acquisition brief, leasing requirement, or resale mandate. A principal
              advisor will respond within one business hour with curated options.
            </p>
            <div className="pt-4 space-y-2 text-sm text-[#222222]">
              <p className="font-medium">{settings.officeAddress}</p>
              <p className="text-[#77736D] font-mono text-xs">{settings.phone}</p>
              <p className="text-[#77736D] text-xs">{settings.email}</p>
            </div>
          </div>

          <div
            ref={consultMaskRef}
            className="lg:col-span-7 bg-[#F7F5F0] border border-[#E8E3DA] p-5 sm:p-8 lg:p-10"
          >
            {submitted ? (
              <div className="py-10 text-center space-y-4">
                <CheckCircle2 className="w-10 h-10 text-[#B99A68] mx-auto" />
                <h3 className="font-display text-2xl text-[#171717]">
                  Consultation Request Received
                </h3>
                <p className="text-sm text-[#77736D] max-w-md mx-auto">
                  Thank you. Our senior desk has logged your enquiry and will reach out shortly.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="text-xs uppercase tracking-[0.16em] text-[#171717] underline underline-offset-4 hover:text-[#B99A68] cursor-pointer"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.14em] text-[#77736D] mb-2">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={ENQUIRY_FIELD_LIMITS.name}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Aarav Deshmukh"
                      className="w-full bg-white border border-[#E8E3DA] px-4 py-3 text-sm text-[#222222] focus:outline-none focus:border-[#B99A68]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.14em] text-[#77736D] mb-2">
                      Phone / WhatsApp *
                    </label>
                    <input
                      type="tel"
                      required
                      maxLength={ENQUIRY_FIELD_LIMITS.phone}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98200 00000"
                      className="w-full bg-white border border-[#E8E3DA] px-4 py-3 text-sm text-[#222222] focus:outline-none focus:border-[#B99A68]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.14em] text-[#77736D] mb-2">
                      Email (Optional)
                    </label>
                    <input
                      type="email"
                      maxLength={ENQUIRY_FIELD_LIMITS.email}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@domain.com"
                      className="w-full bg-white border border-[#E8E3DA] px-4 py-3 text-sm text-[#222222] focus:outline-none focus:border-[#B99A68]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.14em] text-[#77736D] mb-2">
                      Target Budget (Optional)
                    </label>
                    <input
                      type="text"
                      maxLength={ENQUIRY_FIELD_LIMITS.budget}
                      value={budget}
                      onChange={(e) => setBudget(e.target.value)}
                      placeholder="e.g. ₹2.5 Cr – ₹4 Cr"
                      className="w-full bg-white border border-[#E8E3DA] px-4 py-3 text-sm text-[#222222] focus:outline-none focus:border-[#B99A68]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.14em] text-[#77736D] mb-2">
                      Advisory Need
                    </label>
                    <select
                      value={purpose}
                      onChange={(e) => setPurpose(e.target.value)}
                      className="w-full bg-white border border-[#E8E3DA] px-4 py-3 text-sm text-[#222222] focus:outline-none focus:border-[#B99A68]"
                    >
                      <option>Buy a Residential Property</option>
                      <option>Rent / Lease a Home</option>
                      <option>List My Property for Sale</option>
                      <option>Commercial Office Mandate</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.14em] text-[#77736D] mb-2">
                      Preferred Micro-Market
                    </label>
                    <select
                      value={locality}
                      onChange={(e) => setLocality(e.target.value)}
                      className="w-full bg-white border border-[#E8E3DA] px-4 py-3 text-sm text-[#222222] focus:outline-none focus:border-[#B99A68]"
                    >
                      <option>Vashi</option>
                      <option>Seawoods</option>
                      <option>Nerul</option>
                      <option>Powai</option>
                      <option>Kharghar</option>
                      <option>Thane</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-[0.14em] text-[#77736D] mb-2">
                    Brief & Preferences (Optional)
                  </label>
                  <textarea
                    rows={3}
                    maxLength={800}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share configuration, possession timeline, or specific requirements..."
                    className="w-full bg-white border border-[#E8E3DA] px-4 py-3 text-sm text-[#222222] focus:outline-none focus:border-[#B99A68] resize-none"
                  />
                </div>

                {fieldError && <p className="text-xs text-red-700">{fieldError}</p>}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full sm:w-auto bg-[#171717] text-white px-8 py-3.5 text-xs uppercase tracking-[0.18em] font-medium hover:bg-[#B99A68] hover:text-[#171717] transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Submitting...' : 'Request Private Callback'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};
