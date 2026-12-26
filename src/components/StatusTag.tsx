import React from 'react';
import { CrmTone, getToneBadgeStyle } from '../lib/crmTheme';

interface StatusTagProps {
  tone: CrmTone;
  label?: string;
  compact?: boolean;
  showDot?: boolean;
  className?: string;
}

/**
 * Editorial, crisp rectangular status/stage indicator aligned with the public storefront's
 * 4px radius geometry (zero candy pills, WCAG AA tonal contrast, explicit text label).
 */
export const StatusTag: React.FC<StatusTagProps> = ({
  tone,
  label,
  compact = false,
  showDot = false,
  className = '',
}) => {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[4px] border font-medium whitespace-nowrap transition-colors duration-200 ${
        compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[11px]'
      } ${className}`}
      style={getToneBadgeStyle(tone)}
    >
      {showDot && (
        <span
          className="w-1.5 h-1.5 rounded-full shrink-0"
          style={{ backgroundColor: tone.accent }}
          aria-hidden="true"
        />
      )}
      <span>{label ?? tone.label}</span>
    </span>
  );
};
