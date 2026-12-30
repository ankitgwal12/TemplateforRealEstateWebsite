import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, ArrowUpRight, ChevronDown, MapPin } from 'lucide-react';
import { HERO_PRESET_URLS, LUXURY_IMAGES } from '../assets/luxuryImages';
import { resolveHeroBackgroundUrl, splitHeroHeadlineLines } from '../lib/heroContent';
import { GlassCard } from './GlassCard';
import { TiltLayer } from './TiltCard';
import {
  gsap,
  useGSAP,
  usePrefersReducedMotion,
} from '../hooks/useScrollAnimation';

interface HeroSlide {
  id: string;
  index: string;
  eyebrow: string;
  lines: string[];
  subtitle: string;
  image: string;
  alt: string;
  enclaveLabel: string;
  enclaveTitle: string;
  enclaveDetail: string;
  enclavePath: string;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'twilight',
    index: '01',
    eyebrow: 'Private Real Estate Advisory · Mumbai & Navi Mumbai',
    lines: ['Find a Place That', 'Feels Like Home.'],
    subtitle:
      'Discover exceptional properties and explore spaces designed around your lifestyle.',
    image: LUXURY_IMAGES.heroMansion,
    alt: 'Luxury architectural twilight residence with infinity pool',
    enclaveLabel: 'Featured Enclave',
    enclaveTitle: 'Palm Beach Road, Vashi',
    enclaveDetail: 'Sea-facing 3 & 4 BHK residences · From ₹2.15 Cr',
    enclavePath: '/properties?locality=Vashi',
  },
  {
    id: 'horizon',
    index: '02',
    eyebrow: 'Penthouse Collection · Skyline Mandates',
    lines: ['Residences Shaped', 'by Horizon & Light.'],
    subtitle:
      'Curated sky villas offering uninterrupted waterfront views, private terraces, and quiet precision.',
    image: LUXURY_IMAGES.penthousePanorama,
    alt: 'Panoramic luxury penthouse overlooking evening skyline',
    enclaveLabel: 'Sky Residence',
    enclaveTitle: 'Powai Lakefront',
    enclaveDetail: 'Duplex penthouses & corner suites · Private viewings',
    enclavePath: '/properties?locality=Powai',
  },
  {
    id: 'craft',
    index: '03',
    eyebrow: 'Architectural Living · Enduring Materiality',
    lines: ['Quiet Architecture.', 'Lasting Proportion.'],
    subtitle:
      'Timeless interiors composed in natural stone, warm timber, and generous daylight.',
    image: LUXURY_IMAGES.storyInterior,
    alt: 'Refined architectural living interior with warm natural light',
    enclaveLabel: 'Private Portfolio',
    enclaveTitle: 'Seawoods Harbour',
    enclaveDetail: 'Boutique gated estates · Direct advisory access',
    enclavePath: '/properties?locality=Seawoods',
  },
];

const AUTO_ROTATE_MS = 7600;

interface CinematicHeroProps {
  heroHeadline?: string;
  heroSubtitle?: string;
  heroCtaText?: string;
  heroBackgroundUrl?: string;
  showListProperty?: boolean;
  onExplore: () => void;
  onListProperty: () => void;
  onNavigate: (path: string) => void;
  onScrollDown: () => void;
}

/**
 * Apple-inspired cinematic hero exclusively scoped to the landing Hero section.
 *
 * Layer isolation (prevents GSAP vs Motion transform conflicts):
 * - mediaFrameRef    : Mount clip-path aperture reveal + initial settle
 * - mediaScrollRef   : ScrollTrigger scrubbed image zoom + vertical parallax
 * - scrimScrollRef   : ScrollTrigger scrubbed background darkening & warmth shift
 * - contentScrollRef : ScrollTrigger scrubbed foreground parallax & fade
 * - cardScrollRef    : ScrollTrigger scrubbed secondary-depth enclave parallax
 * - scrollCueRef     : ScrollTrigger scrubbed quick fade-out
 * - Motion inner nodes handle chapter crossfades & button micro-interactions
 */
