import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionStyle,
} from 'motion/react';

export type TiltSurfaceTone = 'light' | 'dark' | 'glass';

const TiltDepthContext = createContext<boolean>(false);

export interface TiltCardProps {
  children: React.ReactNode;
  className?: string;
  /** Maximum rotation angle in degrees on desktop fine pointers (default 6.5°). */
  maxTilt?: number;
  /** CSS perspective distance in pixels (default 1200). */
  perspective?: number;
  /** Radius in pixels for the mouse-following spotlight gradient (default 400). */
  spotlightRadius?: number;
  glareColor?: string;
  borderGlowColor?: string;
  scaleOnHover?: number;
  float?: boolean;
  floatAmplitude?: number;
  floatDuration?: number;
  floatOffset?: number;
  tone?: TiltSurfaceTone;
  /** Optional smooth entrance reveal when the card scrolls into view. */
  reveal?: boolean;
  revealDelay?: number;
  onClick?: () => void;
  ariaLabel?: string;
}

/**
 * Child helper for true layered Z-depth inside any 3D card component.
 * Automatically disables translateZ on touch/mobile devices and under reduced motion
 * so cards stay crisp and flat where 3D perspective is inactive.
 */
export const TiltLayer: React.FC<{
  children: React.ReactNode;
  depth?: number;
  className?: string;
}> = ({ children, depth = 18, className = '' }) => {
  const depthActive = useContext(TiltDepthContext);
  return (
    <div
      className={className}
      style={
        depthActive
          ? {
              transform: `translateZ(${depth}px)`,
              transformStyle: 'preserve-3d',
            }
          : undefined
      }
    >
      {children}
    </div>
  );
};

/**
 * Premium interactive 3D card powered by React, Motion springs, and CSS 3D transforms.
 * - Mouse-position perspective tilt with subtle realistic inertia
 * - Context-aware layered translateZ depth via <TiltLayer />
 * - Dynamic direction-aware floating elevation shadow
 * - Dual-layer lighting (soft radial spotlight + perimeter rim glow)
 * - Optional organic floating idle animation
 * - Touch-friendly tap micro-feedback on mobile (never hijacks scrolling)
 * - Full keyboard accessibility and live prefers-reduced-motion cleanup
 */
