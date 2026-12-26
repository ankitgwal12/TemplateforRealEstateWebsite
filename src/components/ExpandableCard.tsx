import React, { useId, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Minus } from 'lucide-react';
import { TiltCard, TiltLayer, type TiltSurfaceTone } from './TiltCard';
import { usePrefersReducedMotion } from '../hooks/useScrollAnimation';

interface ExpandableCardProps {
  /** Optional editorial index (e.g. "01"). */
  index?: string;
  /** Optional icon rendered alongside the index. */
  icon?: React.ReactNode;
  /** Primary card title. */
  title: string;
  /** Concise summary shown in both collapsed and expanded states. */
  summary: string;
  /** Detailed body revealed smoothly on click/expand. */
  children: React.ReactNode;
  /** Controlled expanded state. Omit to use internal uncontrolled state. */
  expanded?: boolean;
  /** Default expanded state when uncontrolled (default false). */
  defaultExpanded?: boolean;
  /** Toggle callback for controlled or observational usage. */
  onToggle?: (nextExpanded: boolean) => void;
  tone?: TiltSurfaceTone;
  maxTilt?: number;
  scaleOnHover?: number;
  className?: string;
}

/**
 * Reusable click-to-expand interactive 3D card built on TiltCard & Motion AnimatePresence.
 * Features keyboard accessibility (aria-expanded / aria-controls), smooth height & opacity
 * reveal, rotating +/- toggle affordance, and layered translateZ depth on desktop.
 */
export const ExpandableCard: React.FC<ExpandableCardProps> = ({
  index,
  icon,
  title,
  summary,
  children,
  expanded,
  defaultExpanded = false,
  onToggle,
  tone = 'light',
  maxTilt = 5.5,
  scaleOnHover = 1.015,
  className = '',
}) => {
  const reducedMotion = usePrefersReducedMotion();
  const panelId = useId();
  const [internalOpen, setInternalOpen] = useState(defaultExpanded);

  const isControlled = typeof expanded === 'boolean';
  const isOpen = isControlled ? expanded : internalOpen;

  const handleToggle = () => {
    const next = !isOpen;
    if (!isControlled) setInternalOpen(next);
    onToggle?.(next);
  };

  const isDark = tone === 'dark' || tone === 'glass';

  return (
    <TiltCard
      tone={tone}
      maxTilt={maxTilt}
      scaleOnHover={scaleOnHover}
      glareColor={isDark ? 'rgba(185, 154, 104, 0.2)' : 'rgba(185, 154, 104, 0.16)'}
      className={`h-full border transition-colors duration-300 ${
        isDark
          ? isOpen
            ? 'bg-white/[0.06] border-[#B99A68]'
            : 'bg-white/[0.03] border-white/12 hover:border-[#B99A68]/60'
          : isOpen
          ? 'bg-white border-[#B99A68] shadow-[0_18px_40px_-24px_rgba(23,23,23,0.16)]'
          : 'bg-white/88 border-[#E8E3DA] hover:border-[#B99A68]/70'
      } ${className}`}
    >
      <button
        type="button"
        onClick={handleToggle}
        aria-expanded={isOpen}
        aria-controls={panelId}
        className="w-full p-7 lg:p-8 text-left flex flex-col gap-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#B99A68] focus-visible:outline-offset-[-2px]"
      >
        <TiltLayer depth={20} className="flex items-start justify-between gap-4 w-full">
          <div className="flex items-center gap-3">
            {icon}
            {index && (
              <span
                className={`font-console-mono text-xs tabular-nums ${
                  isDark ? 'text-white/60' : 'text-[#77736D]'
                }`}
              >
                {index}.
              </span>
            )}
          </div>
          <motion.span
            animate={reducedMotion ? undefined : { rotate: isOpen ? 180 : 0 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className={`w-8 h-8 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
              isOpen
                ? 'border-[#B99A68] text-[#B99A68]'
                : isDark
                ? 'border-white/20 text-white/80'
                : 'border-[#E8E3DA] text-[#171717]'
            }`}
          >
            {isOpen ? (
              <Minus className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </motion.span>
        </TiltLayer>

        <TiltLayer depth={14}>
          <h3
            className={`font-display text-2xl font-medium leading-snug ${
              isDark ? 'text-white' : 'text-[#171717]'
            }`}
          >
            {title}
          </h3>
          <p
            className={`text-sm leading-relaxed mt-2 ${
              isDark ? 'text-white/70' : 'text-[#77736D]'
            }`}
          >
            {summary}
          </p>
        </TiltLayer>

        <AnimatePresence initial={false}>
          {isOpen && (
            <motion.div
              id={panelId}
              key="expandable-body"
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
              transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden"
            >
              <div
                className={`pt-4 mt-2 border-t ${
                  isDark ? 'border-white/12' : 'border-[#E8E3DA]'
                }`}
              >
                {children}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </button>
    </TiltCard>
  );
};
