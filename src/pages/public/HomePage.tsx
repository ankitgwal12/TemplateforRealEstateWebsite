import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Search,
  ShieldCheck,
  Building2,
  Award,
  Compass,
} from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { PropertyCard } from '../../components/PropertyCard';
import { InteractiveMap } from '../../components/InteractiveMap';
import { SafeImage } from '../../components/SafeImage';
import { ApertureInterlude } from '../../components/ApertureInterlude';
import { HorizontalGallerySection } from '../../components/HorizontalGallerySection';
import { PinnedStorySection } from '../../components/PinnedStorySection';
import { ExpandableCraftSection } from '../../components/ExpandableCraftSection';
import { CinematicHero } from '../../components/CinematicHero';
import { TiltCard, TiltLayer } from '../../components/TiltCard';
import { InteractiveFeatureCard } from '../../components/InteractiveFeatureCard';
import { AnimatedCounter } from '../../components/AnimatedCounter';
import { useApp } from '../../context/AppContext';
import { LUXURY_IMAGES } from '../../assets/luxuryImages';
import { formatWhatsAppUrl } from '../../lib/utils';
import { resolveSectionsEnabled } from '../../lib/heroContent';
import {
  useReveal,
  useStaggeredText,
  useBlurToFocus,
  useKineticRule,
  useBgTransform,
  scrollToTarget,
} from '../../hooks/useAnimations';
import { gsap, useGSAP, usePrefersReducedMotion } from '../../hooks/useScrollAnimation';

const RECENT_SEARCHES_KEY = 'aurelia_recent_searches_v1';

const CATEGORIES = [
  {
    label: 'Luxury Villas',
    purpose: 'buy',
    query: 'Villa',
    count: 'Private estates',
    image: LUXURY_IMAGES.villaExterior,
  },
  {
    label: 'Penthouses',
    purpose: 'buy',
    query: 'Penthouse',
    count: 'Sky residences',
    image: LUXURY_IMAGES.penthouseSkyLounge,
  },
  {
    label: 'Apartments',
    purpose: 'buy',
    query: 'Apartment',
    count: '2, 3 & 4 BHK',
    image: LUXURY_IMAGES.aptLivingSeaView,
  },
  {
    label: 'Independent Houses',
    purpose: 'buy',
    query: '',
    count: 'Gated enclaves',
    image: LUXURY_IMAGES.heroMansion,
  },
  {
    label: 'Residential Plots',
    purpose: 'buy',
    query: '',
    count: 'Investment parcels',
    image: LUXURY_IMAGES.villaCourtyardPlot,
  },
  {
    label: 'Commercial Properties',
    purpose: 'commercial',
    query: '',
    count: 'Grade-A offices',
    image: LUXURY_IMAGES.officeExecutiveSuite,
  },
];

