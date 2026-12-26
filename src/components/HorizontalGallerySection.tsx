import React, { useRef } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight, MapPin } from 'lucide-react';
import { PropertyRecord } from '../types';
import { SafeImage } from './SafeImage';
import { TiltCard, TiltLayer } from './TiltCard';
import { useApp } from '../context/AppContext';
import {
  gsap,
  ScrollTrigger,
  useGSAP,
  prefersReducedMotion,
  scrollToTarget,
} from '../hooks/useScrollAnimation';
import { useBlurToFocus } from '../hooks/useAnimations';

interface HorizontalGallerySectionProps {
  properties: PropertyRecord[];
}

/**
 * Apple-style pinned horizontal scrolling showcase gallery powered by @gsap/react (useGSAP)
 * and live gsap.matchMedia().
 * - Pinned horizontal scrub with inner counter-parallax & subtle zoom on residence photography
 * - One-shot mask reveals on cards entering view
 * - Zero-rerender progress rail & counter refs
 * - Gracefully degrades to native scroll-snap on tablet/mobile or prefers-reduced-motion
 */
export const HorizontalGallerySection: React.FC<HorizontalGallerySectionProps> = ({
  properties,
}) => {
  const { navigate } = useApp();
  const wrapperRef = useRef<HTMLElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const counterRef = useRef<HTMLSpanElement | null>(null);
  const stRef = useRef<ScrollTrigger | null>(null);
  const headerRef = useBlurToFocus<HTMLDivElement>(0.05);

  const items = properties.slice(0, 6);

  useGSAP(
    () => {
      const section = wrapperRef.current;
      const viewport = viewportRef.current;
      const track = trackRef.current;
      if (!section || !viewport || !track || items.length === 0) return;

      const mm = gsap.matchMedia();

      // Subtle staggered mask entrance for cards as the gallery enters viewport
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const mediaFrames = track.querySelectorAll<HTMLElement>('.hg-mask-frame');
        if (mediaFrames.length > 0) {
          gsap.fromTo(
            mediaFrames,
            { clipPath: 'inset(0% 10% 0% 0%)', opacity: 0.85 },
            {
              clipPath: 'inset(0% 0% 0% 0%)',
              opacity: 1,
              duration: 0.85,
              stagger: 0.08,
              ease: 'power3.out',
              clearProps: 'clipPath,opacity',
              scrollTrigger: {
                trigger: section,
                start: 'top 80%',
                once: true,
              },
            }
          );
        }
      });

      // Desktop-only pinned horizontal scroll + inner photo parallax & zoom
      mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
        const getScrollAmount = () => {
          const extraPadding = 64;
          return Math.max(0, track.scrollWidth - viewport.clientWidth + extraPadding);
        };

        const tween = gsap.to(track, {
          x: () => -getScrollAmount(),
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top top',
            end: () => `+=${Math.max(820, getScrollAmount() * 1.15)}`,
            pin: true,
            scrub: 0.7,
            invalidateOnRefresh: true,
            anticipatePin: 1,
            onUpdate: (self) => {
              if (progressBarRef.current) {
                progressBarRef.current.style.transform = `scaleX(${Math.max(0.06, self.progress)})`;
              }
              if (counterRef.current) {
                const active = Math.min(items.length, Math.floor(self.progress * items.length) + 1);
                counterRef.current.textContent = `${String(active).padStart(2, '0')} / ${String(
                  items.length
                ).padStart(2, '0')}`;
              }
            },
          },
        });

        stRef.current = tween.scrollTrigger ?? null;

        const parallaxImages = track.querySelectorAll<HTMLElement>('.hg-parallax-img');
        parallaxImages.forEach((img) => {
          gsap.fromTo(
            img,
            { xPercent: -7, scale: 1.14 },
            {
              xPercent: 7,
              scale: 1.06,
              ease: 'none',
              scrollTrigger: {
                trigger: img.closest('article') || section,
                containerAnimation: tween,
                start: 'left right',
                end: 'right left',
                scrub: true,
              },
            }
          );
        });

        return () => {
          stRef.current = null;
          tween.kill();
          gsap.set(track, { clearProps: 'transform' });
          parallaxImages.forEach((img) => gsap.set(img, { clearProps: 'transform' }));
          if (progressBarRef.current) {
            progressBarRef.current.style.transform = 'scaleX(0.08)';
          }
          if (counterRef.current) {
            counterRef.current.textContent = `01 / ${String(items.length).padStart(2, '0')}`;
          }
        };
      });

      return () => mm.revert();
    },
    { scope: wrapperRef, revertOnUpdate: true, dependencies: [items.length] }
  );

  const stepGallery = (direction: -1 | 1) => {
    const st = stRef.current;
    if (st && window.innerWidth >= 1024 && !prefersReducedMotion()) {
      const step = 1 / Math.max(1, items.length - 1);
      const next = Math.min(1, Math.max(0, st.progress + direction * step));
      const targetY = st.start + (st.end - st.start) * next;
      scrollToTarget(targetY, { duration: 0.75 });
      return;
    }
    if (viewportRef.current) {
      viewportRef.current.scrollBy({
        left: direction * 380,
        behavior: 'smooth',
      });
    }
  };

  if (items.length === 0) return null;

  return (
    <section
      ref={wrapperRef}
      className="bg-[#F7F5F0] border-y border-[#E8E3DA] overflow-x-clip overflow-y-hidden flex flex-col justify-center min-h-[auto] lg:min-h-screen py-20 lg:py-14"
    >
      <div className="max-w-[1380px] mx-auto w-full px-6 lg:px-10 mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
        <div ref={headerRef} className="max-w-xl">
          <p className="text-xs font-medium tracking-[0.2em] text-[#B99A68] mb-2.5">
            Horizontal Showcase
          </p>
          <h2 className="font-display text-3xl sm:text-5xl font-medium text-[#171717] tracking-[-0.025em] leading-[1.08] text-balance">
            Signature Addresses in Motion
          </h2>
        </div>

        <div className="flex items-center gap-5">
          <div className="flex flex-col sm:items-end gap-2">
            <div className="flex items-center gap-3 text-xs text-[#77736D]">
              <span className="hidden lg:inline">Scroll or use arrows</span>
              <span className="lg:hidden">Swipe to explore</span>
              <span aria-hidden="true">·</span>
              <span
                ref={counterRef}
                className="font-console-mono text-[#171717] tabular-nums"
              >
                01 / {String(items.length).padStart(2, '0')}
              </span>
            </div>
            <div className="w-40 sm:w-48 h-[2px] bg-[#E8E3DA] overflow-hidden">
              <div
                ref={progressBarRef}
                className="h-full w-full bg-[#B99A68] origin-left will-change-transform"
                style={{ transform: 'scaleX(0.08)' }}
              />
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => stepGallery(-1)}
              aria-label="Previous residence"
              className="w-9 h-9 rounded-full border border-[#E8E3DA] bg-white flex items-center justify-center text-[#171717] hover:border-[#B99A68] hover:text-[#B99A68] transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => stepGallery(1)}
              aria-label="Next residence"
              className="w-9 h-9 rounded-full border border-[#E8E3DA] bg-white flex items-center justify-center text-[#171717] hover:border-[#B99A68] hover:text-[#B99A68] transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Horizontal Viewport & Track */}
      <div
        ref={viewportRef}
        className="w-full overflow-x-auto lg:overflow-hidden snap-x snap-mandatory lg:snap-none px-6 lg:px-[max(2.5rem,calc((100vw-1380px)/2+2.5rem))] pb-4 lg:pb-0"
      >
        <div
          ref={trackRef}
          className="flex gap-6 lg:gap-8 w-max pr-10 items-stretch will-change-transform"
        >
          {items.map((property, idx) => (
            <article
              key={property.id}
              className="snap-start w-[82vw] sm:w-[440px] lg:w-[500px] shrink-0 flex flex-col"
            >
              <TiltCard
                tone="light"
                maxTilt={4.5}
                scaleOnHover={1.012}
                ariaLabel={`Inspect ${property.title}`}
                onClick={() => navigate(`/properties/${property.id}`)}
                className="group h-full flex flex-col bg-white border border-[#E8E3DA] hover:border-[#B99A68] transition-colors overflow-hidden"
              >
                <div className="hg-mask-frame relative aspect-[16/10] overflow-hidden bg-[#E8E3DA]">
                  <div className="hg-parallax-img w-full h-full will-change-transform">
                    <SafeImage
                      src={property.imageUrl}
                      alt={property.title}
                      className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                      fallbackLabel={property.title}
                    />
                  </div>
                  <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/70 via-black/20 to-transparent pointer-events-none" />
                  <TiltLayer
                    depth={18}
                    className="absolute bottom-4 left-5 right-5 flex items-center justify-between text-white text-xs pointer-events-none"
                  >
                    <span className="font-console-mono tabular-nums">
                      {String(idx + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
                    </span>
                    <span className="font-display text-lg tabular-nums">{property.priceDisplay}</span>
                  </TiltLayer>
                </div>

                <div className="p-6 lg:p-7 flex-1 flex flex-col justify-between gap-4">
                  <TiltLayer depth={14}>
                    <p className="text-xs text-[#77736D] flex items-center gap-1.5 mb-2">
                      <MapPin className="w-3.5 h-3.5 text-[#B99A68] shrink-0" aria-hidden="true" />
                      <span>
                        {property.sector}, {property.locality}
                      </span>
                    </p>
                    <h3 className="font-display text-2xl font-medium text-[#171717] group-hover:text-[#B99A68] transition-colors">
                      {property.title}
                    </h3>
                    <p className="text-xs text-[#77736D] mt-2 tabular-nums">
                      {property.configuration} · {property.carpetArea.toLocaleString('en-IN')} sq. ft. ·{' '}
                      {property.facing}
                    </p>
                  </TiltLayer>

                  <TiltLayer depth={10}>
                    <div className="pt-4 border-t border-[#E8E3DA] flex items-center justify-between text-xs font-medium text-[#171717]">
                      <span className="group-hover:text-[#B99A68] transition-colors">
                        Inspect Residence
                      </span>
                      <ArrowUpRight className="w-4 h-4 text-[#B99A68] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </div>
                  </TiltLayer>
                </div>
              </TiltCard>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
