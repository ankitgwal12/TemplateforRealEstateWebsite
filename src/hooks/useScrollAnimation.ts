import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import type Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger, useGSAP);
ScrollTrigger.config({ ignoreMobileResize: true });

export type ScrollAnimationPreset =
  | 'fade-up'
  | 'fade-down'
  | 'fade-left'
  | 'fade-right'
  | 'fade'
  | 'scale'
  | 'clip-up'
  | 'clip-left'
  | 'blur'
  | 'custom';

export interface ScrollToOptions {
  offset?: number;
  duration?: number;
  immediate?: boolean;
}

export interface UseScrollAnimationOptions {
  /** Built-in entrance preset (ignored when preset="custom" and custom from/to are passed). */
  preset?: ScrollAnimationPreset;
  /** Custom starting GSAP vars. Merged over preset defaults when provided. */
  from?: gsap.TweenVars;
  /** Custom ending GSAP vars. Merged over preset defaults when provided. */
  to?: gsap.TweenVars;
  /** Optional selector inside the ref scope to stagger child elements instead of the container. */
  staggerSelector?: string;
  /** Stagger interval in seconds when animating multiple child elements. */
  stagger?: number;
  /** Offset distance in px for directional fade presets. */
  distance?: number;
  /** Initial blur amount in px (used for blur preset or optional soft reveal). */
  blur?: number;
  /** Entrance delay in seconds. */
  delay?: number;
  /** Animation duration in seconds. */
  duration?: number;
  /** GSAP easing string. */
  ease?: string;
  /** ScrollTrigger start position (e.g. "top 86%"). */
  start?: string;
  /** ScrollTrigger end position (used when scrub is enabled). */
  end?: string;
  /** Scrub animation progress to scroll (true or smoothing factor in seconds). */
  scrub?: boolean | number;
  /** Play only once when entering the viewport. Defaults to true (ignored when scrub is set). */
  once?: boolean;
  /** Optional callback triggered when ScrollTrigger enters. */
  onEnter?: () => void;
  /** Optional callback fired on ScrollTrigger updates (progress 0..1). */
  onUpdate?: (progress: number) => void;
  /** Temporarily disable the scroll animation. */
  disabled?: boolean;
  /** Additional dependency keys for re-initializing the animation. */
  deps?: ReadonlyArray<unknown>;
}

// Single shared Lenis reference so every hook/layout/component talks to one instance.
let activeLenis: Lenis | null = null;
let pauseRefCount = 0;
let refreshTimer: number | null = null;

/**
 * Synchronous reduced-motion check for imperative GSAP/Lenis callbacks.
 */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Reactive hook tracking OS prefers-reduced-motion changes in real time.
 */
export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => prefersReducedMotion());

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event: MediaQueryListEvent) => setReduced(event.matches);

    setReduced(mql.matches);
    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    }
    mql.addListener(onChange);
    return () => mql.removeListener(onChange);
  }, []);

  return reduced;
}

/**
 * Registers or unregisters the global Lenis instance (owned by <SmoothScroll>).
 */
export function registerLenisInstance(lenis: Lenis | null): void {
  activeLenis = lenis;
  if (!lenis) {
    pauseRefCount = 0;
    return;
  }
  if (pauseRefCount > 0) lenis.stop();
}

export function getLenisInstance(): Lenis | null {
  return activeLenis;
}

/**
 * Reference-counted pause/resume so overlapping drawers, modals, and mobile menus
 * never prematurely unlock smooth scrolling while another overlay is still open.
 */
export function setSmoothScrollPaused(paused: boolean): void {
  if (paused) {
    pauseRefCount += 1;
    activeLenis?.stop();
    return;
  }
  pauseRefCount = Math.max(0, pauseRefCount - 1);
  if (pauseRefCount === 0) {
    activeLenis?.start();
  }
}

export function resetSmoothScrollPause(): void {
  pauseRefCount = 0;
  activeLenis?.start();
}

/**
 * Debounced resize + ScrollTrigger refresh so pin spacers and Lenis bounds stay aligned
 * after lazy routes, fonts, images, or 3D canvases change document height.
 */
