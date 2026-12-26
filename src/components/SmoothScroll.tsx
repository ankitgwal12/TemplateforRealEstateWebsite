import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import Lenis from 'lenis';
import {
  gsap,
  ScrollTrigger,
  registerLenisInstance,
  setSmoothScrollPaused,
  resetSmoothScrollPause,
  scheduleScrollRefresh,
  cancelScheduledScrollRefresh,
  scrollToTarget,
  usePrefersReducedMotion,
  useScrollResetOnRoute,
  type ScrollToOptions,
} from '../hooks/useScrollAnimation';

interface SmoothScrollContextValue {
  lenis: Lenis | null;
  isEnabled: boolean;
  reducedMotion: boolean;
  scrollTo: (target: string | HTMLElement | number, options?: ScrollToOptions) => void;
  setPaused: (paused: boolean) => void;
  refresh: (delay?: number) => void;
}

const SmoothScrollContext = createContext<SmoothScrollContextValue>({
  lenis: null,
  isEnabled: false,
  reducedMotion: false,
  scrollTo: scrollToTarget,
  setPaused: setSmoothScrollPaused,
  refresh: scheduleScrollRefresh,
});

export function useSmoothScrollContext(): SmoothScrollContextValue {
  return useContext(SmoothScrollContext);
}

interface SmoothScrollProps {
  children: React.ReactNode;
  /** Route path key used to reset scroll position & refresh ScrollTrigger on navigation. */
  routeKey?: string;
  /** Enable/disable smooth wheel interpolation globally. Defaults to true on all routes including CRM. */
  enabled?: boolean;
  /** Optional scroll duration multiplier (default 1.15s). */
  duration?: number;
}

/**
 * Global Lenis + GSAP ScrollTrigger synchronizer for both public storefront and CRM routes.
 *
 * Architecture guarantees:
 * - autoRaf: false so Lenis NEVER creates a competing RAF loop alongside GSAP's ticker.
 * - Single ScrollTrigger.update bridge on Lenis scroll events.
 * - Safe React Strict Mode lifecycle (every effect instance cleans up only its own Lenis + ticker).
 * - Honors live OS prefers-reduced-motion changes.
 * - Allows nested scrollable areas (CRM sidebars, drawers, tables) via [data-lenis-prevent].
 * - Coordinates cleanly with desktop wheels and native touch scrolling on mobile.
 */
export const SmoothScroll: React.FC<SmoothScrollProps> = ({
  children,
  routeKey = '',
  enabled = true,
  duration = 1.15,
}) => {
  const reducedMotion = usePrefersReducedMotion();
  const [lenisInstance, setLenisInstance] = useState<Lenis | null>(null);

  const isEnabled = enabled && !reducedMotion;

  useEffect(() => {
    if (!isEnabled) {
      resetSmoothScrollPause();
      registerLenisInstance(null);
      setLenisInstance(null);
      // Still refresh ScrollTrigger when reduced motion or disabled so layout anchors remain accurate.
      scheduleScrollRefresh(80);
      return () => {
        cancelScheduledScrollRefresh();
      };
    }

    const lenis = new Lenis({
      autoRaf: false,
      duration,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 0.95,
      touchMultiplier: 1.35,
      syncTouch: false,
      // Respect explicitly marked inner scrollable regions (sidebars, modals, drawers, maps).
      prevent: (node) =>
        node instanceof Element &&
        (node.hasAttribute('data-lenis-prevent') || Boolean(node.closest('[data-lenis-prevent]'))),
    });

    registerLenisInstance(lenis);
    setLenisInstance(lenis);

    const onLenisScroll = () => {
      ScrollTrigger.update();
    };
    lenis.on('scroll', onLenisScroll);

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    let alive = true;
    const onLoad = () => {
      if (alive) scheduleScrollRefresh(80);
    };
    window.addEventListener('load', onLoad);

    let lastHeight = document.documentElement.scrollHeight;
    const resizeObserver = new ResizeObserver(() => {
      if (!alive) return;
      const nextHeight = document.documentElement.scrollHeight;
      if (Math.abs(nextHeight - lastHeight) > 8) {
        lastHeight = nextHeight;
        scheduleScrollRefresh(180);
      }
    });
    resizeObserver.observe(document.body);

    if ('fonts' in document) {
      document.fonts.ready
        .then(() => {
          if (alive) scheduleScrollRefresh(100);
        })
        .catch(() => {});
    }

    scheduleScrollRefresh(120);

    return () => {
      alive = false;
      cancelScheduledScrollRefresh();
      window.removeEventListener('load', onLoad);
      resizeObserver.disconnect();
      lenis.off('scroll', onLenisScroll);
      gsap.ticker.remove(onTick);
      gsap.ticker.lagSmoothing(500, 33);
      lenis.destroy();
      registerLenisInstance(null);
      setLenisInstance(null);
    };
  }, [isEnabled, duration]);

  // Reset scroll cleanly when navigating between public and CRM routes.
  useScrollResetOnRoute(routeKey);

  const handleScrollTo = useCallback(
    (target: string | HTMLElement | number, options?: ScrollToOptions) => {
      scrollToTarget(target, options);
    },
    []
  );

  const handleSetPaused = useCallback((paused: boolean) => {
    setSmoothScrollPaused(paused);
  }, []);

  const handleRefresh = useCallback((delay?: number) => {
    scheduleScrollRefresh(delay);
  }, []);

  const contextValue = useMemo<SmoothScrollContextValue>(
    () => ({
      lenis: lenisInstance,
      isEnabled,
      reducedMotion,
      scrollTo: handleScrollTo,
      setPaused: handleSetPaused,
      refresh: handleRefresh,
    }),
    [lenisInstance, isEnabled, reducedMotion, handleScrollTo, handleSetPaused, handleRefresh]
  );

  return (
    <SmoothScrollContext.Provider value={contextValue}>{children}</SmoothScrollContext.Provider>
  );
};
