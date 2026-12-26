import React, { useRef } from 'react';
import { gsap, useGSAP } from '../hooks/useScrollAnimation';
import { LUXURY_IMAGES } from '../assets/luxuryImages';

/**
 * Full-bleed scroll-scrubbed aperture film transition band bridging the light
 * portfolio sections (#F7F5F0) seamlessly into the dark 3D Architectural Studio (#0b0b0d).
 *
 * Coordinated GSAP ScrollTrigger timeline:
 * - Outer band background color transforms smoothly #F7F5F0 -> #0b0b0d
 * - Frame expands via clip-path aperture inset(12% 7% 12% 7% round 20px) -> full-bleed
 * - Inner skyline image scrubs zoom (1.18 -> 1.02) + vertical parallax
 * - Typography enters staggered with blur-to-focus lift & subtle depth drift
 */
export const ApertureInterlude: React.FC = () => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const mediaRef = useRef<HTMLDivElement | null>(null);
  const textWrapRef = useRef<HTMLDivElement | null>(null);
  const ruleRef = useRef<HTMLDivElement | null>(null);

  useGSAP(
    () => {
      const section = sectionRef.current;
      const frame = frameRef.current;
      const media = mediaRef.current;
      const textWrap = textWrapRef.current;
      if (!section || !frame || !media || !textWrap) return;

      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // 1. Scrubbed aperture expansion + background color transformation + image zoom/parallax
        const scrubTl = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: 'top 95%',
            end: 'bottom 25%',
            scrub: 0.65,
            invalidateOnRefresh: true,
          },
        });

        scrubTl
          .fromTo(
            section,
            { backgroundColor: '#F7F5F0' },
            { backgroundColor: '#0b0b0d', ease: 'none', duration: 0.65 },
            0.25
          )
          .fromTo(
            frame,
            { clipPath: 'inset(12% 7% 12% 7% round 20px)', scale: 0.96 },
            {
              clipPath: 'inset(0% 0% 0% 0% round 0px)',
              scale: 1,
              ease: 'none',
              duration: 0.62,
            },
            0
          )
          .fromTo(
            media,
            { yPercent: -9, scale: 1.18 },
            { yPercent: 9, scale: 1.02, ease: 'none', duration: 1 },
            0
          )
          .fromTo(
            textWrap,
            { y: 24 },
            { y: -26, ease: 'none', duration: 1 },
            0
          );

        // 2. Crisp staggered blur-to-focus typography entrance synchronized with the aperture
        const lines = textWrap.querySelectorAll('[data-aperture-line]');
        const introTl = gsap.timeline({
          defaults: { ease: 'power3.out' },
          scrollTrigger: {
            trigger: section,
            start: 'top 68%',
            once: true,
          },
        });

        if (ruleRef.current) {
          introTl.fromTo(
            ruleRef.current,
            { scaleX: 0, transformOrigin: 'center center', opacity: 0.3 },
            { scaleX: 1, opacity: 1, duration: 0.72, clearProps: 'transform,opacity' },
            0.06
          );
        }

        if (lines.length > 0) {
          introTl.fromTo(
            lines,
            { opacity: 0, y: 22, filter: 'blur(5px)' },
            {
              opacity: 1,
              y: 0,
              filter: 'blur(0px)',
              duration: 0.85,
              stagger: 0.09,
              clearProps: 'filter,transform,opacity',
            },
            0.12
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
      className="relative bg-[#F7F5F0] overflow-x-clip overflow-y-hidden"
    >
      <div
        ref={frameRef}
        className="relative w-full h-[64vh] min-h-[420px] max-h-[680px] overflow-hidden bg-[#101012] will-change-[clip-path,transform] flex items-center justify-center"
      >
        <div
          ref={mediaRef}
          className="absolute -inset-y-16 inset-x-0 will-change-transform pointer-events-none"
        >
          <img
            src={LUXURY_IMAGES.penthousePanorama}
            alt="Panoramic twilight skyline penthouse interior"
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover opacity-78"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-b from-[#101012]/48 via-[#101012]/32 to-[#0b0b0d]" />

        <div
          ref={textWrapRef}
          className="relative z-10 max-w-3xl mx-auto px-6 text-center flex flex-col items-center gap-4 will-change-transform"
        >
          <p
            data-aperture-line
            className="text-xs font-medium tracking-[0.22em] uppercase text-[#B99A68]"
          >
            Designed For Stillness
          </p>
          <div
            ref={ruleRef}
            className="w-14 h-px bg-[#B99A68]/75"
            aria-hidden="true"
          />
          <h2
            data-aperture-line
            className="font-display text-3xl sm:text-5xl lg:text-6xl font-normal text-white leading-[1.08] tracking-[-0.025em] text-balance"
          >
            Every Horizon, Framed Like Cinema.
          </h2>
          <p
            data-aperture-line
            className="text-sm sm:text-base text-white/75 max-w-xl leading-relaxed"
          >
            Seamless transitions from warm travertine interiors to the deep twilight stillness of
            Mumbai’s skyline.
          </p>
        </div>
      </div>
    </section>
  );
};