export function scheduleScrollRefresh(delay = 140): void {
  if (typeof window === 'undefined') return;
  if (refreshTimer !== null) window.clearTimeout(refreshTimer);
  refreshTimer = window.setTimeout(() => {
    refreshTimer = null;
    activeLenis?.resize();
    ScrollTrigger.refresh();
  }, delay);
}

export function cancelScheduledScrollRefresh(): void {
  if (refreshTimer !== null) {
    window.clearTimeout(refreshTimer);
    refreshTimer = null;
  }
}

/**
 * Smoothly scrolls to a selector, element, or Y offset via Lenis when active,
 * falling back cleanly to native window scrolling under reduced motion or no Lenis.
 */
export function scrollToTarget(
  target: string | HTMLElement | number,
  options?: ScrollToOptions
): void {
  const offset = options?.offset ?? 0;
  const duration = options?.duration ?? 1.05;
  const immediate = options?.immediate ?? prefersReducedMotion();

  if (activeLenis) {
    activeLenis.scrollTo(target, { offset, duration, immediate });
    return;
  }

  if (typeof target === 'number') {
    window.scrollTo({ top: target + offset, behavior: immediate ? 'auto' : 'smooth' });
    return;
  }

  const el = typeof target === 'string' ? document.querySelector(target) : target;
  if (el instanceof HTMLElement) {
    const top = el.getBoundingClientRect().top + window.scrollY + offset;
    window.scrollTo({ top, behavior: immediate ? 'auto' : 'smooth' });
  }
}

function getPresetVars(
  preset: ScrollAnimationPreset,
  distance: number,
  blur: number
): { from: gsap.TweenVars; to: gsap.TweenVars; clearProps: string } {
  const blurFilter = blur > 0 ? `blur(${blur}px)` : undefined;

  switch (preset) {
    case 'fade-up':
      return {
        from: { opacity: 0, y: distance, ...(blurFilter ? { filter: blurFilter } : {}) },
        to: { opacity: 1, y: 0, ...(blurFilter ? { filter: 'blur(0px)' } : {}) },
        clearProps: blurFilter ? 'transform,opacity,filter' : 'transform,opacity',
      };
    case 'fade-down':
      return {
        from: { opacity: 0, y: -distance, ...(blurFilter ? { filter: blurFilter } : {}) },
        to: { opacity: 1, y: 0, ...(blurFilter ? { filter: 'blur(0px)' } : {}) },
        clearProps: blurFilter ? 'transform,opacity,filter' : 'transform,opacity',
      };
    case 'fade-left':
      return {
        from: { opacity: 0, x: distance, ...(blurFilter ? { filter: blurFilter } : {}) },
        to: { opacity: 1, x: 0, ...(blurFilter ? { filter: 'blur(0px)' } : {}) },
        clearProps: blurFilter ? 'transform,opacity,filter' : 'transform,opacity',
      };
    case 'fade-right':
      return {
        from: { opacity: 0, x: -distance, ...(blurFilter ? { filter: blurFilter } : {}) },
        to: { opacity: 1, x: 0, ...(blurFilter ? { filter: 'blur(0px)' } : {}) },
        clearProps: blurFilter ? 'transform,opacity,filter' : 'transform,opacity',
      };
    case 'scale':
      return {
        from: { opacity: 0, scale: 0.94, y: distance * 0.4 },
        to: { opacity: 1, scale: 1, y: 0 },
        clearProps: 'transform,opacity',
      };
    case 'clip-up':
      return {
        from: { opacity: 0.85, y: distance * 0.65, clipPath: 'inset(100% 0% 0% 0%)' },
        to: { opacity: 1, y: 0, clipPath: 'inset(0% 0% 0% 0%)' },
        clearProps: 'clipPath,transform,opacity',
      };
    case 'clip-left':
      return {
        from: { opacity: 0.85, clipPath: 'inset(0% 100% 0% 0%)' },
        to: { opacity: 1, clipPath: 'inset(0% 0% 0% 0%)' },
        clearProps: 'clipPath,opacity',
      };
    case 'blur':
      return {
        from: { opacity: 0, y: distance * 0.6, filter: `blur(${blur || 5}px)` },
        to: { opacity: 1, y: 0, filter: 'blur(0px)' },
        clearProps: 'filter,transform,opacity',
      };
    case 'fade':
      return {
        from: { opacity: 0 },
        to: { opacity: 1 },
        clearProps: 'opacity',
      };
    case 'custom':
    default:
      return {
        from: {},
        to: {},
        clearProps: 'transform,opacity',
      };
  }
}

