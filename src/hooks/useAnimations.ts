import { useEffect, useRef, useState } from 'react';
import {
  gsap,
  ScrollTrigger,
  useGSAP,
  prefersReducedMotion,
  usePrefersReducedMotion,
  getLenisInstance,
  setSmoothScrollPaused,
  scheduleScrollRefresh,
  scrollToTarget,
  useScrollProgressBarRef,
  useScrollResetOnRoute,
  useScrollAnimation,
} from './useScrollAnimation';

// Re-export unified infrastructure primitives so all existing imports share one Lenis + GSAP runtime.
export {
  prefersReducedMotion,
  usePrefersReducedMotion,
  getLenisInstance,
  setSmoothScrollPaused,
  scheduleScrollRefresh,
  scrollToTarget,
  useScrollProgressBarRef,
  useScrollAnimation,
};

/**
 * Compatibility hook. Global Lenis synchronization is now owned by <SmoothScroll> in App.tsx
 * so every public and CRM page shares exactly one Lenis instance and one GSAP ticker.
 */
export function useSmoothScroll(_enabled = true): void {
  // Intentionally a no-op when <SmoothScroll> wraps the application root.
  // Calling scroll refresh on mount guarantees ScrollTrigger aligns with dynamic content.
  useEffect(() => {
    scheduleScrollRefresh(100);
  }, []);
}

/**
 * Scroll-triggered fade + translate reveal for sections and card grids.
 */
export function useReveal<T extends HTMLElement = HTMLDivElement>(options?: {
  y?: number;
  delay?: number;
  duration?: number;
  staggerSelector?: string;
  stagger?: number;
}) {
  return useScrollAnimation<T>({
    preset: 'fade-up',
    distance: options?.y ?? 28,
    delay: options?.delay ?? 0,
    duration: options?.duration ?? 0.85,
    staggerSelector: options?.staggerSelector,
    stagger: options?.stagger ?? 0.085,
    start: 'top 86%',
    once: true,
  });
}

/**
 * Subtle vertical parallax effect tied to ScrollTrigger.
 */
export function useParallax<T extends HTMLElement = HTMLDivElement>(distance = 48) {
  const ref = useRef<T | null>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          el,
          { y: -distance / 2 },
          {
            y: distance / 2,
            ease: 'none',
            scrollTrigger: {
              trigger: el.parentElement || el,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          }
        );
      });
      return () => mm.revert();
    },
    { scope: ref, revertOnUpdate: true, dependencies: [distance] }
  );

  return ref;
}

/**
 * Editorial headline reveal with smooth clip-path and slight lift.
 */
export function useTextReveal<T extends HTMLElement = HTMLDivElement>(delay = 0) {
  const ref = useRef<T | null>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          el,
          { opacity: 0, y: 26, clipPath: 'inset(0 0 100% 0)' },
          {
            opacity: 1,
            y: 0,
            clipPath: 'inset(0 0 0% 0)',
            duration: 0.95,
            delay,
            ease: 'power3.out',
            clearProps: 'clipPath,transform,opacity',
            scrollTrigger: {
              trigger: el,
              start: 'top 92%',
              once: true,
            },
          }
        );
      });
      return () => mm.revert();
    },
    { scope: ref, revertOnUpdate: true, dependencies: [delay] }
  );

  return ref;
}

/**
 * Staggered reveal for multiple child lines inside a text container.
 */
export function useStaggeredText<T extends HTMLElement = HTMLDivElement>(
  selector = '.reveal-line',
  delay = 0
) {
  return useScrollAnimation<T>({
    preset: 'blur',
    distance: 36,
    blur: 4,
    delay,
    duration: 0.78,
    staggerSelector: selector,
    stagger: 0.075,
    start: 'top 88%',
    once: true,
  });
}

/**
 * Apple-style blur-to-focus cinematic text reveal.
 */
