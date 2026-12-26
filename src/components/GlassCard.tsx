import React from 'react';
import { TiltCard, type TiltCardProps } from './TiltCard';

export type GlassVariant = 'dark' | 'light' | 'champagne';
export type GlassBlur = 'sm' | 'md' | 'lg';

interface GlassCardProps extends Omit<TiltCardProps, 'tone'> {
  /** Surface translucency palette (default "dark" for hero/obsidian bands). */
  variant?: GlassVariant;
  /** Backdrop frosted blur intensity (default "md"). */
  blur?: GlassBlur;
}

const VARIANT_CLASSES: Record<GlassVariant, string> = {
  dark: 'bg-[#171717]/72 border border-white/15 text-white shadow-[0_24px_60px_-24px_rgba(0,0,0,0.6)]',
  light:
    'bg-white/72 border border-[#E8E3DA]/90 text-[#171717] shadow-[0_20px_50px_-24px_rgba(23,23,23,0.18)]',
  champagne:
    'bg-[#231F19]/72 border border-[#B99A68]/35 text-white shadow-[0_24px_60px_-24px_rgba(23,23,23,0.55)]',
};

const BLUR_CLASSES: Record<GlassBlur, string> = {
  sm: 'backdrop-blur-sm',
  md: 'backdrop-blur-md',
  lg: 'backdrop-blur-xl',
};

/**
 * Reusable frosted glass 3D card built on TiltCard.
 * Features translucent layering, hairline specular bevel, mouse-following spotlight,
 * and automatic flat degradation on touch/mobile or reduced motion.
 */
export const GlassCard: React.FC<GlassCardProps> = ({
  children,
  variant = 'dark',
  blur = 'md',
  maxTilt = 7.5,
  scaleOnHover = 1.025,
  className = '',
  glareColor,
  borderGlowColor,
  ...rest
}) => {
  const defaultGlare =
    variant === 'light' ? 'rgba(255, 255, 255, 0.55)' : 'rgba(214, 184, 128, 0.24)';
  const defaultRim =
    variant === 'champagne'
      ? 'rgba(214, 184, 128, 0.72)'
      : variant === 'light'
      ? 'rgba(185, 154, 104, 0.52)'
      : 'rgba(255, 255, 255, 0.42)';

  return (
    <TiltCard
      {...rest}
      tone={variant === 'light' ? 'light' : 'glass'}
      maxTilt={maxTilt}
      scaleOnHover={scaleOnHover}
      glareColor={glareColor ?? defaultGlare}
      borderGlowColor={borderGlowColor ?? defaultRim}
      className={`overflow-hidden ${BLUR_CLASSES[blur]} ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {/* Subtle top-edge frosted bevel reflection */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 h-px ${
          variant === 'light'
            ? 'bg-gradient-to-r from-transparent via-white/90 to-transparent'
            : 'bg-gradient-to-r from-transparent via-white/30 to-transparent'
        }`}
      />
      {children}
    </TiltCard>
  );
};