export const CinematicHero: React.FC<CinematicHeroProps> = ({
  heroHeadline,
  heroSubtitle,
  heroCtaText,
  heroBackgroundUrl,
  showListProperty = true,
  onExplore,
  onListProperty,
  onNavigate,
  onScrollDown,
}) => {
  const reducedMotion = usePrefersReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const sectionRef = useRef<HTMLElement | null>(null);
  const mediaFrameRef = useRef<HTMLDivElement | null>(null);
  const mediaScrollRef = useRef<HTMLDivElement | null>(null);
  const scrimScrollRef = useRef<HTMLDivElement | null>(null);
  const warmthLayerRef = useRef<HTMLDivElement | null>(null);
  const introEyebrowRef = useRef<HTMLDivElement | null>(null);
  const introRuleRef = useRef<HTMLSpanElement | null>(null);
  const introHeadlineRef = useRef<HTMLDivElement | null>(null);
  const introSubtitleRef = useRef<HTMLDivElement | null>(null);
  const introCtaRef = useRef<HTMLDivElement | null>(null);
  const introCardRef = useRef<HTMLDivElement | null>(null);
  const introControlsRef = useRef<HTMLDivElement | null>(null);
  const contentScrollRef = useRef<HTMLDivElement | null>(null);
  const cardScrollRef = useRef<HTMLDivElement | null>(null);
  const scrollCueRef = useRef<HTMLButtonElement | null>(null);

  const resolvedBg = useMemo(
    () => resolveHeroBackgroundUrl(heroBackgroundUrl, HERO_PRESET_URLS, LUXURY_IMAGES.heroMansion),
    [heroBackgroundUrl]
  );

  const slides = useMemo<HeroSlide[]>(() => {
    const customLines = heroHeadline?.trim()
      ? splitHeroHeadlineLines(heroHeadline)
      : HERO_SLIDES[0].lines;
    const customSubtitle = heroSubtitle?.trim() || HERO_SLIDES[0].subtitle;
    return [
      {
        ...HERO_SLIDES[0],
        lines: customLines,
        subtitle: customSubtitle,
        image: resolvedBg,
      },
      ...HERO_SLIDES.slice(1),
    ];
  }, [heroHeadline, heroSubtitle, resolvedBg]);

  const primaryCtaLabel = heroCtaText?.trim() || 'Explore Properties';
  const activeSlide = slides[activeIndex % slides.length] || slides[0];
  const slideContentKey = `${activeSlide.id}-${activeIndex === 0 ? `${heroHeadline || ''}-${heroSubtitle || ''}-${resolvedBg}` : ''}`;

  // Ensure edits published from Website Content immediately display on the primary slide.
  useEffect(() => {
    setActiveIndex(0);
  }, [heroHeadline, heroSubtitle, heroCtaText, heroBackgroundUrl]);

  // Calm chapter auto-progression (pauses on hover, reduced motion, or tab hidden).
  useEffect(() => {
    if (reducedMotion || paused) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        setActiveIndex((prev) => (prev + 1) % slides.length);
      }
    }, AUTO_ROTATE_MS);
    return () => window.clearInterval(timer);
  }, [reducedMotion, paused, activeIndex, slides.length]);

  useGSAP(
    () => {
      const section = sectionRef.current;
      if (!section) return;

      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // 1. CINEMATIC PAGE-LOAD TIMELINE (aperture clip-path reveal + staggered typography)
        const intro = gsap.timeline({
          defaults: { ease: 'power3.out' },
        });

        if (mediaFrameRef.current) {
          intro.fromTo(
            mediaFrameRef.current,
            { clipPath: 'inset(6% 4% 6% 4% round 22px)', scale: 1.08, opacity: 0.72 },
            {
              clipPath: 'inset(0% 0% 0% 0% round 0px)',
              scale: 1,
              opacity: 1,
              duration: 1.35,
              ease: 'power4.out',
              clearProps: 'clipPath,transform,opacity',
            },
            0
          );
        }

        if (introRuleRef.current) {
          intro.fromTo(
            introRuleRef.current,
            { scaleX: 0, transformOrigin: 'left center' },
            { scaleX: 1, duration: 0.8, clearProps: 'transform' },
            0.26
          );
        }

        if (introEyebrowRef.current) {
          intro.fromTo(
            introEyebrowRef.current,
            { opacity: 0, y: 14 },
            { opacity: 1, y: 0, duration: 0.7, clearProps: 'transform,opacity' },
            0.3
          );
        }

        const headlineLines = introHeadlineRef.current?.querySelectorAll('[data-hero-line]');
        if (headlineLines && headlineLines.length > 0) {
          intro.fromTo(
            headlineLines,
            { yPercent: 112, opacity: 0, filter: 'blur(4px)' },
            {
              yPercent: 0,
              opacity: 1,
              filter: 'blur(0px)',
              duration: 1.02,
              stagger: 0.11,
              ease: 'power4.out',
              clearProps: 'transform,opacity,filter',
            },
            0.34
          );
        }

        if (introSubtitleRef.current) {
          intro.fromTo(
            introSubtitleRef.current,
            { opacity: 0, y: 20, filter: 'blur(4px)' },
            {
              opacity: 1,
              y: 0,
              filter: 'blur(0px)',
              duration: 0.82,
              clearProps: 'transform,opacity,filter',
            },
            0.62
          );
        }

        if (introCtaRef.current) {
          intro.fromTo(
            introCtaRef.current,
            { opacity: 0, y: 18 },
            { opacity: 1, y: 0, duration: 0.75, clearProps: 'transform,opacity' },
            0.76
          );
        }

        if (introCardRef.current) {
          intro.fromTo(
            introCardRef.current,
            { opacity: 0, y: 28, scale: 0.96 },
            {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: 0.9,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
            },
            0.84
          );
        }

        if (introControlsRef.current) {
          intro.fromTo(
            introControlsRef.current,
            { opacity: 0, y: 12 },
            { opacity: 1, y: 0, duration: 0.65, clearProps: 'transform,opacity' },
            0.94
          );
        }

        // 2. SCROLL-SCRUBBED CINEMATIC TRANSFORMATION (image zoom, parallax, ambient background shift)
        const scrollTl = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: 'top top',
            end: 'bottom top',
            scrub: 0.55,
            invalidateOnRefresh: true,
          },
        });

        if (mediaScrollRef.current) {
          scrollTl.fromTo(
            mediaScrollRef.current,
            { scale: 1.02, yPercent: 0 },
            { scale: 1.18, yPercent: 14, ease: 'none' },
            0
          );
        }

        if (scrimScrollRef.current) {
          scrollTl.fromTo(
            scrimScrollRef.current,
            { opacity: 0 },
            { opacity: 0.72, ease: 'none' },
            0
          );
        }

        if (warmthLayerRef.current) {
          scrollTl.fromTo(
            warmthLayerRef.current,
            { opacity: 0.25, yPercent: 0 },
            { opacity: 0.65, yPercent: -12, ease: 'none' },
            0
          );
        }

        if (contentScrollRef.current) {
          scrollTl.fromTo(
            contentScrollRef.current,
            { y: 0, opacity: 1, scale: 1 },
            { y: -76, opacity: 0.08, scale: 0.97, ease: 'none' },
            0
          );
        }

        if (cardScrollRef.current) {
          scrollTl.fromTo(
            cardScrollRef.current,
            { y: 0, opacity: 1 },
            { y: -44, opacity: 0, ease: 'none' },
            0
          );
        }

        if (scrollCueRef.current) {
          scrollTl.fromTo(
            scrollCueRef.current,
            { y: 0, opacity: 1 },
            { y: 18, opacity: 0, ease: 'none', duration: 0.3 },
            0
          );
        }
      });

      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  return (
    <section
      ref={sectionRef}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative min-h-[92svh] sm:min-h-[96svh] w-full flex flex-col justify-end overflow-hidden bg-[#171717] text-white"
    >
      {/* LAYER 1: Aperture clip-path mount reveal wrapper */}
      <div
        ref={mediaFrameRef}
        className="absolute inset-0 w-full h-full will-change-[clip-path,transform]"
      >
        {/* LAYER 2: Scroll-scrubbed zoom & vertical parallax wrapper */}
        <div
          ref={mediaScrollRef}
          className="absolute inset-0 w-full h-full will-change-transform origin-center"
        >
          <AnimatePresence mode="sync" initial={false}>
            <motion.div
              key={`${activeSlide.id}-${activeSlide.image}`}
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0, scale: 1.05 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 1.02 }}
              transition={{ duration: 1.15, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0 w-full h-full"
            >
              <img
                src={activeSlide.image}
                alt={activeSlide.alt}
                loading="eager"
                decoding="async"
                fetchPriority={activeIndex === 0 ? 'high' : 'auto'}
                className="w-full h-full object-cover"
              />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Base editorial contrast gradient */}
      <div
        className="absolute inset-0 pointer-events-none bg-gradient-to-t from-[#171717]/92 via-[#171717]/38 to-[#171717]/40"
        aria-hidden="true"
      />

      {/* Ambient champagne warmth glow that shifts gently on scroll */}
      <div
        ref={warmthLayerRef}
        className="absolute inset-0 pointer-events-none will-change-[opacity,transform]"
        style={{
          background:
            'radial-gradient(ellipse 68% 48% at 22% 84%, rgba(185, 154, 104, 0.24) 0%, rgba(185, 154, 104, 0) 70%)',
        }}
        aria-hidden="true"
      />

      {/* Scroll-scrubbed transition darkening veil for seamless handoff into the search panel */}
      <div
        ref={scrimScrollRef}
        className="absolute inset-0 pointer-events-none bg-[#121110] opacity-0 will-change-[opacity]"
        aria-hidden="true"
      />

      {/* Subtle architectural vignette framing the bottom seam behind #search-panel */}
      <div
        className="absolute inset-x-0 bottom-0 h-28 pointer-events-none bg-gradient-to-t from-[#171717]/95 via-[#171717]/45 to-transparent"
        aria-hidden="true"
      />

      {/* FOREGROUND HERO CONTENT */}
      <div className="relative z-10 max-w-[1380px] mx-auto w-full px-6 lg:px-10 pt-32 sm:pt-36 pb-20 lg:pb-24 flex flex-col lg:flex-row lg:items-end justify-between gap-10 lg:gap-12">
        {/* Left Column: Typography, Transitions & CTAs (with scroll-scrubbed parallax) */}
        <div
          ref={contentScrollRef}
          className="max-w-3xl flex flex-col gap-5 sm:gap-6 will-change-transform"
        >
          {/* Eyebrow */}
          <div ref={introEyebrowRef} className="flex items-center gap-3">
            <span
              ref={introRuleRef}
              className="w-8 h-px bg-[#B99A68] shrink-0"
              aria-hidden="true"
            />
            <AnimatePresence mode="wait" initial={false}>
              <motion.p
                key={`eyebrow-${activeSlide.id}`}
                initial={reducedMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reducedMotion ? undefined : { opacity: 0, y: -8 }}
                transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                className="text-[11px] sm:text-xs font-medium tracking-[0.2em] uppercase text-[#B99A68]"
              >
                {activeSlide.eyebrow}
              </motion.p>
            </AnimatePresence>
          </div>

          {/* Large Editorial Headline with masked line reveal */}
          <div ref={introHeadlineRef}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.h1
                key={`title-${slideContentKey}`}
                initial={reducedMotion ? false : { opacity: 0, y: 18, filter: 'blur(4px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={reducedMotion ? undefined : { opacity: 0, y: -14, filter: 'blur(3px)' }}
                transition={{ duration: 0.56, ease: [0.22, 1, 0.36, 1] }}
                className="font-display text-4xl sm:text-6xl lg:text-[72px] xl:text-[78px] font-medium leading-[1.04] tracking-[-0.028em] text-white"
              >
                {activeSlide.lines.map((line, i) => (
                  <span key={`${activeSlide.id}-${i}`} className="block overflow-hidden pb-[0.06em]">
                    <span data-hero-line className="block will-change-transform">
                      {line}
                    </span>
                  </span>
                ))}
              </motion.h1>
            </AnimatePresence>
          </div>

          {/* Subtitle with smooth fade & slide transition */}
          <div ref={introSubtitleRef} className="min-h-[3.3em] sm:min-h-[2.8em]">
            <AnimatePresence mode="wait" initial={false}>
              <motion.p
                key={`sub-${slideContentKey}`}
                initial={reducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reducedMotion ? undefined : { opacity: 0, y: -10 }}
                transition={{ duration: 0.48, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
                className="text-base sm:text-lg text-white/82 leading-[1.65] max-w-xl"
              >
                {activeSlide.subtitle}
              </motion.p>
            </AnimatePresence>
          </div>

          {/* Sophisticated CTA Buttons with Motion micro-interactions */}
          <div ref={introCtaRef} className="flex flex-wrap items-center gap-4 pt-1">
            <motion.button
              type="button"
              onClick={onExplore}
              whileHover={reducedMotion ? undefined : { y: -2, scale: 1.015 }}
              whileTap={reducedMotion ? undefined : { scale: 0.985, y: 0 }}
              transition={{ type: 'spring', stiffness: 420, damping: 28 }}
              className="group relative overflow-hidden inline-flex items-center gap-2.5 px-7 py-3.5 bg-[#B99A68] text-[#171717] text-xs font-semibold tracking-[0.07em] uppercase rounded-[4px] shadow-[0_14px_34px_-12px_rgba(185,154,104,0.5)] cursor-pointer"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/35 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full"
              />
              <span className="relative z-10">{primaryCtaLabel}</span>
              <ArrowRight className="relative z-10 w-4 h-4 transition-transform duration-300 ease-out group-hover:translate-x-1" />
            </motion.button>

            {showListProperty && (
              <motion.button
                type="button"
                onClick={onListProperty}
                whileHover={reducedMotion ? undefined : { y: -2, scale: 1.015 }}
                whileTap={reducedMotion ? undefined : { scale: 0.985, y: 0 }}
                transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                className="group relative overflow-hidden inline-flex items-center gap-2.5 px-7 py-3.5 border border-white/40 text-white text-xs font-medium tracking-[0.07em] uppercase rounded-[4px] transition-colors duration-300 hover:border-white cursor-pointer"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 origin-bottom scale-y-0 bg-white transition-transform duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-y-100"
                />
                <span className="relative z-10 transition-colors duration-300 group-hover:text-[#171717]">
                  List Your Property
                </span>
                <ArrowUpRight className="relative z-10 w-3.5 h-3.5 transition-all duration-300 group-hover:text-[#171717] group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </motion.button>
            )}
          </div>

          {/* Minimal Editorial Chapter Selector */}
          <div
            ref={introControlsRef}
            className="flex items-center gap-5 sm:gap-7 pt-3"
            role="tablist"
            aria-label="Featured hero scenes"
          >
            {slides.map((slide, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`View scene ${slide.index}: ${slide.enclaveTitle}`}
                  onClick={() => setActiveIndex(idx)}
                  className="group flex flex-col gap-1.5 text-left focus-visible:outline-2 focus-visible:outline-[#B99A68] rounded-sm cursor-pointer"
                >
                  <span
                    className={`font-console-mono text-[11px] tracking-[0.12em] tabular-nums transition-colors duration-300 ${
                      isActive ? 'text-[#B99A68]' : 'text-white/45 group-hover:text-white/80'
                    }`}
                  >
                    {slide.index}
                  </span>
                  <span className="relative block w-12 sm:w-16 h-[2px] bg-white/18 overflow-hidden">
                    {isActive && (
                      <motion.span
                        key={`progress-${slide.id}-${paused ? 'p' : 'r'}-${reducedMotion ? 'rm' : 'm'}`}
                        initial={{ scaleX: reducedMotion ? 1 : 0 }}
                        animate={{ scaleX: 1 }}
                        transition={
                          reducedMotion || paused
                            ? { duration: 0.25 }
                            : { duration: AUTO_ROTATE_MS / 1000, ease: 'linear' }
                        }
                        className="absolute inset-0 origin-left bg-[#B99A68]"
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Column: Floating Enclave Card with secondary-rate parallax & smooth slide swap */}
        <div
          ref={cardScrollRef}
          className="hidden lg:block max-w-[300px] w-full shrink-0 will-change-transform"
        >
          <div ref={introCardRef}>
            <GlassCard
              variant="dark"
              blur="md"
              float
              maxTilt={8}
              scaleOnHover={1.03}
              ariaLabel={`Explore ${activeSlide.enclaveTitle}`}
              onClick={() => onNavigate(activeSlide.enclavePath)}
              className="group flex flex-col gap-1.5 p-5"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={`card-${activeSlide.id}`}
                  initial={reducedMotion ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reducedMotion ? undefined : { opacity: 0, y: -10 }}
                  transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
                  className="flex flex-col gap-1.5"
                >
                  <TiltLayer depth={16}>
                    <span className="text-[11px] uppercase tracking-[0.14em] text-[#B99A68] flex items-center justify-between gap-2">
                      <span>{activeSlide.enclaveLabel}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </span>
                  </TiltLayer>
                  <TiltLayer depth={22}>
                    <p className="font-display text-lg text-white">{activeSlide.enclaveTitle}</p>
                  </TiltLayer>
                  <TiltLayer depth={12}>
                    <p className="text-xs text-white/70 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#B99A68] shrink-0" />
                      {activeSlide.enclaveDetail}
                    </p>
                  </TiltLayer>
                </motion.div>
              </AnimatePresence>
            </GlassCard>
          </div>
        </div>
      </div>

      {/* Scroll Indicator (fades out cleanly as scroll begins) */}
      <button
        ref={scrollCueRef}
        type="button"
        onClick={onScrollDown}
        aria-label="Scroll to property search"
        className="relative z-10 self-center mb-14 sm:mb-12 flex flex-col items-center gap-1.5 text-white/65 hover:text-[#B99A68] transition-colors will-change-transform cursor-pointer"
      >
        <span className="text-[10px] uppercase tracking-[0.22em]">Scroll</span>
        <motion.span
          animate={reducedMotion ? undefined : { y: [0, 5, 0] }}
          transition={{ duration: 1.9, repeat: Infinity, ease: 'easeInOut' }}
        >
          <ChevronDown className="w-4 h-4" />
        </motion.span>
      </button>
    </section>
  );
};