export const HomePage: React.FC = () => {
  const { navigate, publishedProperties, publishedTestimonials, settings } = useApp();

  // Search state
  const [purpose, setPurpose] = useState<'buy' | 'rent' | 'commercial'>('buy');
  const [locality, setLocality] = useState('');
  const [propertyType, setPropertyType] = useState('');
  const [bedrooms, setBedrooms] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  const reducedMotion = usePrefersReducedMotion();

  // Map & Carousel state
  const [mapLocality, setMapLocality] = useState('');
  const [testimonialIdx, setTestimonialIdx] = useState(0);
  const [testimonialDir, setTestimonialDir] = useState<1 | -1>(1);

  // GSAP Scroll animation refs
  const featuredRef = useReveal<HTMLElement>({ staggerSelector: '.lux-card' });
  const categoriesRef = useReveal<HTMLElement>({ staggerSelector: '.cat-tile' });
  const mapRef = useReveal<HTMLElement>({ y: 24 });
  const whyCardsRef = useReveal<HTMLDivElement>({
    staggerSelector: '.why-card',
    y: 26,
    duration: 0.78,
    stagger: 0.09,
  });
  const whyBgRef = useBgTransform<HTMLElement>('#F7F5F0', '#F1EDE5', {
    start: 'top 92%',
    end: 'top 28%',
  });
  const whyTextRef = useStaggeredText<HTMLDivElement>('.reveal-line', 0.04);
  const testimonialSectionRef = useReveal<HTMLElement>({ y: 24, duration: 0.85 });
  const ctaSectionRef = React.useRef<HTMLElement | null>(null);
  const ctaMediaRef = React.useRef<HTMLDivElement | null>(null);
  const ctaVeilRef = React.useRef<HTMLDivElement | null>(null);
  const ctaContentRef = React.useRef<HTMLDivElement | null>(null);
  const ctaRuleRef = React.useRef<HTMLDivElement | null>(null);
  const mapBgRef = useBgTransform<HTMLElement>('#F7F5F0', '#EFECE5', {
    start: 'top 90%',
    end: 'top 35%',
  });
  const testimonialHeadingRef = useBlurToFocus<HTMLParagraphElement>(0.04);
  const featuredHeadingRef = useBlurToFocus<HTMLDivElement>(0.02);
  const featuredRuleRef = useKineticRule<HTMLDivElement>(0.08);
  const catHeadingRef = useBlurToFocus<HTMLDivElement>(0.04);
  const catRuleRef = useKineticRule<HTMLDivElement>(0.08);
  const mapHeadingRef = useBlurToFocus<HTMLDivElement>(0.04);

  useGSAP(
    () => {
      const section = categoriesRef.current;
      if (!section) return;

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const frames = section.querySelectorAll('.cat-mask-frame');
        const imgs = section.querySelectorAll('.cat-mask-img');

        if (frames.length > 0) {
          gsap.fromTo(
            frames,
            { clipPath: 'inset(12% 0% 0% 0%)' },
            {
              clipPath: 'inset(0% 0% 0% 0%)',
              duration: 0.92,
              stagger: 0.085,
              ease: 'power3.out',
              clearProps: 'clipPath',
              scrollTrigger: {
                trigger: section.querySelector('.cat-grid') || section,
                start: 'top 84%',
                once: true,
              },
            }
          );
        }

        if (imgs.length > 0) {
          gsap.fromTo(
            imgs,
            { scale: 1.09 },
            {
              scale: 1,
              duration: 1.15,
              stagger: 0.085,
              ease: 'power3.out',
              clearProps: 'transform',
              scrollTrigger: {
                trigger: section.querySelector('.cat-grid') || section,
                start: 'top 84%',
                once: true,
              },
            }
          );
        }
      });

      return () => mm.revert();
    },
    { scope: categoriesRef }
  );

  useGSAP(
    () => {
      const section = ctaSectionRef.current;
      if (!section) return;

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // Scrubbed backdrop parallax + subtle zoom + veil shift
        if (ctaMediaRef.current) {
          gsap.fromTo(
            ctaMediaRef.current,
            { yPercent: -10, scale: 1.0 },
            {
              yPercent: 10,
              scale: 1.12,
              ease: 'none',
              scrollTrigger: {
                trigger: section,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.55,
              },
            }
          );
        }

        if (ctaVeilRef.current) {
          gsap.fromTo(
            ctaVeilRef.current,
            { opacity: 0.32 },
            {
              opacity: 0.68,
              ease: 'none',
              scrollTrigger: {
                trigger: section,
                start: 'top bottom',
                end: 'center center',
                scrub: 0.5,
              },
            }
          );
        }

        // Cinematic timeline reveal for CTA copy & hairline
        const content = ctaContentRef.current;
        if (content) {
          const tl = gsap.timeline({
            defaults: { ease: 'power3.out' },
            scrollTrigger: {
              trigger: content,
              start: 'top 86%',
              once: true,
            },
          });

          const eyebrow = content.querySelector('[data-cta-eyebrow]');
          const headline = content.querySelector('[data-cta-headline]');
          const body = content.querySelector('[data-cta-body]');
          const actions = content.querySelector('[data-cta-actions]');

          if (eyebrow) {
            tl.fromTo(
              eyebrow,
              { opacity: 0, y: 14 },
              { opacity: 1, y: 0, duration: 0.6, clearProps: 'transform,opacity' },
              0
            );
          }

          if (ctaRuleRef.current) {
            tl.fromTo(
              ctaRuleRef.current,
              { scaleX: 0, transformOrigin: 'center center' },
              { scaleX: 1, duration: 0.72, clearProps: 'transform' },
              0.08
            );
          }

          if (headline) {
            tl.fromTo(
              headline,
              { opacity: 0, y: 28, clipPath: 'inset(0 0 100% 0)' },
              {
                opacity: 1,
                y: 0,
                clipPath: 'inset(0 0 0% 0)',
                duration: 0.9,
                ease: 'power4.out',
                clearProps: 'clipPath,transform,opacity',
              },
              0.14
            );
          }

          if (body) {
            tl.fromTo(
              body,
              { opacity: 0, y: 16, filter: 'blur(4px)' },
              {
                opacity: 1,
                y: 0,
                filter: 'blur(0px)',
                duration: 0.7,
                clearProps: 'filter,transform,opacity',
              },
              0.3
            );
          }

          if (actions) {
            tl.fromTo(
              actions,
              { opacity: 0, y: 16 },
              { opacity: 1, y: 0, duration: 0.68, clearProps: 'transform,opacity' },
              0.42
            );
          }
        }
      });

      return () => mm.revert();
    },
    { scope: ctaSectionRef }
  );

  const featuredProperties = useMemo(() => {
    const feat = publishedProperties.filter((p) => p.isFeatured);
    return (feat.length >= 3 ? feat : publishedProperties).slice(0, 6);
  }, [publishedProperties]);

  const mapProperties = useMemo(() => {
    if (!mapLocality) return publishedProperties;
    return publishedProperties.filter(
      (p) => p.locality.toLowerCase() === mapLocality.toLowerCase()
    );
  }, [publishedProperties, mapLocality]);

  const localityOptions = useMemo(
    () => Array.from(new Set(['Vashi', 'Seawoods', 'Nerul', 'Kharghar', 'Powai', 'Ghansoli', ...publishedProperties.map((p) => p.locality)])),
    [publishedProperties]
  );

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    params.set('purpose', purpose);
    if (locality.trim()) params.set('locality', locality.trim());
    if (propertyType) params.set('category', propertyType);
    if (bedrooms) params.set('bedrooms', bedrooms);
    if (maxPrice) params.set('maxPrice', maxPrice);

    // Save recent search locally for Customer Dashboard
    try {
      const existing = JSON.parse(localStorage.getItem(RECENT_SEARCHES_KEY) || '[]') as {
        label: string;
        path: string;
        date: string;
      }[];
      const labelParts = [
        purpose === 'buy' ? 'Buy' : purpose === 'rent' ? 'Rent' : 'Commercial',
        locality.trim() || 'All Localities',
        bedrooms ? `${bedrooms} BHK` : '',
      ].filter(Boolean);
      const entry = {
        label: labelParts.join(' · '),
        path: `/properties?${params.toString()}`,
        date: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      };
      const next = [entry, ...existing.filter((x) => x.path !== entry.path)].slice(0, 6);
      localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }

    navigate(`/properties?${params.toString()}`);
  };

  const sections = useMemo(
    () => resolveSectionsEnabled(settings.sectionsEnabled),
    [settings.sectionsEnabled]
  );

  const safeTestimonialIdx =
    publishedTestimonials.length > 0 ? testimonialIdx % publishedTestimonials.length : 0;
  const activeTestimonial = publishedTestimonials[safeTestimonialIdx];

  const whatsappLink = formatWhatsAppUrl(
    settings.whatsapp,
    `Hi ${settings.companyName}, I would like to schedule a private consultation.`
  );

  const scrollToSearch = () => {
    scrollToTarget('#search-panel', { offset: -96, duration: 0.95 });
  };

  return (
    <PublicLayout transparentHero>
      {/* SECTION 2: CINEMATIC FULL-SCREEN HERO */}
      <CinematicHero
        heroHeadline={settings.heroHeadline}
        heroSubtitle={settings.heroSubtitle}
        heroCtaText={settings.heroCtaText}
        heroBackgroundUrl={settings.heroBackgroundUrl}
        showListProperty={sections.listProperty}
        onExplore={() => navigate('/properties')}
        onListProperty={() => navigate('/contact?mode=list')}
        onNavigate={navigate}
        onScrollDown={scrollToSearch}
      />

      {/* SECTION 3: ADVANCED PROPERTY SEARCH */}
      <section id="search-panel" className="relative z-20 max-w-[1260px] mx-auto px-4 sm:px-6 lg:px-10 -mt-10">
        <motion.form
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.25 }}
          onSubmit={handleSearch}
          className="bg-white border border-[#E8E3DA] shadow-[0_24px_60px_-20px_rgba(23,23,23,0.12)] p-4 sm:p-6 lg:p-8 flex flex-col gap-6"
        >
          {/* Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E8E3DA] pb-4">
            <div className="flex items-center gap-4 sm:gap-6" role="tablist" aria-label="Search purpose">
              {(
                [
                  { id: 'buy', label: 'Buy' },
                  { id: 'rent', label: 'Rent' },
                  { id: 'commercial', label: 'Commercial' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={purpose === tab.id}
                  onClick={() => setPurpose(tab.id)}
                  className={`relative pb-2 text-sm font-medium tracking-[0.02em] transition-colors ${
                    purpose === tab.id ? 'text-[#171717]' : 'text-[#77736D] hover:text-[#171717]'
                  }`}
                >
                  {tab.label}
                  {purpose === tab.id && (
                    <motion.span
                      layoutId="search-tab-line"
                      className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-[#B99A68]"
                    />
                  )}
                </button>
              ))}
            </div>
            <span className="text-xs text-[#77736D]">
              Showing {publishedProperties.length} verified active mandates
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 items-end">
            <label className="lg:col-span-3 flex flex-col gap-1.5">
              <span className="text-[11px] uppercase tracking-[0.08em] text-[#77736D]">
                Location
              </span>
              <input
                list="luxury-localities"
                type="text"
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                placeholder="Vashi, Seawoods, Powai..."
                className="h-11 px-3.5 bg-[#F7F5F0] border border-[#E8E3DA] rounded-[4px] text-sm text-[#222222] placeholder:text-[#9A938A] focus:outline-none focus:border-[#B99A68]"
              />
              <datalist id="luxury-localities">
                {localityOptions.map((loc) => (
                  <option key={loc} value={loc} />
                ))}
              </datalist>
            </label>

            <label className="lg:col-span-3 flex flex-col gap-1.5">
              <span className="text-[11px] uppercase tracking-[0.08em] text-[#77736D]">
                Property Type
              </span>
              <select
                value={propertyType}
                onChange={(e) => setPropertyType(e.target.value)}
                className="h-11 px-3 bg-[#F7F5F0] border border-[#E8E3DA] rounded-[4px] text-sm text-[#222222] focus:outline-none focus:border-[#B99A68]"
              >
                <option value="">All Property Types</option>
                <option value="Residential Apartment">Apartment</option>
                <option value="Luxury Penthouse">Penthouse</option>
                <option value="Commercial Office">Commercial Office</option>
                <option value="Co-living Studio">Co-living Studio</option>
              </select>
            </label>

            <label className="lg:col-span-2 flex flex-col gap-1.5">
              <span className="text-[11px] uppercase tracking-[0.08em] text-[#77736D]">
                Bedrooms
              </span>
              <select
                value={bedrooms}
                onChange={(e) => setBedrooms(e.target.value)}
                className="h-11 px-3 bg-[#F7F5F0] border border-[#E8E3DA] rounded-[4px] text-sm text-[#222222] focus:outline-none focus:border-[#B99A68]"
              >
                <option value="">Any BHK</option>
                <option value="1">1 BHK+</option>
                <option value="2">2 BHK+</option>
                <option value="3">3 BHK+</option>
                <option value="4">4 BHK+</option>
              </select>
            </label>

            <label className="lg:col-span-2 flex flex-col gap-1.5">
              <span className="text-[11px] uppercase tracking-[0.08em] text-[#77736D]">
                Max Budget
              </span>
              <select
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                className="h-11 px-3 bg-[#F7F5F0] border border-[#E8E3DA] rounded-[4px] text-sm text-[#222222] focus:outline-none focus:border-[#B99A68]"
              >
                <option value="">No Limit</option>
                <option value="100000">Up to ₹1 L/mo</option>
                <option value="25000000">Up to ₹2.5 Cr</option>
                <option value="40000000">Up to ₹4 Cr</option>
                <option value="80000000">Up to ₹8 Cr</option>
              </select>
            </label>

            <button
              type="submit"
              className="lg:col-span-2 h-11 px-5 bg-[#171717] text-white text-xs font-semibold tracking-[0.06em] uppercase rounded-[4px] hover:bg-[#B99A68] hover:text-[#171717] transition-colors inline-flex items-center justify-center gap-2"
            >
              <Search className="w-3.5 h-3.5" />
              Search
            </button>
          </div>
        </motion.form>
      </section>

      {/* SECTION 4: FEATURED PROPERTIES */}
      {sections.featured && (
        <section ref={featuredRef} className="max-w-[1380px] mx-auto px-6 lg:px-10 py-24 lg:py-28 overflow-x-clip">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-14">
            <div ref={featuredHeadingRef} className="max-w-xl">
              <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#B99A68] mb-3">
                Curated Portfolio
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-medium text-[#171717] leading-[1.1] tracking-[-0.02em] text-balance">
                Featured Residences
              </h2>
              <div ref={featuredRuleRef} className="w-16 h-px bg-[#B99A68] mt-5" aria-hidden="true" />
            </div>
            <button
              type="button"
              onClick={() => navigate('/properties')}
              className="self-start sm:self-auto inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-[#171717] border-b border-[#171717] pb-1.5 hover:text-[#B99A68] hover:border-[#B99A68] transition-colors"
            >
              View All Properties
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 lg:gap-8">
            {featuredProperties.map((property) => (
              <div key={property.id} className="lux-card h-full">
                <PropertyCard property={property} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* SEAMLESS APERTURE FILM TRANSITION */}
      <ApertureInterlude />

      {/* PINNED HORIZONTAL SCROLLING GALLERY */}
      <HorizontalGallerySection properties={publishedProperties} />

      {/* SECTION 5: PINNED SCROLL STORYTELLING */}
      <PinnedStorySection />

      {/* EXPANDABLE ARCHITECTURAL CRAFT & ENGINEERING CARDS */}
      <ExpandableCraftSection />

      {/* SECTION 6: PROPERTY CATEGORIES */}
      {sections.categories && (
        <section ref={categoriesRef} className="max-w-[1380px] mx-auto px-6 lg:px-10 py-24 lg:py-28 overflow-x-clip">
          <div ref={catHeadingRef} className="max-w-xl mb-14">
            <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#B99A68] mb-3">
              By Typology
            </p>
            <h2 className="font-display text-3xl sm:text-5xl font-medium text-[#171717] leading-[1.1] tracking-[-0.02em] text-balance">
              Property Categories
            </h2>
            <div ref={catRuleRef} className="w-16 h-px bg-[#B99A68] mt-5" aria-hidden="true" />
          </div>

          <div className="cat-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {CATEGORIES.map((cat) => (
              <div key={cat.label} className="cat-tile">
                <div className="cat-mask-frame">
                  <TiltCard
                    tone="dark"
                    maxTilt={6.5}
                    scaleOnHover={1.02}
                    ariaLabel={`Browse ${cat.label}`}
                    onClick={() => {
                      const params = new URLSearchParams();
                      if (cat.purpose) params.set('purpose', cat.purpose);
                      if (cat.query) params.set('q', cat.query);
                      navigate(`/properties?${params.toString()}`);
                    }}
                    className="relative aspect-[4/3] overflow-hidden group text-left bg-[#171717]"
                  >
                    <div className="cat-mask-img w-full h-full">
                      <SafeImage
                        src={cat.image}
                        alt={cat.label}
                        className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 opacity-90"
                        fallbackLabel={cat.label}
                      />
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent pointer-events-none" />
                    <TiltLayer
                      depth={20}
                      className="absolute bottom-5 left-6 right-6 flex items-end justify-between gap-3 pointer-events-none"
                    >
                      <div>
                        <p className="font-display text-2xl font-medium text-white">{cat.label}</p>
                        <p className="text-xs text-white/75 mt-0.5">{cat.count}</p>
                      </div>
                      <ArrowUpRight className="w-5 h-5 text-[#B99A68] shrink-0 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </TiltLayer>
                  </TiltCard>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* SECTION 7: EXPLORE LOCATIONS (Interactive Map) */}
      {sections.localities && (
        <section ref={mapBgRef} className="bg-[#EFECE5] border-y border-[#E8E3DA] py-24 lg:py-28 overflow-x-clip">
          <div ref={mapRef as React.RefObject<HTMLDivElement>} className="max-w-[1380px] mx-auto px-6 lg:px-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-10">
              <div ref={mapHeadingRef} className="max-w-xl">
                <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#B99A68] mb-3">
                  Geographic Discovery
                </p>
                <h2 className="font-display text-3xl sm:text-5xl font-medium text-[#171717] leading-[1.1] tracking-[-0.02em] text-balance">
                  Explore Prime Enclaves
                </h2>
              </div>
              <p className="text-sm text-[#77736D] max-w-sm">
                Select an enclave or click a price marker to preview curated mandates across the
                Mumbai &amp; Navi Mumbai corridor.
              </p>
            </div>

            <InteractiveMap
              properties={mapProperties.length > 0 ? mapProperties : publishedProperties}
              selectedLocality={mapLocality}
              onSelectLocality={setMapLocality}
            />
          </div>
        </section>
      )}

      {/* SECTION 8: WHY CHOOSE US & STATISTICS */}
      <section ref={whyBgRef} className="bg-[#F7F5F0] overflow-x-clip">
        <div className="max-w-[1380px] mx-auto px-6 lg:px-10 py-24 lg:py-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
            <div ref={whyTextRef} className="lg:col-span-5 flex flex-col gap-5">
              <p className="reveal-line text-xs font-medium tracking-[0.18em] uppercase text-[#B99A68]">
                Why Choose Us
              </p>
              <h2 className="reveal-line font-display text-3xl sm:text-5xl font-medium text-[#171717] leading-[1.1] tracking-[-0.02em] text-balance">
                Built on Due Diligence &amp; Local Stewardship
              </h2>
              <p className="reveal-line text-sm sm:text-base text-[#77736D] leading-[1.75]">
                Buying or leasing a signature property demands clarity beyond glossy renders. Our
                advisors combine neighbourhood insight with strict documentation checks so you move
                forward with conviction.
              </p>
              <p className="reveal-line text-[11px] text-[#77736D] italic">
                Note: Sample figures below are shown for demonstration purposes until replaced with
                audited agency data in Brand Settings.
              </p>
            </div>

            <div ref={whyCardsRef} className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
              {[
                {
                  icon: ShieldCheck,
                  title: 'MahaRERA Verified Checks',
                  desc: 'Every listing undergoes title, occupancy certificate, and carpet-area verification before publication.',
                  stat: { value: 100, prefix: '', suffix: '% Documented' },
                },
                {
                  icon: Compass,
                  title: 'Bespoke Enclave Curation',
                  desc: 'We shortlist only homes matching light exposure, commute patterns, and long-term appreciation.',
                  stat: { value: 8, prefix: '', suffix: ' Prime Localities' },
                },
                {
                  icon: Building2,
                  title: 'Direct Owner Mandates',
                  desc: 'Access exclusive resale and commercial suites with transparent pricing and direct negotiations.',
                  stat: { value: 49, prefix: '₹', suffix: ' Cr+ Active*' },
                },
                {
                  icon: Award,
                  title: 'End-to-End Closing Support',
                  desc: 'From private walkthroughs and EMI structuring to society NOCs and final registration.',
                  stat: { value: 15, prefix: '', suffix: ' Min Response*' },
                },
              ].map((item, idx) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="why-card h-full">
                    <InteractiveFeatureCard
                      icon={<Icon className="w-5 h-5 text-[#B99A68]" aria-hidden="true" />}
                      title={item.title}
                      description={item.desc}
                      float
                      floatOffset={idx * 0.65}
                      metric={
                        <AnimatedCounter
                          value={item.stat.value}
                          prefix={item.stat.prefix}
                          suffix={item.stat.suffix}
                          delay={idx * 0.08}
                          duration={1.25}
                        />
                      }
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 9: TESTIMONIALS CAROUSEL */}
      {sections.testimonials && activeTestimonial && (
        <section
          ref={testimonialSectionRef}
          className="bg-white border-y border-[#E8E3DA] py-24 lg:py-28 overflow-hidden"
        >
          <div className="max-w-4xl mx-auto px-6 lg:px-10 text-center flex flex-col items-center gap-8">
            <p
              ref={testimonialHeadingRef}
              className="text-xs font-medium tracking-[0.18em] uppercase text-[#B99A68]"
            >
              Client Perspectives
            </p>

            <div className="relative w-full min-h-[210px] sm:min-h-[190px] flex items-center justify-center">
              <AnimatePresence mode="wait" custom={testimonialDir} initial={false}>
                <motion.blockquote
                  key={activeTestimonial.id}
                  custom={testimonialDir}
                  variants={{
                    enter: (dir: number) =>
                      reducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, x: dir * 36, filter: 'blur(4px)' },
                    center: { opacity: 1, x: 0, filter: 'blur(0px)' },
                    exit: (dir: number) =>
                      reducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, x: dir * -32, filter: 'blur(3px)' },
                  }}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
                  className="w-full flex flex-col items-center gap-6"
                >
                  <p className="font-display italic text-2xl sm:text-4xl font-normal text-[#171717] leading-[1.35] text-balance">
                    &ldquo;{activeTestimonial.quote}&rdquo;
                  </p>
                  <footer className="flex flex-col items-center gap-1 pt-1">
                    <span className="w-8 h-px bg-[#B99A68]/70 mb-2" aria-hidden="true" />
                    <span className="text-sm font-semibold text-[#171717]">
                      {activeTestimonial.authorName}
                    </span>
                    <span className="text-xs text-[#77736D]">
                      {activeTestimonial.role} · {activeTestimonial.localityTag}
                    </span>
                  </footer>
                </motion.blockquote>
              </AnimatePresence>
            </div>

            {publishedTestimonials.length > 1 && (
              <div className="flex flex-col items-center gap-4 pt-2">
                <div className="flex items-center gap-4">
                  <motion.button
                    type="button"
                    whileHover={reducedMotion ? undefined : { scale: 1.08, x: -2 }}
                    whileTap={reducedMotion ? undefined : { scale: 0.94 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                    onClick={() => {
                      setTestimonialDir(-1);
                      setTestimonialIdx(
                        (i) => (i - 1 + publishedTestimonials.length) % publishedTestimonials.length
                      );
                    }}
                    aria-label="Previous testimonial"
                    className="w-10 h-10 rounded-full border border-[#E8E3DA] flex items-center justify-center text-[#171717] hover:border-[#B99A68] hover:text-[#B99A68] transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </motion.button>
                  <span className="text-xs font-console-mono text-[#77736D] tabular-nums min-w-[54px]">
                    {String(safeTestimonialIdx + 1).padStart(2, '0')} /{' '}
                    {String(publishedTestimonials.length).padStart(2, '0')}
                  </span>
                  <motion.button
                    type="button"
                    whileHover={reducedMotion ? undefined : { scale: 1.08, x: 2 }}
                    whileTap={reducedMotion ? undefined : { scale: 0.94 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                    onClick={() => {
                      setTestimonialDir(1);
                      setTestimonialIdx((i) => (i + 1) % publishedTestimonials.length);
                    }}
                    aria-label="Next testimonial"
                    className="w-10 h-10 rounded-full border border-[#E8E3DA] flex items-center justify-center text-[#171717] hover:border-[#B99A68] hover:text-[#B99A68] transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </motion.button>
                </div>

                <div className="flex items-center gap-2" role="tablist" aria-label="Select testimonial">
                  {publishedTestimonials.map((t, idx) => {
                    const active = idx === safeTestimonialIdx;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        aria-label={`View testimonial ${idx + 1} by ${t.authorName}`}
                        onClick={() => {
                          setTestimonialDir(idx >= safeTestimonialIdx ? 1 : -1);
                          setTestimonialIdx(idx);
                        }}
                        className={`h-[2px] transition-all duration-300 cursor-pointer ${
                          active ? 'w-8 bg-[#B99A68]' : 'w-4 bg-[#E8E3DA] hover:bg-[#B99A68]/50'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* SECTION 10: CINEMATIC CONTACT CTA */}
      <section
        ref={ctaSectionRef}
        className="relative overflow-hidden bg-[#171717] text-white py-28 lg:py-36"
      >
        <div
          ref={ctaMediaRef}
          className="absolute -inset-y-16 inset-x-0 pointer-events-none will-change-transform"
        >
          <img
            src={LUXURY_IMAGES.contactDusk}
            alt="Architectural courtyard at dusk with reflecting pool"
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover opacity-58"
          />
        </div>
        <div
          ref={ctaVeilRef}
          className="absolute inset-0 bg-[#121110] pointer-events-none will-change-[opacity]"
          aria-hidden="true"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#171717]/90 via-[#171717]/40 to-[#171717]/55 pointer-events-none" />

        <div
          ref={ctaContentRef}
          className="relative z-10 max-w-3xl mx-auto px-6 lg:px-10 text-center flex flex-col items-center gap-6"
        >
          <p
            data-cta-eyebrow
            className="text-xs font-medium tracking-[0.2em] uppercase text-[#B99A68]"
          >
            Private Advisory
          </p>
          <div ref={ctaRuleRef} className="w-16 h-px bg-[#B99A68]/75" aria-hidden="true" />
          <h2
            data-cta-headline
            className="font-display text-4xl sm:text-6xl font-medium text-white leading-[1.08] tracking-[-0.02em] text-balance"
          >
            Your Next Chapter Starts Here.
          </h2>
          <p
            data-cta-body
            className="text-sm sm:text-base text-white/80 leading-relaxed max-w-xl"
          >
            Speak discreetly with an advisor, arrange a private residence viewing, or connect on
            WhatsApp for immediate availability.
          </p>
          <div
            data-cta-actions
            className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-center gap-3 sm:gap-4 pt-3 w-full sm:w-auto"
          >
            <motion.button
              type="button"
              whileHover={reducedMotion ? undefined : { y: -2, scale: 1.02 }}
              whileTap={reducedMotion ? undefined : { scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 420, damping: 28 }}
              onClick={() => navigate('/contact')}
              className="group relative overflow-hidden w-full sm:w-auto px-7 py-3.5 bg-[#B99A68] text-[#171717] text-xs font-semibold uppercase tracking-[0.06em] rounded-[4px] cursor-pointer text-center"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/35 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full"
              />
              <span className="relative z-10">Contact an Agent</span>
            </motion.button>
            <motion.button
              type="button"
              whileHover={reducedMotion ? undefined : { y: -2, scale: 1.02 }}
              whileTap={reducedMotion ? undefined : { scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 420, damping: 28 }}
              onClick={() => navigate('/contact?mode=visit')}
              className="group relative overflow-hidden w-full sm:w-auto px-7 py-3.5 border border-white/40 text-white text-xs font-medium uppercase tracking-[0.06em] rounded-[4px] transition-colors hover:border-white cursor-pointer text-center"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 origin-bottom scale-y-0 bg-white transition-transform duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-y-100"
              />
              <span className="relative z-10 transition-colors duration-300 group-hover:text-[#171717]">
                Schedule Consultation
              </span>
            </motion.button>
            <motion.a
              href={whatsappLink}
              target="_blank"
              rel="noreferrer"
              whileHover={reducedMotion ? undefined : { y: -2, scale: 1.02 }}
              whileTap={reducedMotion ? undefined : { scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 420, damping: 28 }}
              className="group relative overflow-hidden w-full sm:w-auto px-7 py-3.5 bg-white/10 backdrop-blur-sm border border-white/25 text-white text-xs font-medium uppercase tracking-[0.06em] rounded-[4px] transition-colors hover:border-white cursor-pointer text-center"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 origin-bottom scale-y-0 bg-white transition-transform duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-y-100"
              />
              <span className="relative z-10 transition-colors duration-300 group-hover:text-[#171717]">
                WhatsApp Enquiry
              </span>
            </motion.a>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};
