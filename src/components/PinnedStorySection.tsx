import React, { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  gsap,
  ScrollTrigger,
  useGSAP,
  prefersReducedMotion,
  usePrefersReducedMotion,
  scrollToTarget,
} from '../hooks/useScrollAnimation';
import { LUXURY_IMAGES } from '../assets/luxuryImages';

const STORY_CHAPTERS = [
  {
    index: '01',
    title: 'Architecture Shaped by Light & Water',
    body: 'Every residence in our portfolio is selected for proportion, natural cross-ventilation, and enduring material craft — travertine stone, smoked oak, and uninterrupted views.',
    caption: 'Double-Height Living Pavilion · Palm Beach Enclave',
    image: LUXURY_IMAGES.storyInterior,
  },
  {
    index: '02',
    title: 'Elevated Sanctuaries Above the Horizon',
    body: 'Private sky terraces, cantilevered plunge pools, and acoustic privacy bring resort calm to Mumbai and Navi Mumbai’s most sought-after residential addresses.',
    caption: 'Cantilevered Sky Terrace · Sunset Exposure',
    image: LUXURY_IMAGES.storyTerrace,
  },
  {
    index: '03',
    title: 'Verified Provenance & Discreet Advisory',
    body: 'Before a listing is presented, our team reviews MahaRERA filings, occupancy certificates, carpet-area documentation, and society transfer norms — protecting every decision.',
    caption: 'Private Courtyard Mandate · Clear Freehold Title',
    image: LUXURY_IMAGES.villaExterior,
  },
];

/**
 * Full-screen pinned scroll storytelling Showcase section.
 * Uses @gsap/react (useGSAP) + ScrollTrigger + gsap.matchMedia to synchronize
 * image clip-path reveals, zoom transformations, progress rail, and chapter text motion.
 * Gracefully degrades to interactive click-switched chapters on mobile or reduced motion.
 */
