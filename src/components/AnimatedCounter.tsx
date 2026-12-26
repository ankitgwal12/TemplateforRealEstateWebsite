import React, { useRef } from 'react';
import { gsap, useGSAP } from '../hooks/useScrollAnimation';

interface AnimatedCounterProps {
  /** Final numeric target value. */
  value: number;
  /** Optional prefix rendered before the number (e.g. "₹"). */
  prefix?: string;
  /** Optional suffix rendered after the number (e.g. "+", "%", " Cr+"). */
  suffix?: string;
  /** Decimal precision (default 0). */
  decimals?: number;
  /** Count-up duration in seconds (default 1.35s). */
  duration?: number;
  /** Delay before counting begins in seconds (default 0). */
  delay?: number;
  /** ScrollTrigger start position (default "top 88%"). */
  start?: string;
  className?: string;
}

function formatNumber(n: number, decimals: number): string {
  if (decimals > 0) {
    return n.toLocaleString('en-IN', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  }
  return Math.round(n).toLocaleString('en-IN');
}

/**
 * Zero-rerender GSAP ScrollTrigger number counter.
 * Updates DOM text directly at 60fps, respects prefers-reduced-motion,
 * and cleans up cleanly under React Strict Mode.
 */
export const AnimatedCounter: React.FC<AnimatedCounterProps> = ({
  value,
  prefix = '',
  suffix = '',
  decimals = 0,
  duration = 1.35,
  delay = 0,
  start = 'top 88%',
  className = '',
}) => {
  const spanRef = useRef<HTMLSpanElement | null>(null);
  const formattedFinal = `${prefix}${formatNumber(value, decimals)}${suffix}`;

  useGSAP(
    () => {
      const el = spanRef.current;
      if (!el) return;

      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const counter = { current: 0 };
        el.textContent = `${prefix}${formatNumber(0, decimals)}${suffix}`;

        gsap.to(counter, {
          current: value,
          duration,
          delay,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: el,
            start,
            once: true,
          },
          onUpdate: () => {
            el.textContent = `${prefix}${formatNumber(counter.current, decimals)}${suffix}`;
          },
          onComplete: () => {
            el.textContent = formattedFinal;
          },
        });
      });

      mm.add('(prefers-reduced-motion: reduce)', () => {
        el.textContent = formattedFinal;
      });

      return () => mm.revert();
    },
    {
      scope: spanRef,
      revertOnUpdate: true,
      dependencies: [value, prefix, suffix, decimals, duration, delay, start, formattedFinal],
    }
  );

  return (
    <span ref={spanRef} className={`tabular-nums ${className}`}>
      {formattedFinal}
    </span>
  );
};