/**
 * Reusable GSAP ScrollTrigger hook powered by @gsap/react (useGSAP).
 *
 * Guarantees:
 * - Automatic gsap.context() scoping & cleanup on unmount
 * - Zero duplicate animations under React Strict Mode
 * - Live prefers-reduced-motion compliance via gsap.matchMedia()
 * - Clears inline transforms/clip-paths after non-scrub reveals so Motion & 3D tilt never conflict
 */
export function useScrollAnimation<T extends HTMLElement = HTMLDivElement>(
  options: UseScrollAnimationOptions = {}
) {
  const ref = useRef<T | null>(null);
  const onEnterRef = useRef(options.onEnter);
  const onUpdateRef = useRef(options.onUpdate);
  onEnterRef.current = options.onEnter;
  onUpdateRef.current = options.onUpdate;

  const {
    preset = 'fade-up',
    from,
    to,
    staggerSelector,
    stagger = 0.08,
    distance = 26,
    blur = 0,
    delay = 0,
    duration = 0.8,
    ease = 'power3.out',
    start = 'top 86%',
    end = 'bottom 20%',
    scrub = false,
    once = true,
    disabled = false,
    deps = [],
  } = options;

  useGSAP(
    () => {
      const el = ref.current;
      if (!el || disabled) return;

      const targets = staggerSelector ? el.querySelectorAll(staggerSelector) : [el];
      if (!targets || targets.length === 0) return;

      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const base = getPresetVars(preset, distance, blur);
        const fromVars: gsap.TweenVars = { ...base.from, ...from };
        const toVars: gsap.TweenVars = {
          ...base.to,
          ...to,
          ease: scrub ? 'none' : ease,
          ...(staggerSelector ? { stagger } : {}),
          ...(!scrub
            ? {
                duration,
                delay,
                clearProps: base.clearProps,
              }
            : {}),
          scrollTrigger: {
            trigger: el,
            start,
            ...(scrub ? { end, scrub } : { once }),
            ...(onEnterRef.current ? { onEnter: () => onEnterRef.current?.() } : {}),
            ...(onUpdateRef.current
              ? { onUpdate: (self: ScrollTrigger) => onUpdateRef.current?.(self.progress) }
              : {}),
          },
        };

        gsap.fromTo(targets, fromVars, toVars);
      });

      return () => mm.revert();
    },
    {
      scope: ref,
      revertOnUpdate: true,
      dependencies: [
        preset,
        staggerSelector,
        stagger,
        distance,
        blur,
        delay,
        duration,
        ease,
        start,
        end,
        scrub,
        once,
        disabled,
        ...deps,
      ],
    }
  );

  return ref;
}

/**
 * Zero-rerender GPU scaleX scroll progress bar ref synchronized with GSAP ScrollTrigger.
 */
export function useScrollProgressBarRef<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T | null>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;

      const st = ScrollTrigger.create({
        start: 0,
        end: 'max',
        onUpdate: (self) => {
          el.style.transform = `scaleX(${self.progress})`;
        },
      });

      el.style.transform = `scaleX(${st.progress})`;
      return () => {
        st.kill();
        el.style.transform = 'scaleX(0)';
      };
    },
    { scope: ref }
  );

  return ref;
}

/**
 * Resets scroll position via Lenis (or native fallback) on route change
 * and triggers a deferred ScrollTrigger + Lenis bounds refresh.
 */
export function useScrollResetOnRoute(routeKey: string): void {
  useEffect(() => {
    const lenis = getLenisInstance();
    if (lenis) {
      lenis.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    const timer = window.setTimeout(() => {
      activeLenis?.resize();
      ScrollTrigger.refresh();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [routeKey]);
}

export { gsap, ScrollTrigger, useGSAP };