export function useBlurToFocus<T extends HTMLElement = HTMLDivElement>(delay = 0) {
  return useScrollAnimation<T>({
    preset: 'blur',
    distance: 30,
    blur: 5,
    delay,
    duration: 0.82,
    start: 'top 88%',
    once: true,
  });
}

/**
 * Cinematic image mask & scale reveal on scroll.
 */
export function useImageReveal<T extends HTMLElement = HTMLDivElement>(delay = 0) {
  const ref = useRef<T | null>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          el,
          { clipPath: 'inset(8% 0% 0% 0%)', scale: 1.05, opacity: 0.9 },
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            scale: 1,
            opacity: 1,
            duration: 1.05,
            delay,
            ease: 'power3.out',
            clearProps: 'clipPath,transform,opacity',
            scrollTrigger: {
              trigger: el,
              start: 'top 86%',
              once: true,
            },
          }
        );
      });
      return () => mm.revert();
    },
    { scope: ref, revertOnUpdate: true, dependencies: [delay] }
  );

  return ref;
}

/**
 * Scrubbed aperture clip-path expansion (Apple film frame reveal as you scroll).
 */
export function useClipRevealScrub<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T | null>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          el,
          { clipPath: 'inset(10% 6% 10% 6% round 16px)', scale: 0.96 },
          {
            clipPath: 'inset(0% 0% 0% 0% round 0px)',
            scale: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: el.parentElement || el,
              start: 'top 92%',
              end: 'top 20%',
              scrub: 0.6,
            },
          }
        );
      });
      return () => mm.revert();
    },
    { scope: ref }
  );

  return ref;
}

/**
 * Scrubbed zoom-in / zoom-out linked directly to scroll progress.
 */
export function useScrollZoom<T extends HTMLElement = HTMLDivElement>(
  fromScale = 1.08,
  toScale = 1.0,
  options?: { start?: string; end?: string; scrub?: number | boolean }
) {
  const ref = useRef<T | null>(null);
  const start = options?.start ?? 'top bottom';
  const end = options?.end ?? 'bottom top';
  const scrub = options?.scrub ?? true;

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          el,
          { scale: fromScale },
          {
            scale: toScale,
            ease: 'none',
            scrollTrigger: {
              trigger: el.parentElement || el,
              start,
              end,
              scrub,
            },
          }
        );
      });
      return () => mm.revert();
    },
    { scope: ref, revertOnUpdate: true, dependencies: [fromScale, toScale, start, end, scrub] }
  );

  return ref;
}

/**
 * Tracks a section's scroll progress (0..1) inside a mutable ref without React re-renders.
 * Ideal for driving Three.js / WebGL scroll transformations at 60fps.
 */
export function useScrollProgressRef<T extends HTMLElement = HTMLElement>() {
  const containerRef = useRef<T | null>(null);
  const progressRef = useRef(0);

  useGSAP(
    () => {
      const el = containerRef.current;
      if (!el) return;

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const trigger = ScrollTrigger.create({
          trigger: el,
          start: 'top bottom',
          end: 'bottom top',
          onUpdate: (self) => {
            progressRef.current = self.progress;
          },
        });
        return () => trigger.kill();
      });
      mm.add('(prefers-reduced-motion: reduce)', () => {
        progressRef.current = 0;
      });
      return () => mm.revert();
    },
    { scope: containerRef }
  );

  return { containerRef, progressRef };
}

/**
 * Normalized 0..1 page scroll progress indicator.
 */
