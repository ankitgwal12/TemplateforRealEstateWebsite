import React from 'react';
import { ArrowUpRight } from 'lucide-react';

export interface CrmKpiCardProps {
  label: string;
  value: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>;
  accentColor?: string;
  subtitleColor?: string;
  onClick?: () => void;
}

/**
 * Architectural KPI tile used across the Aurelia Estates Agency CRM.
 * Supports optional click-through navigation while preserving single-elevation hairline discipline.
 */
export const CrmKpiCard: React.FC<CrmKpiCardProps> = ({
  label,
  value,
  subtitle,
  icon: Icon,
  accentColor = '#171717',
  subtitleColor = '#77736D',
  onClick,
}) => {
  const sharedClass =
    'lux-card-interactive group relative overflow-hidden p-5 rounded-[6px] bg-white border border-[#E8E3DA] flex flex-col gap-2 text-left w-full';

  const content = (
    <>
      <span
        className="absolute top-0 inset-x-0 h-[2px]"
        style={{ backgroundColor: accentColor }}
        aria-hidden="true"
      />
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6B665F] truncate">
          {label}
        </span>
        <span
          className="w-8 h-8 rounded-[4px] flex items-center justify-center border border-[#EFECE6] bg-[#FAF8F4] shrink-0"
          style={{ color: accentColor }}
        >
          <Icon className="w-4 h-4" aria-hidden="true" />
        </span>
      </div>
      <p className="font-display text-[30px] leading-none font-medium text-[#171717] tabular-nums mt-0.5">
        {value}
      </p>
      <div className="flex items-center justify-between gap-2 pt-0.5">
        <span
          className="text-[11px] font-medium tabular-nums truncate"
          style={{ color: subtitleColor }}
        >
          {subtitle}
        </span>
        {onClick && (
          <ArrowUpRight
            className="w-3.5 h-3.5 text-[#969087] group-hover:text-[#171717] transition-colors shrink-0"
            aria-hidden="true"
          />
        )}
      </div>
    </>
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={`${sharedClass} cursor-pointer`}>
        {content}
      </button>
    );
  }

  return <div className={sharedClass}>{content}</div>;
};