export const TiltCard: React.FC<TiltCardProps> = ({
  children,
  className = '',
  maxTilt = 6.5,
  perspective = 1200,
  spotlightRadius = 400,
  glareColor,
  borderGlowColor,
  scaleOnHover = 1.018,
  float = false,
  floatAmplitude = 6,
  floatDuration = 5.6,
  floatOffset = 0,
  tone = 'light',
  reveal = false,
  revealDelay = 0,
  onClick,
  ariaLabel,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [tiltEnabled, setTiltEnabled] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const rm = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => {
      setReducedMotion(rm.matches);
      setTiltEnabled(mq.matches && !rm.matches && window.innerWidth >= 768);
    };
    update();
    mq.addEventListener('change', update);
    rm.addEventListener('change', update);
    window.addEventListener('resize', update);
    return () => {
      mq.removeEventListener('change', update);
      rm.removeEventListener('change', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  const rawX = useMotionValue(0.5);
  const rawY = useMotionValue(0.5);
  const hoverScale = useMotionValue(1);
  const hoverShadow = useMotionValue(0);

  const springConfig = { stiffness: 230, damping: 24, mass: 0.65 };
  const smoothX = useSpring(rawX, springConfig);
  const smoothY = useSpring(rawY, springConfig);
  const smoothScale = useSpring(hoverScale, { stiffness: 310, damping: 26 });
  const smoothShadow = useSpring(hoverShadow, { stiffness: 210, damping: 24 });

  const rotateX = useTransform(smoothY, [0, 1], [maxTilt, -maxTilt]);
  const rotateY = useTransform(smoothX, [0, 1], [-maxTilt, maxTilt]);
  const shadowX = useTransform(smoothX, [0, 1], [14, -14]);
  const shadowY = useTransform(smoothY, [0, 1], [14, -2]);
  const shadowOpacity = useTransform(
    smoothShadow,
    [0, 1],
    [tone === 'dark' ? 0.14 : 0.06, tone === 'dark' ? 0.46 : 0.22]
  );

  const resolvedGlare =
    glareColor ??
    (tone === 'dark' || tone === 'glass'
      ? 'rgba(185, 154, 104, 0.22)'
      : 'rgba(185, 154, 104, 0.15)');
  const resolvedRim =
    borderGlowColor ??
    (tone === 'dark' || tone === 'glass'
      ? 'rgba(214, 184, 128, 0.54)'
      : 'rgba(185, 154, 104, 0.48)');

  const updateSpotlight = useCallback((clientX: number, clientY: number) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const px = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const py = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
    rawX.set(px);
    rawY.set(py);
    el.style.setProperty('--mx', `${(px * 100).toFixed(2)}%`);
    el.style.setProperty('--my', `${(py * 100).toFixed(2)}%`);
    el.style.setProperty('--glare-opacity', '1');
  }, [rawX, rawY]);

  const resetPointer = useCallback(() => {
    rawX.set(0.5);
    rawY.set(0.5);
    hoverScale.set(1);
    hoverShadow.set(0);
    const el = ref.current;
    if (el) {
      el.style.setProperty('--glare-opacity', '0');
    }
  }, [rawX, rawY, hoverScale, hoverShadow]);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!tiltEnabled || e.pointerType !== 'mouse') return;
      updateSpotlight(e.clientX, e.clientY);
    },
    [tiltEnabled, updateSpotlight]
  );

  const handlePointerEnter = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!tiltEnabled || e.pointerType !== 'mouse') return;
      hoverScale.set(scaleOnHover);
      hoverShadow.set(1);
    },
    [tiltEnabled, hoverScale, hoverShadow, scaleOnHover]
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (reducedMotion) return;
      if (e.pointerType !== 'mouse') {
        const el = ref.current;
        if (el) {
          const rect = el.getBoundingClientRect();
          const px = rect.width ? ((e.clientX - rect.left) / rect.width) * 100 : 50;
          const py = rect.height ? ((e.clientY - rect.top) / rect.height) * 100 : 50;
          el.style.setProperty('--mx', `${px.toFixed(1)}%`);
          el.style.setProperty('--my', `${py.toFixed(1)}%`);
          el.style.setProperty('--glare-opacity', '0.65');
        }
      }
    },
    [reducedMotion]
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.pointerType !== 'mouse') {
        const el = ref.current;
        if (el) el.style.setProperty('--glare-opacity', '0');
      }
    },
    []
  );

  // Clear CSS vars if pointer leaves window or component disables tilt
  useEffect(() => {
    if (!tiltEnabled) resetPointer();
  }, [tiltEnabled, resetPointer]);

  const cardMotionStyle: MotionStyle = {
    rotateX: tiltEnabled ? rotateX : 0,
    rotateY: tiltEnabled ? rotateY : 0,
    scale: tiltEnabled ? smoothScale : 1,
    transformStyle: tiltEnabled ? 'preserve-3d' : 'flat',
    '--mx': '50%',
    '--my': '50%',
    '--glare-opacity': '0',
  } as MotionStyle;

  return (
    <TiltDepthContext.Provider value={tiltEnabled}>
      <motion.div
        className="relative h-full"
        style={tiltEnabled ? { perspective } : undefined}
        initial={
          reveal && !reducedMotion
            ? float
              ? { opacity: 0 }
              : { opacity: 0, y: 20 }
            : undefined
        }
        whileInView={
          reveal && !reducedMotion
            ? float
              ? { opacity: 1 }
              : { opacity: 1, y: 0 }
            : undefined
        }
        viewport={reveal ? { once: true, amount: 0.14 } : undefined}
        animate={float && tiltEnabled ? { y: [0, -floatAmplitude, 0] } : undefined}
        transition={
          float && tiltEnabled
            ? {
                y: {
                  duration: floatDuration,
                  repeat: Infinity,
                  ease: 'easeInOut',
                  delay: floatOffset,
                },
                opacity: { duration: 0.65, delay: revealDelay, ease: [0.22, 1, 0.36, 1] },
              }
            : { duration: 0.65, delay: revealDelay, ease: [0.22, 1, 0.36, 1] }
        }
      >
        {/* Dynamic direction-aware elevation shadow */}
        {tiltEnabled && (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-3 -bottom-2.5 top-3 -z-10 rounded-[inherit] blur-2xl"
            style={{
              x: shadowX,
              y: shadowY,
              opacity: shadowOpacity,
              backgroundColor: tone === 'dark' ? '#000000' : '#171717',
            }}
          />
        )}

        <motion.div
          ref={ref}
          role={onClick ? 'button' : undefined}
          tabIndex={onClick ? 0 : undefined}
          aria-label={ariaLabel}
          onClick={onClick}
          onKeyDown={
            onClick
              ? (e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onClick();
                  }
                }
              : undefined
          }
          onPointerMove={handlePointerMove}
          onPointerEnter={handlePointerEnter}
          onPointerLeave={resetPointer}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          whileTap={onClick && !reducedMotion ? { scale: 0.985 } : undefined}
          style={cardMotionStyle}
          className={`relative will-change-transform ${
            onClick
              ? 'cursor-pointer focus-visible:outline-2 focus-visible:outline-[#B99A68] focus-visible:outline-offset-2'
              : ''
          } ${className}`}
        >
          {children}

          {/* Mouse-following surface spotlight (also gently flashes on touch tap) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-300"
            style={{
              opacity: 'var(--glare-opacity, 0)',
              background: `radial-gradient(${spotlightRadius}px circle at var(--mx, 50%) var(--my, 50%), ${resolvedGlare}, transparent 62%)`,
            }}
          />

          {/* Cursor-tracked dynamic rim lighting border */}
          {tiltEnabled && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-300"
              style={{
                opacity: 'var(--glare-opacity, 0)',
                padding: '1px',
                background: `radial-gradient(${Math.round(spotlightRadius * 0.7)}px circle at var(--mx, 50%) var(--my, 50%), ${resolvedRim}, transparent 65%)`,
                WebkitMask:
                  'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                WebkitMaskComposite: 'xor',
                maskComposite: 'exclude',
              }}
            />
          )}
        </motion.div>
      </motion.div>
    </TiltDepthContext.Provider>
  );
};