export function useScrollProgress(): number {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const update = () => {
      const doc = document.documentElement;
      const scrollTop = window.scrollY || doc.scrollTop;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      setProgress(Math.min(1, Math.max(0, scrollTop / maxScroll)));
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return progress;
}

/**
 * Gentle route change reset that coordinates cleanly with Lenis and ScrollTrigger.
 */
export function usePageTransition(routeKey: string) {
  const ref = useRef<HTMLDivElement | null>(null);
  useScrollResetOnRoute(routeKey);
  return ref;
}

/**
 * Directional architectural clip-path mask reveal with inner zoom settle.
 * Always clears clip-path/transform/opacity after completion so sticky/3D children stay crisp.
 */
export function useMaskReveal<T extends HTMLElement = HTMLDivElement>(
  direction: 'up' | 'left' | 'right' | 'center' = 'up',
  delay = 0
) {
  const ref = useRef<T | null>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;

      const fromClip =
        direction === 'left'
          ? 'inset(0% 100% 0% 0%)'
          : direction === 'right'
          ? 'inset(0% 0% 0% 100%)'
          : direction === 'center'
          ? 'inset(6% 8% 6% 8% round 10px)'
          : 'inset(10% 0% 0% 0%)';

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          el,
          { clipPath: fromClip, opacity: 0.75, scale: direction === 'center' ? 0.98 : 1.03 },
          {
            clipPath: 'inset(0% 0% 0% 0% round 0px)',
            opacity: 1,
            scale: 1,
            duration: 1.0,
            delay,
            ease: 'power3.out',
            clearProps: 'clipPath,transform,opacity',
            scrollTrigger: {
              trigger: el,
              start: 'top 88%',
              once: true,
            },
          }
        );
      });
      return () => mm.revert();
    },
    { scope: ref, revertOnUpdate: true, dependencies: [direction, delay] }
  );

  return ref;
}

/**
 * Draws an editorial hairline rule smoothly from left to right when scrolled into view.
 */
export function useKineticRule<T extends HTMLElement = HTMLDivElement>(delay = 0) {
  const ref = useRef<T | null>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          el,
          { scaleX: 0, transformOrigin: 'left center', opacity: 0.3 },
          {
            scaleX: 1,
            opacity: 1,
            duration: 0.95,
            delay,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: el,
              start: 'top 92%',
              once: true,
            },
          }
        );
      });
      return () => mm.revert();
    },
    { scope: ref, revertOnUpdate: true, dependencies: [delay] }
  );

  return ref;
}

/**
 * Smooth scroll-scrubbed background color transformation for cinematic band transitions.
 */
export function useBgTransform<T extends HTMLElement = HTMLElement>(
  fromColor: string,
  toColor: string,
  options?: { start?: string; end?: string; scrub?: number | boolean }
) {
  const ref = useRef<T | null>(null);
  const start = options?.start ?? 'top 82%';
  const end = options?.end ?? 'top 20%';
  const scrub = options?.scrub ?? 0.65;

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          el,
          { backgroundColor: fromColor },
          {
            backgroundColor: toColor,
            ease: 'none',
            scrollTrigger: {
              trigger: el,
              start,
              end,
              scrub,
            },
          }
        );
      });
      return () => mm.revert();
    },
    { scope: ref, revertOnUpdate: true, dependencies: [fromColor, toColor, start, end, scrub] }
  );

  return ref;
}

/**
 * Crisp GSAP timeline transition whenever a tab, filter view, or wizard step changes.
 * Clears transform & filter immediately after finish to avoid breaking 3D TiltCard or sticky nodes.
 */
export function usePanelTransition<T extends HTMLElement = HTMLDivElement>(
  triggerKey: string | number,
  options?: { x?: number; y?: number; duration?: number; blur?: number; skipInitial?: boolean }
) {
  const ref = useRef<T | null>(null);
  const mountedRef = useRef(false);
  const x = options?.x ?? 0;
  const y = options?.y ?? 14;
  const duration = options?.duration ?? 0.42;
  const blur = options?.blur ?? 3;
  const skipInitial = options?.skipInitial ?? true;

  useGSAP(
    () => {
      if (!mountedRef.current) {
        mountedRef.current = true;
        if (skipInitial) return;
      }

      const el = ref.current;
      if (!el) return;

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          el,
          { opacity: 0, x, y, filter: blur > 0 ? `blur(${blur}px)` : 'none' },
          {
            opacity: 1,
            x: 0,
            y: 0,
            filter: 'blur(0px)',
            duration,
            ease: 'power3.out',
            clearProps: 'transform,opacity,filter',
          }
        );
      });
      return () => mm.revert();
    },
    { scope: ref, revertOnUpdate: true, dependencies: [triggerKey, x, y, duration, blur, skipInitial] }
  );

  return ref;
}

