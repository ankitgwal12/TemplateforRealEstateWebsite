import React, { useRef } from 'react';
import { gsap, useGSAP } from '../hooks/useScrollAnimation';

interface RouteCurtainProps {
  routeKey: string;
}

/**
 * Ultra-subtle GSAP editorial shutter & gold hairline wipe played on route changes.
 * Powered by @gsap/react (useGSAP) + gsap.matchMedia() for Strict Mode safety
 * and live prefers-reduced-motion compliance. Non-blocking (pointer-events-none).
 */
export const RouteCurtain: React.FC<RouteCurtainProps> = ({ routeKey }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const veilRef = useRef<HTMLDivElement | null>(null);
  const lineRef = useRef<HTMLDivElement | null>(null);
  const isFirstRender = useRef(true);

  useGSAP(
    () => {
      if (isFirstRender.current) {
        isFirstRender.current = false;
        return;
      }

      const veil = veilRef.current;
      const line = lineRef.current;
      if (!veil || !line) return;

      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const tl = gsap.timeline();
        tl.set(veil, { display: 'block', clipPath: 'inset(0% 0% 0% 0%)', opacity: 0.16 })
          .set(line, { display: 'block', scaleX: 0, transformOrigin: 'left center', opacity: 1 })
          .to(line, { scaleX: 1, duration: 0.24, ease: 'power3.inOut' }, 0)
          .to(
            veil,
            {
              clipPath: 'inset(0% 0% 100% 0%)',
              opacity: 0,
              duration: 0.42,
              ease: 'power3.out',
            },
            0.06
          )
          .to(line, { opacity: 0, duration: 0.2, ease: 'power2.out' }, 0.3)
          .set([veil, line], { display: 'none' });
      });

      return () => mm.revert();
    },
    { scope: containerRef, revertOnUpdate: true, dependencies: [routeKey] }
  );

  return (
    <div
      ref={containerRef}
      className="pointer-events-none fixed inset-0 z-[80]"
      aria-hidden="true"
    >
      <div
        ref={veilRef}
        className="hidden absolute inset-0 bg-[#171717]"
      />
      <div
        ref={lineRef}
        className="hidden absolute top-0 left-0 right-0 h-[2px] bg-[#B99A68]"
      />
    </div>
  );
};