export const PinnedStorySection: React.FC = () => {
  const { navigate } = useApp();
  const reducedMotion = usePrefersReducedMotion();
  const sectionRef = useRef<HTMLElement | null>(null);
  const headingRef = useRef<HTMLDivElement | null>(null);
  const progressLineRef = useRef<HTMLDivElement | null>(null);
  const imgRefs = useRef<(HTMLImageElement | null)[]>([]);
  const chapterRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const stRef = useRef<ScrollTrigger | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);

  useGSAP(
    () => {
      const section = sectionRef.current;
      if (!section) return;

      const mm = gsap.matchMedia();

      // Gentle entrance reveal for the Showcase heading (desktop & mobile)
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        if (headingRef.current) {
          gsap.fromTo(
            headingRef.current.querySelectorAll('[data-story-head]'),
            { opacity: 0, y: 20, filter: 'blur(4px)' },
            {
              opacity: 1,
              y: 0,
              filter: 'blur(0px)',
              duration: 0.8,
              stagger: 0.08,
              ease: 'power3.out',
              clearProps: 'opacity,transform,filter',
              scrollTrigger: {
                trigger: headingRef.current,
                start: 'top 88%',
                once: true,
              },
            }
          );
        }

        if (frameRef.current) {
          gsap.fromTo(
            frameRef.current,
            { clipPath: 'inset(6% 0% 6% 0% round 10px)', opacity: 0.88 },
            {
              clipPath: 'inset(0% 0% 0% 0% round 0px)',
              opacity: 1,
              duration: 0.95,
              ease: 'power3.out',
              clearProps: 'clipPath,opacity',
              scrollTrigger: {
                trigger: frameRef.current,
                start: 'top 88%',
                once: true,
              },
            }
          );
        }
      });

      // Full-screen pinned scroll choreography on desktop only
      mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
        const count = STORY_CHAPTERS.length;

        const st = ScrollTrigger.create({
          trigger: section,
          start: 'top top',
          end: `+=${count * 820}`,
          pin: true,
          scrub: 0.6,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const p = self.progress;
            if (progressLineRef.current) {
              progressLineRef.current.style.transform = `scaleY(${Math.max(0.06, p)})`;
            }

            const idx = Math.min(count - 1, Math.floor(p * count));
            setActiveIdx((prev) => (prev === idx ? prev : idx));

            // Synchronized image clip-path, crossfade & zoom per chapter
            imgRefs.current.forEach((img, i) => {
              if (!img) return;
              const segStart = i / count;
              const segEnd = (i + 1) / count;
              const local = (p - segStart) / (segEnd - segStart);
              const clamped = Math.min(1, Math.max(0, local));
              const scale = 1.1 - clamped * 0.09;
              const yShift = -clamped * 2.5;

              if (i === 0) {
                img.style.opacity = '1';
                img.style.clipPath = 'inset(0% 0% 0% 0%)';
              } else {
                const enterStart = segStart - 0.06;
                const t = Math.min(1, Math.max(0, (p - enterStart) / 0.16));
                const eased = 1 - Math.pow(1 - t, 3);
                const topInset = ((1 - eased) * 18).toFixed(2);
                img.style.opacity = eased.toFixed(3);
                img.style.clipPath = `inset(${topInset}% 0% 0% 0%)`;
              }

              img.style.transform = `scale(${scale.toFixed(4)}) translate3d(0, ${yShift.toFixed(2)}%, 0)`;
            });

            // Synchronized chapter text lift & emphasis
            chapterRefs.current.forEach((btn, i) => {
              if (!btn) return;
              const center = (i + 0.5) / count;
              const dist = Math.abs(p - center) * count;
              const focus = Math.max(0, Math.min(1, 1 - Math.max(0, dist - 0.32) / 0.48));
              const opacity = 0.42 + focus * 0.58;
              const shiftX = focus * 8;
              const shiftY = (1 - focus) * 4;
              btn.style.opacity = opacity.toFixed(3);
              btn.style.transform = `translate3d(${shiftX.toFixed(2)}px, ${shiftY.toFixed(2)}px, 0)`;
            });
          },
        });
        stRef.current = st;

        return () => {
          st.kill();
          stRef.current = null;
          imgRefs.current.forEach((img) => {
            if (!img) return;
            img.style.opacity = '';
            img.style.transform = '';
            img.style.clipPath = '';
          });
          chapterRefs.current.forEach((btn) => {
            if (!btn) return;
            btn.style.opacity = '';
            btn.style.transform = '';
          });
          if (progressLineRef.current) {
            progressLineRef.current.style.transform = 'scaleY(0.1)';
          }
        };
      });

      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  const jumpToChapter = (idx: number) => {
    setActiveIdx(idx);
    const st = stRef.current;
    if (st && window.innerWidth >= 1024 && !prefersReducedMotion()) {
      const targetProgress = (idx + 0.22) / STORY_CHAPTERS.length;
      const targetY = st.start + (st.end - st.start) * targetProgress;
      scrollToTarget(targetY, { duration: 0.9 });
    }
  };

  return (
    <section
      ref={sectionRef}
      className="bg-[#171717] text-[#F7F5F0] min-h-[auto] lg:min-h-screen flex items-center py-24 lg:py-16 overflow-hidden"
    >
      <div className="max-w-[1380px] mx-auto w-full px-6 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
        {/* Left: Scrubbed Zooming & Clip-Revealed Visual Frame */}
        <div className="lg:col-span-6">
          <div
            ref={frameRef}
            className="relative aspect-[4/5] w-full max-h-[74vh] overflow-hidden bg-[#222222]"
          >
            {STORY_CHAPTERS.map((chapter, idx) => (
              <img
                key={chapter.index}
                ref={(el) => {
                  imgRefs.current[idx] = el;
                }}
                src={chapter.image}
                alt={chapter.title}
                loading="lazy"
                decoding="async"
                className="absolute inset-0 w-full h-full object-cover will-change-[transform,opacity,clip-path] transition-opacity duration-500 lg:transition-none"
                style={{
                  opacity: idx === activeIdx ? 1 : 0,
                  zIndex: idx + 1,
                }}
              />
            ))}
            <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/82 via-black/32 to-transparent z-10 pointer-events-none" />
            <div className="absolute bottom-5 left-6 right-6 z-20 flex items-center justify-between gap-4">
              <AnimatePresence mode="wait" initial={false}>
                <motion.p
                  key={`cap-${activeIdx}`}
                  initial={reducedMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reducedMotion ? undefined : { opacity: 0, y: -6 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className="text-xs text-white/92 tracking-[0.04em]"
                >
                  {STORY_CHAPTERS[activeIdx].caption}
                </motion.p>
              </AnimatePresence>
              <span className="font-console-mono text-[11px] text-[#B99A68] shrink-0 tabular-nums">
                {String(activeIdx + 1).padStart(2, '0')} /{' '}
                {String(STORY_CHAPTERS.length).padStart(2, '0')}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Narrative Chapters with Synchronized Vertical Scroll Progress Rail */}
        <div className="lg:col-span-6 flex flex-col gap-9">
          <div ref={headingRef}>
            <p
              data-story-head
              className="text-xs font-medium tracking-[0.18em] uppercase text-[#B99A68] mb-3"
            >
              The Collection Philosophy
            </p>
            <h2
              data-story-head
              className="font-display text-3xl sm:text-5xl font-medium text-white leading-[1.08] tracking-[-0.02em] text-balance"
            >
              Spaces Chosen With Quiet Restraint
            </h2>
          </div>

          <div className="relative pl-6">
            {/* Background hairline track */}
            <div
              aria-hidden="true"
              className="hidden lg:block absolute left-0 top-2 bottom-2 w-[2px] bg-white/12 overflow-hidden"
            >
              <div
                ref={progressLineRef}
                className="w-full h-full bg-[#B99A68] origin-top will-change-transform"
                style={{ transform: 'scaleY(0.1)' }}
              />
            </div>

            <div className="flex flex-col divide-y divide-white/12">
              {STORY_CHAPTERS.map((chapter, idx) => {
                const active = idx === activeIdx;
                return (
                  <button
                    key={chapter.index}
                    ref={(el) => {
                      chapterRefs.current[idx] = el;
                    }}
                    type="button"
                    onClick={() => jumpToChapter(idx)}
                    className={`text-left py-6 transition-colors duration-300 lg:will-change-[transform,opacity] cursor-pointer ${
                      active ? 'text-white' : 'text-white/55 hover:text-white/85'
                    }`}
                  >
                    <div className="flex items-baseline gap-4">
                      <span
                        className={`font-console-mono text-xs tabular-nums transition-colors ${
                          active ? 'text-[#B99A68]' : 'text-white/40'
                        }`}
                      >
                        {chapter.index}.
                      </span>
                      <div className="flex-1">
                        <h3 className="font-display text-2xl font-medium leading-snug">
                          {chapter.title}
                        </h3>
                        <p className="text-sm leading-[1.7] mt-2 text-[#C7C2B9] max-w-lg">
                          {chapter.body}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/about')}
            className="group self-start inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-[#B99A68] border-b border-[#B99A68] pb-1.5 hover:text-white hover:border-white transition-colors cursor-pointer"
          >
            Read Our Advisory Approach
            <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-1" />
          </button>
        </div>
      </div>
    </section>
  );
};