/**
 * Animated GSAP scaleX sweep for dashboard bars, funnel meters, and progress rails.
 */
export function useBarSweep<T extends HTMLElement = HTMLDivElement>(
  triggerKey: string | number,
  selector = '[data-cine-bar]'
) {
  const ref = useRef<T | null>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const bars = el.querySelectorAll(selector);
        if (bars.length === 0) return;

        gsap.fromTo(
          bars,
          { scaleX: 0, transformOrigin: 'left center' },
          {
            scaleX: 1,
            duration: 0.78,
            stagger: 0.065,
            ease: 'power3.out',
            clearProps: 'transform',
          }
        );
      });
      return () => mm.revert();
    },
    { scope: ref, revertOnUpdate: true, dependencies: [triggerKey, selector] }
  );

  return ref;
}

/**
 * Coordinated GSAP entrance timeline for every CRM view inside AdminLayout.
 * Animates the page heading (clip-path rise), subtitle (blur-to-focus), actions,
 * hairline accent rule, and top-level workspace sections cleanly on every route switch.
 */
export function useCrmChoreography<T extends HTMLElement = HTMLDivElement>(routeKey: string) {
  const ref = useRef<T | null>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
        const title = el.querySelector('[data-crm-title]');
        const subtitle = el.querySelector('[data-crm-subtitle]');
        const actions = el.querySelector('[data-crm-actions]');
        const rule = el.querySelector('[data-crm-rule]');
        const bodyNodes = el.querySelectorAll('[data-crm-body] > *');

        if (title) {
          tl.fromTo(
            title,
            { opacity: 0, y: 18, clipPath: 'inset(0 0 100% 0)' },
            {
              opacity: 1,
              y: 0,
              clipPath: 'inset(0 0 0% 0)',
              duration: 0.52,
              clearProps: 'clipPath,transform,opacity',
            },
            0
          );
        }

        if (subtitle) {
          tl.fromTo(
            subtitle,
            { opacity: 0, y: 10, filter: 'blur(5px)' },
            {
              opacity: 1,
              y: 0,
              filter: 'blur(0px)',
              duration: 0.48,
              clearProps: 'filter,transform,opacity',
            },
            0.08
          );
        }

        if (actions) {
          tl.fromTo(
            actions,
            { opacity: 0, y: 10 },
            { opacity: 1, y: 0, duration: 0.42, clearProps: 'transform,opacity' },
            0.1
          );
        }

        if (rule) {
          tl.fromTo(
            rule,
            { scaleX: 0, transformOrigin: 'left center' },
            { scaleX: 1, duration: 0.65, clearProps: 'transform' },
            0.06
          );
        }

        if (bodyNodes.length > 0) {
          tl.fromTo(
            bodyNodes,
            { opacity: 0, y: 18, filter: 'blur(4px)' },
            {
              opacity: 1,
              y: 0,
              filter: 'blur(0px)',
              duration: 0.56,
              stagger: 0.06,
              clearProps: 'filter,transform,opacity',
            },
            0.12
          );
        }
      });
      return () => mm.revert();
    },
    { scope: ref, revertOnUpdate: true, dependencies: [routeKey] }
  );

  return ref;
}

/**
 * Scroll-scrubbed subtle ambient mount zoom for background glow layers and hero media.
 */
export function useSlowZoomMount<T extends HTMLElement = HTMLElement>(
  fromScale = 1.07,
  duration = 1.35
) {
  const ref = useRef<T | null>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          el,
          { scale: fromScale, opacity: 0.85 },
          {
            scale: 1,
            opacity: 1,
            duration,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          }
        );
      });
      return () => mm.revert();
    },
    { scope: ref, revertOnUpdate: true, dependencies: [fromScale, duration] }
  );

  return ref;
}
