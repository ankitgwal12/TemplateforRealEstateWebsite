import React from 'react';
import { TiltCard, TiltLayer, type TiltSurfaceTone } from './TiltCard';

interface InteractiveFeatureCardProps {
  /** Icon node rendered in the top depth layer. */
  icon?: React.ReactNode;
  /** Optional editorial index (e.g. "01") shown on the right of the header row. */
  index?: string;
  /** Card title. */
  title: string;
  /** Supporting description. */
  description: string;
  /** Optional bottom metric or footer node (e.g. AnimatedCounter). */
  metric?: React.ReactNode;
  tone?: TiltSurfaceTone;
  float?: boolean;
  floatOffset?: number;
  maxTilt?: number;
  scaleOnHover?: number;
  className?: string;
  onClick?: () => void;
  ariaLabel?: string;
}

/**
 * Reusable interactive 3D feature card with layered translateZ icon, heading, body,
 * and optional metric footer. Supports light, dark, and glass surfaces cleanly.
 */
export const InteractiveFeatureCard: React.FC<InteractiveFeatureCardProps> = ({
  icon,
  index,
  title,
  description,
  metric,
  tone = 'light',
  float = false,
  floatOffset = 0,
  maxTilt = 6,
  scaleOnHover = 1.02,
  className = '',
  onClick,
  ariaLabel,
}) => {
  const isDark = tone === 'dark' || tone === 'glass';

  return (
    <TiltCard
      tone={tone}
      float={float}
      floatOffset={floatOffset}
      maxTilt={maxTilt}
      scaleOnHover={scaleOnHover}
      onClick={onClick}
      ariaLabel={ariaLabel}
      className={`h-full border p-7 flex flex-col gap-3.5 transition-colors duration-300 ${
        isDark
          ? 'bg-white/[0.025] border-white/10 text-white hover:border-[#B99A68]/50'
          : 'bg-white border-[#E8E3DA] text-[#171717] hover:border-[#B99A68]/65'
      } ${className}`}
    >
      {(icon || index) && (
        <TiltLayer
          depth={20}
          className="flex items-center justify-between gap-3"
        >
          {icon &&
            (isDark ? (
              <span className="text-[#B99A68] shrink-0">{icon}</span>
            ) : (
              <div className="w-10 h-10 bg-[#F7F5F0] border border-[#E8E3DA] flex items-center justify-center shrink-0">
                {icon}
              </div>
            ))}
          {index && (
            <span
              className={`font-console-mono text-xs tracking-widest tabular-nums ${
                isDark ? 'text-[#B99A68]/75' : 'text-[#77736D]'
              }`}
            >
              {index}
            </span>
          )}
        </TiltLayer>
      )}

      <TiltLayer depth={14}>
        <p
          className={`font-display text-xl font-medium leading-snug ${
            isDark ? 'text-white' : 'text-[#171717]'
          }`}
        >
          {title}
        </p>
      </TiltLayer>

      <TiltLayer depth={8}>
        <p
          className={`text-sm leading-relaxed ${
            isDark ? 'text-white/65' : 'text-[#77736D]'
          }`}
        >
          {description}
        </p>
      </TiltLayer>

      {metric && (
        <TiltLayer depth={12} className="mt-auto">
          <div
            className={`text-xs font-console-mono pt-3 border-t tabular-nums ${
              isDark
                ? 'border-white/10 text-[#E8E3DA]'
                : 'border-[#E8E3DA] text-[#171717]'
            }`}
          >
            {metric}
          </div>
        </TiltLayer>
      )}
    </TiltCard>
  );
};
