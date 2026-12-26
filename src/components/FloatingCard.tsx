import React from 'react';
import { TiltCard, type TiltCardProps } from './TiltCard';

interface FloatingCardProps extends TiltCardProps {
  /** Vertical idle float travel in pixels (default 7px). */
  amplitude?: number;
  /** Full float cycle duration in seconds (default 5.6s). */
  duration?: number;
  /** Phase offset in seconds so sibling cards drift organically out of sync. */
  offset?: number;
}

/**
 * Reusable ambient floating 3D card built on TiltCard.
 * Smoothly bobs on desktop fine-pointer devices while staying grounded on mobile
 * and honoring prefers-reduced-motion.
 */
export const FloatingCard: React.FC<FloatingCardProps> = ({
  children,
  amplitude = 7,
  duration = 5.6,
  offset = 0,
  maxTilt = 6,
  scaleOnHover = 1.02,
  ...rest
}) => (
  <TiltCard
    {...rest}
    float
    floatAmplitude={amplitude}
    floatDuration={duration}
    floatOffset={offset}
    maxTilt={maxTilt}
    scaleOnHover={scaleOnHover}
  >
    {children}
  </TiltCard>
);
