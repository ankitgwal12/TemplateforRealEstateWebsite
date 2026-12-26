import React from 'react';
import {
  useScrollAnimation,
  type ScrollAnimationPreset,
} from '../hooks/useScrollAnimation';

export type ScrollRevealDirection = 'up' | 'down' | 'left' | 'right' | 'none';

interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  as?: 'div' | 'section' | 'article' | 'header' | 'footer' | 'aside';
  direction?: ScrollRevealDirection;
  distance?: number;
  delay?: number;
  duration?: number;
  blur?: number;
  ease?: string;
  /** Optional CSS selector to stagger child elements instead of animating the wrapper itself. */
  staggerSelector?: string;
  stagger?: number;
  /** ScrollTrigger start position. Defaults to "top 86%". */
  start?: string;
  once?: boolean;
  /** Optional override to use any preset from useScrollAnimation. */
  preset?: ScrollAnimationPreset;
  disabled?: boolean;
}

const DIRECTION_TO_PRESET: Record<ScrollRevealDirection, ScrollAnimationPreset> = {
  up: 'fade-up',
  down: 'fade-down',
  left: 'fade-left',
  right: 'fade-right',
  none: 'fade',
};

/**
 * Reusable scroll-triggered reveal container powered by @gsap/react (useGSAP) & ScrollTrigger.
 * Strict Mode safe, respects prefers-reduced-motion, and clears inline styles after animating.
 */
export const ScrollReveal: React.FC<ScrollRevealProps> = ({
  children,
  className,
  style,
  as: Tag = 'div',
  direction = 'up',
  distance = 26,
  delay = 0,
  duration = 0.8,
  blur = 0,
  ease = 'power3.out',
  staggerSelector,
  stagger = 0.08,
  start = 'top 86%',
  once = true,
  preset,
  disabled = false,
}) => {
  const resolvedPreset = preset ?? DIRECTION_TO_PRESET[direction];

  const ref = useScrollAnimation<HTMLElement>({
    preset: resolvedPreset,
    distance,
    delay,
    duration,
    blur,
    ease,
    staggerSelector,
    stagger,
    start,
    once,
    disabled,
  });

  return (
    <Tag ref={ref as React.RefObject<never>} className={className} style={style}>
      {children}
    </Tag>
  );
};
