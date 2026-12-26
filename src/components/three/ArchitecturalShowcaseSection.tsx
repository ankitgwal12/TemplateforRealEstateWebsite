import React, { Suspense, lazy, useEffect, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import {
  scheduleScrollRefresh,
  useBlurToFocus,
  useScrollProgressRef,
} from '../../hooks/useAnimations';
import { useApp } from '../../context/AppContext';
import { LUXURY_IMAGES } from '../../assets/luxuryImages';

const LazyArchitecturalPavilion3D = lazy(() => import('./ArchitecturalPavilion3D'));

class WebGLBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-full relative bg-[#101012] flex items-center justify-center">
          <img
            src={LUXURY_IMAGES.heroMansion}
            alt="Architectural pavilion preview"
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover opacity-60"
          />
          <p className="relative z-10 text-sm text-white/85 px-6 text-center">
            Interactive 3D architectural study is unavailable in this browser environment.
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}

export const ArchitecturalShowcaseSection: React.FC = () => {
  const { navigate } = useApp();
  const { containerRef, progressRef } = useScrollProgressRef<HTMLElement>();
  const headingRef = useBlurToFocus<HTMLDivElement>(0.05);
  const [shouldLoad3D, setShouldLoad3D] = useState(false);

  // Defer downloading Three.js / R3F bundle and compiling WebGL until user approaches section
  useEffect(() => {
    const el = containerRef.current;
    if (!el || shouldLoad3D) return;

    if (typeof IntersectionObserver === 'undefined') {
      setShouldLoad3D(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldLoad3D(true);
          observer.disconnect();
          scheduleScrollRefresh(220);
        }
      },
      { rootMargin: '360px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [containerRef, shouldLoad3D]);

  return (
    <section
      ref={containerRef}
      className="studio-radial-bg text-white py-20 sm:py-24 lg:py-32 px-6 lg:px-10 overflow-hidden"
    >
      <div className="max-w-[1380px] mx-auto flex flex-col gap-10 lg:gap-12">
        {/* Centered Editorial Lead */}
        <div
          ref={headingRef}
          className="text-center max-w-3xl mx-auto flex flex-col items-center gap-4"
        >
          <p className="text-xs font-medium tracking-[0.2em] text-[#B99A68]">
            Spatial Architecture Studio
          </p>
          <h2 className="font-display text-3xl sm:text-5xl lg:text-6xl font-medium tracking-[-0.025em] leading-[1.06] text-white text-balance">
            Engineered in Three Dimensions.
          </h2>
          <p className="text-sm sm:text-base text-white/70 leading-[1.7] max-w-xl">
            Inspect our signature cantilevered pavilion concept in real time. Rotate the structure,
            switch architectural finishes, shift lighting moods, and separate floor levels as you
            scroll.
          </p>
        </div>

        {/* Full-Width Interactive 3D Viewport (Viewport-Gated Lazy Load) */}
        <div className="relative w-full h-[420px] sm:h-[560px] lg:h-[660px] rounded-[16px] border border-white/10 overflow-hidden bg-[#101012]">
          {shouldLoad3D ? (
            <WebGLBoundary>
              <Suspense
                fallback={
                  <div className="w-full h-full flex flex-col items-center justify-center gap-3 bg-[#101012] text-white/70">
                    <div className="w-8 h-8 border-2 border-[#B99A68]/30 border-t-[#B99A68] rounded-full animate-spin" />
                    <p className="text-xs tracking-[0.08em]">Loading 3D Architectural Study...</p>
                  </div>
                }
              >
                <LazyArchitecturalPavilion3D scrollProgressRef={progressRef} />
              </Suspense>
            </WebGLBoundary>
          ) : (
            <div className="w-full h-full relative flex flex-col items-center justify-center gap-4 bg-[#101012]">
              <img
                src={LUXURY_IMAGES.heroMansion}
                alt="Architectural pavilion preview"
                loading="lazy"
                decoding="async"
                className="absolute inset-0 w-full h-full object-cover opacity-30"
              />
              <button
                type="button"
                onClick={() => setShouldLoad3D(true)}
                className="relative z-10 px-6 py-3 rounded-[4px] border border-[#B99A68]/60 bg-[#101012]/90 text-xs font-medium uppercase tracking-[0.14em] text-[#F7F5F0] hover:bg-[#B99A68] hover:text-[#171717] transition-colors cursor-pointer"
              >
                Launch Interactive 3D Study
              </button>
            </div>
          )}
        </div>

        {/* Quiet Specification Footnote & Action */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pt-4 border-t border-white/10">
          <p className="text-xs text-white/60 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>Cantilevered Post-Tensioned Slabs</span>
            <span aria-hidden="true">·</span>
            <span>Brushed Solar Louvers</span>
            <span aria-hidden="true">·</span>
            <span>Rooftop Infinity Basin</span>
          </p>
          <button
            type="button"
            onClick={() => navigate('/properties')}
            className="self-start sm:self-auto inline-flex items-center gap-2 text-xs font-medium text-[#B99A68] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
          >
            Explore Built Residences
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
};
