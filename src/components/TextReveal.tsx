import React, { useMemo, useRef } from 'react';
import { gsap, useGSAP } from '../hooks/useScrollAnimation';

export type TextRevealMode = 'mask' | 'lines' | 'words' | 'blur';

interface TextRevealProps {
  children: React.ReactNode;
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'p' | 'span' | 'div';
  mode?: TextRevealMode;
  className?: string;
  delay?: number;
  duration?: number;
  stagger?: number;
  y?: number;
  start?: string;
  once?: boolean;
  /** CSS selector used when mode="lines" to reveal child line nodes sequentially. */
  lineSelector?: string;
}

/**
 * Reusable editorial text reveal component supporting clip-path mask, staggered lines,
 * accessible word split, and blur-to-focus entrances via @gsap/react (useGSAP) + ScrollTrigger.
 */
export const TextReveal: React.FC<TextRevealProps> = ({
  children,
  as: Tag = 'div',
  mode = 'mask',
  className = '',
  delay = 0,
  duration = 0.85,
  stagger = 0.06,
  y = 22,
  start = 'top 90%',
  once = true,
  lineSelector = '.reveal-line',
}) => {
  const ref = useRef<HTMLElement | null>(null);
  const plainString = typeof children === 'string' ? children : null;

  const words = useMemo(() => {
    if (mode !== 'words' || plainString === null) return null;
    return plainString.split(/\s+/).filter(Boolean);
  }, [mode, plainString]);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;

      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        if (mode === 'words' && words && words.length > 0) {
          const wordNodes = el.querySelectorAll('[data-text-word]');
          if (wordNodes.length === 0) return;

          gsap.fromTo(
            wordNodes,
            { yPercent: 105, opacity: 0 },
            {
              yPercent: 0,
              opacity: 1,
              duration,
              delay,
              stagger,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
              scrollTrigger: { trigger: el, start, once },
            }
          );
          return;
        }

        if (mode === 'lines') {
          const nodes = el.querySelectorAll(lineSelector);
          const targets = nodes.length > 0 ? nodes : [el];

          gsap.fromTo(
            targets,
            { opacity: 0, y, filter: 'blur(4px)' },
            {
              opacity: 1,
              y: 0,
              filter: 'blur(0px)',
              duration,
              delay,
              stagger: nodes.length > 0 ? stagger : 0,
              ease: 'power3.out',
              clearProps: 'filter,transform,opacity',
              scrollTrigger: { trigger: el, start, once },
            }
          );
          return;
        }

        if (mode === 'blur') {
          gsap.fromTo(
            el,
            { opacity: 0, y: Math.min(y, 18), filter: 'blur(5px)' },
            {
              opacity: 1,
              y: 0,
              filter: 'blur(0px)',
              duration,
              delay,
              ease: 'power3.out',
              clearProps: 'filter,transform,opacity',
              scrollTrigger: { trigger: el, start, once },
            }
          );
          return;
        }

        // Default: editorial clip-path mask lift
        gsap.fromTo(
          el,
          { opacity: 0, y, clipPath: 'inset(0 0 100% 0)' },
          {
            opacity: 1,
            y: 0,
            clipPath: 'inset(0 0 0% 0)',
            duration,
            delay,
            ease: 'power3.out',
            clearProps: 'clipPath,transform,opacity',
            scrollTrigger: { trigger: el, start, once },
          }
        );
      });

      return () => mm.revert();
    },
    {
      scope: ref,
      revertOnUpdate: true,
      dependencies: [mode, delay, duration, stagger, y, start, once, lineSelector, plainString],
    }
  );

  if (mode === 'words' && words && plainString !== null) {
    return (
      <Tag ref={ref as React.RefObject<never>} className={className} aria-label={plainString}>
        {words.map((word, index) => (
          <span
            key={`${word}-${index}`}
            aria-hidden="true"
            className="inline-block overflow-hidden align-bottom mr-[0.26em] last:mr-0"
          >
            <span data-text-word className="inline-block will-change-transform">
              {word}
            </span>
          </span>
        ))}
      </Tag>
    );
  }

  return (
    <Tag ref={ref as React.RefObject<never>} className={className}>
      {children}
    </Tag>
  );
};
