import React, { useRef } from 'react';
import { gsap, useGSAP } from '../hooks/useScrollAnimation';
import { SafeImage } from './SafeImage';

interface ParallaxImageProps {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  /** Total vertical parallax travel in pixels across the scroll viewport. */
  distance?: number;
  /** Optional zoom start/end scale values tied to scroll progress. */
  scaleFrom?: number;
  scaleTo?: number;
  /** Scrub smoothness (true for immediate sync or number in seconds for gentle inertia). */
  scrub?: boolean | number;
  loading?: 'lazy' | 'eager';
  fetchPriority?: 'high' | 'low' | 'auto';
  /** Optional overlay or content rendered statically above the parallax image. */
  children?: React.ReactNode;
}

/**
 * Reusable scroll-scrubbed parallax image container.
 * Uses GPU-only transforms inside an overflow-hidden frame, Strict Mode safe via useGSAP,
 * and gracefully renders static imagery under prefers-reduced-motion.
 */
export const ParallaxImage: React.FC<ParallaxImageProps> = ({
  src,
  alt,
  className = '',
  imgClassName = '',
  distance = 48,
  scaleFrom = 1.08,
  scaleTo = 1.02,
  scrub = true,
  loading = 'lazy',
  fetchPriority,
  children,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mediaRef = useRef<HTMLDivElement | null>(null);

  useGSAP(
    () => {
      const container = containerRef.current;
      const media = mediaRef.current;
      if (!container || !media) return;

      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          media,
          { y: -distance / 2, scale: scaleFrom },
          {
            y: distance / 2,
            scale: scaleTo,
            ease: 'none',
            scrollTrigger: {
              trigger: container,
              start: 'top bottom',
              end: 'bottom top',
              scrub,
            },
          }
        );
      });

      return () => mm.revert();
    },
    {
      scope: containerRef,
      revertOnUpdate: true,
      dependencies: [distance, scaleFrom, scaleTo, scrub],
    }
  );

  return (
    <div ref={containerRef} className={`relative overflow-hidden ${className}`}>
      <div ref={mediaRef} className="w-full h-full will-change-transform">
        <SafeImage
          src={src}
          alt={alt}
          loading={loading}
          fetchPriority={fetchPriority}
          className={`w-full h-full object-cover ${imgClassName}`}
        />
      </div>
      {children}
    </div>
  );
};
