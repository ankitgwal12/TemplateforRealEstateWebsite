import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import type { ListingStatus } from '../types';
import {
  LISTING_STATUS_OPTIONS,
  getListingStatusTone,
  getToneBadgeStyle,
} from '../lib/crmTheme';

interface ListingStatusSelectProps {
  value: ListingStatus;
  onChange: (nextStatus: ListingStatus) => void | Promise<void>;
  ariaLabel: string;
  isUpdating?: boolean;
  disabled?: boolean;
}

interface MenuCoords {
  top: number;
  left: number;
  openUpward: boolean;
}

const MENU_WIDTH = 224;
const ESTIMATED_MENU_HEIGHT = 296;

/**
 * Editorial portal-backed status selector for Agency CRM listings.
 * Avoids native <select> option contrast bugs (notably dark-on-dark/white-on-white for "Sold")
 * and prevents clipping inside horizontally scrolling table containers.
 */
export const ListingStatusSelect: React.FC<ListingStatusSelectProps> = ({
  value,
  onChange,
  ariaLabel,
  isUpdating = false,
  disabled = false,
}) => {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(() =>
    Math.max(
      0,
      LISTING_STATUS_OPTIONS.findIndex((opt) => opt.value === value)
    )
  );
  const [coords, setCoords] = useState<MenuCoords>({ top: 0, left: 0, openUpward: false });

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const tone = getListingStatusTone(value);
  const isSold = value === 'Sold';

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const openUpward = spaceBelow < ESTIMATED_MENU_HEIGHT && spaceAbove > spaceBelow;

    const preferredLeft = rect.right - MENU_WIDTH;
    const maxLeft = window.innerWidth - MENU_WIDTH - 12;
    const left = Math.max(12, Math.min(preferredLeft, maxLeft));

    const top = openUpward ? rect.top - 6 : rect.bottom + 6;
    setCoords({ top, left, openUpward });
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;

    const idx = LISTING_STATUS_OPTIONS.findIndex((opt) => opt.value === value);
    setActiveIndex(idx >= 0 ? idx : 0);

    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    };

    const handleScrollOrResize = () => {
      updatePosition();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (prev + 1) % LISTING_STATUS_OPTIONS.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex(
          (prev) => (prev - 1 + LISTING_STATUS_OPTIONS.length) % LISTING_STATUS_OPTIONS.length
        );
      } else if (e.key === 'Enter' || e.key === ' ') {
        const option = LISTING_STATUS_OPTIONS[activeIndex];
        if (option) {
          e.preventDefault();
          setOpen(false);
          if (option.value !== value) {
            void onChange(option.value);
          }
          triggerRef.current?.focus();
        }
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, activeIndex, onChange, updatePosition, value]);

  const handleSelect = (next: ListingStatus) => {
    setOpen(false);
    if (next !== value) {
      void onChange(next);
    }
    triggerRef.current?.focus();
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled || isUpdating}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={(e) => {
          e.stopPropagation();
          if (!disabled && !isUpdating) {
            setOpen((prev) => !prev);
          }
        }}
        className={`w-[164px] h-[30px] px-2.5 rounded-[4px] border inline-flex items-center justify-between gap-2 text-[11px] font-medium whitespace-nowrap transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B99A68] focus-visible:ring-offset-1 ${
          disabled || isUpdating
            ? 'opacity-75 cursor-wait'
            : 'cursor-pointer hover:brightness-[0.97]'
        }`}
        style={getToneBadgeStyle(tone)}
      >
        <span className="inline-flex items-center gap-2 min-w-0">
          {isUpdating ? (
            <span
              className="w-2.5 h-2.5 rounded-full border-[1.5px] border-current border-t-transparent animate-spin shrink-0"
              aria-hidden="true"
            />
          ) : (
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                isSold ? 'ring-1 ring-[#B99A68]/60' : ''
              }`}
              style={{ backgroundColor: tone.accent }}
              aria-hidden="true"
            />
          )}
          <span className="truncate">{tone.label}</span>
        </span>
        <span
          className={`material-symbols-outlined text-[15px] leading-none shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
          style={{ opacity: isSold ? 0.85 : 0.7 }}
          aria-hidden="true"
        >
          expand_more
        </span>
      </button>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                ref={menuRef}
                role="listbox"
                aria-label={ariaLabel}
                initial={{ opacity: 0, y: coords.openUpward ? 6 : -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: coords.openUpward ? 4 : -4, scale: 0.98 }}
                transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                className="fixed z-[120] bg-white border border-[#E8E3DA] rounded-[6px] shadow-[0_16px_40px_-10px_rgba(23,23,23,0.22)] py-1.5"
                style={{
                  width: `${MENU_WIDTH}px`,
                  left: `${coords.left}px`,
                  ...(coords.openUpward
                    ? { bottom: `${window.innerHeight - coords.top}px` }
                    : { top: `${coords.top}px` }),
                }}
              >
                <div className="px-3 py-1.5 border-b border-[#EFECE6] mb-1">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#77736D]">
                    Update Listing Status
                  </p>
                </div>
                {LISTING_STATUS_OPTIONS.map((opt, idx) => {
                  const optTone = getListingStatusTone(opt.value);
                  const isSelected = opt.value === value;
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelect(opt.value);
                      }}
                      className={`w-full px-3 py-2 text-left flex items-center gap-2.5 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#F7F1E5]'
                          : isActive
                            ? 'bg-[#F7F5F0]'
                            : 'bg-white'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{
                          backgroundColor: opt.tabDot,
                          boxShadow:
                            opt.value === 'Sold' ? '0 0 0 1.5px #B99A68' : undefined,
                        }}
                        aria-hidden="true"
                      />
                      <span className="flex-1 min-w-0">
                        <span
                          className="block text-[12px] font-medium leading-tight truncate"
                          style={{ color: isSelected ? '#171717' : optTone.text === '#F7F5F0' ? '#171717' : '#222222' }}
                        >
                          {opt.label}
                        </span>
                        <span className="block text-[10px] text-[#77736D] leading-tight mt-0.5 truncate">
                          {opt.description}
                        </span>
                      </span>
                      {isSelected && (
                        <span
                          className="material-symbols-outlined text-[16px] text-[#755928] shrink-0"
                          aria-hidden="true"
                        >
                          check
                        </span>
                      )}
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
};
