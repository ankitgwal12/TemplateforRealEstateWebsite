import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Bath,
  BedDouble,
  CheckCircle2,
  Images,
  MapPin,
  Maximize2,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { SafeImage } from './SafeImage';
import { formatPriceFromNumeric } from '../lib/utils';
import {
  computeCarpetEfficiency,
  computePricePerSqFtDisplay,
  type ReadinessIssue,
} from '../lib/propertyWizard';
import type { PropertyPurpose } from '../types';

interface PropertyWizardPreviewProps {
  title: string;
  code: string;
  purpose: PropertyPurpose;
  category: string;
  listingType: 'Resale' | 'New Project';
  city: string;
  locality: string;
  sector: string;
  society: string;
  configuration: string;
  bedrooms: number;
  bathrooms: number;
  carpetArea: number;
  superBuiltUpArea: number;
  priceNumeric: number;
  imageUrl: string;
  photoCount: number;
  amenitiesCount: number;
  isFeatured: boolean;
  issues: ReadinessIssue[];
  completedStepsCount: number;
  totalSteps: number;
  onJumpToStep: (stepIndex: number) => void;
}

const PURPOSE_LABEL: Record<PropertyPurpose, string> = {
  buy: 'For Sale',
  rent: 'For Rent',
  pg: 'Co-living',
  commercial: 'Commercial',
};

/**
 * Sticky editorial storefront preview + honest pre-publish checklist shown beside the Add Property wizard.
 */
export const PropertyWizardPreview: React.FC<PropertyWizardPreviewProps> = ({
  title,
  code,
  purpose,
  category,
  listingType,
  city,
  locality,
  sector,
  society,
  configuration,
  bedrooms,
  bathrooms,
  carpetArea,
  superBuiltUpArea,
  priceNumeric,
  imageUrl,
  photoCount,
  amenitiesCount,
  isFeatured,
  issues,
  completedStepsCount,
  totalSteps,
  onJumpToStep,
}) => {
  const priceDisplay =
    priceNumeric > 0 ? formatPriceFromNumeric(priceNumeric, purpose) : 'Price on Request';
  const rateDisplay = computePricePerSqFtDisplay(priceNumeric, carpetArea, purpose);
  const efficiency = computeCarpetEfficiency(carpetArea, superBuiltUpArea);
  const addressPreview = [sector, locality, city].filter(Boolean).join(', ');
  const errorCount = issues.filter((i) => i.severity === 'error').length;

  return (
    <div className="flex flex-col gap-4 xl:sticky xl:top-20">
      {/* Live Storefront Card Preview */}
      <section className="bg-white border border-[#E8E3DA] rounded-[6px] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#EFECE6] flex items-center justify-between gap-2 bg-[#FAF8F4]">
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#57534E]">
            Live Storefront Preview
          </span>
          <span className="text-[11px] font-mono text-[#77736D] tabular-nums">
            {completedStepsCount}/{totalSteps} ready
          </span>
        </div>

        {/* Cover Media */}
        <div className="relative aspect-[16/10] bg-[#EFECE6] overflow-hidden">
          <SafeImage
            src={imageUrl}
            alt={title || 'Property cover preview'}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />
          <div className="absolute top-3 left-3 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-white bg-[#171717]/80 backdrop-blur-[2px] px-2 py-1 rounded-[3px]">
            {isFeatured && <Star className="w-3 h-3 text-[#B99A68] fill-[#B99A68]" aria-hidden="true" />}
            <span>
              {isFeatured ? `Featured · ${PURPOSE_LABEL[purpose]}` : PURPOSE_LABEL[purpose]}
            </span>
          </div>
          <div className="absolute bottom-3 right-3 inline-flex items-center gap-1 text-[10px] font-mono text-white/95 bg-black/55 px-2 py-0.5 rounded-[3px] tabular-nums">
            <Images className="w-3 h-3" aria-hidden="true" />
            {photoCount}
          </div>
          <div className="absolute bottom-3 left-3 text-white">
            <p className="font-mono text-lg font-semibold leading-none tabular-nums">
              {priceDisplay}
            </p>
          </div>
        </div>

        {/* Card Copy */}
        <div className="p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 text-[11px] text-[#77736D]">
            <span className="truncate">{category} · {listingType}</span>
            <span className="font-mono shrink-0 text-[#755928] font-medium tabular-nums">
              {code || 'AE-NEW'}
            </span>
          </div>

          <div className="space-y-1">
            <h3 className="font-display text-xl leading-snug font-medium text-[#171717] line-clamp-2">
              {title.trim() || 'Untitled Residence Listing'}
            </h3>
            <p className="flex items-center gap-1.5 text-xs text-[#77736D] truncate">
              <MapPin className="w-3.5 h-3.5 text-[#B99A68] shrink-0" aria-hidden="true" />
              <span className="truncate">
                {society.trim() ? `${society.trim()} · ${addressPreview}` : addressPreview || 'Location not set'}
              </span>
            </p>
          </div>

          {/* Core Specs */}
          <div className="pt-3 border-t border-[#EFECE6] flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-[#57534E] tabular-nums">
            <span className="inline-flex items-center gap-1">
              <BedDouble className="w-3.5 h-3.5 text-[#77736D]" aria-hidden="true" />
              {purpose === 'commercial' ? configuration : `${bedrooms} Bed`}
            </span>
            <span className="text-[#D8D2C8]" aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <Bath className="w-3.5 h-3.5 text-[#77736D]" aria-hidden="true" />
              {bathrooms} Bath
            </span>
            <span className="text-[#D8D2C8]" aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <Maximize2 className="w-3.5 h-3.5 text-[#77736D]" aria-hidden="true" />
              {carpetArea > 0 ? `${carpetArea.toLocaleString('en-IN')} sq. ft.` : '—'}
            </span>
          </div>

          {/* Derived Pricing & Spec Summary */}
          <div className="pt-3 border-t border-[#EFECE6] grid grid-cols-2 gap-3 text-[11px]">
            <div>
              <p className="text-[#77736D]">Unit Rate</p>
              <p className="font-mono font-medium text-[#171717] mt-0.5 tabular-nums truncate">
                {rateDisplay}
              </p>
            </div>
            <div>
              <p className="text-[#77736D]">Carpet Efficiency</p>
              <p className="font-mono font-medium text-[#171717] mt-0.5 tabular-nums">
                {efficiency !== null ? `${efficiency}%` : '—'}
              </p>
            </div>
            <div>
              <p className="text-[#77736D]">Amenities</p>
              <p className="font-mono font-medium text-[#171717] mt-0.5 tabular-nums">
                {amenitiesCount} selected
              </p>
            </div>
            <div>
              <p className="text-[#77736D]">Verification</p>
              <p className="inline-flex items-center gap-1 font-medium text-[#1A593D] mt-0.5">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                MahaRERA
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Pre-Publish Readiness Checklist */}
      <section className="bg-white border border-[#E8E3DA] rounded-[6px] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#EFECE6] flex items-center justify-between gap-2 bg-[#FAF8F4]">
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#57534E]">
            Publish Checklist
          </span>
          {issues.length === 0 ? (
            <span className="text-[11px] font-medium text-[#1A593D] inline-flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              All set
            </span>
          ) : (
            <span
              className={`text-[11px] font-mono tabular-nums ${
                errorCount > 0 ? 'text-[#A62626] font-semibold' : 'text-[#875000]'
              }`}
            >
              {issues.length} {issues.length === 1 ? 'item' : 'items'}
            </span>
          )}
        </div>
        <div className="p-3 flex flex-col gap-1.5">
          {issues.length === 0 ? (
            <div className="p-2.5 flex items-start gap-2.5 text-xs text-[#1A593D] bg-[#E8F3ED]/60 rounded-[4px]">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <p className="leading-relaxed">
                This mandate has complete details, pricing, media, and SEO metadata. Ready to publish live.
              </p>
            </div>
          ) : (
            issues.slice(0, 5).map((issue) => (
              <button
                key={issue.id}
                type="button"
                onClick={() => onJumpToStep(issue.stepIndex)}
                className={`w-full text-left px-2.5 py-2 rounded-[4px] flex items-start gap-2 text-[11px] transition-colors cursor-pointer ${
                  issue.severity === 'error'
                    ? 'bg-[#FAECEC]/70 hover:bg-[#FAECEC] text-[#8C2525]'
                    : 'bg-[#FCF2E1]/70 hover:bg-[#FCF2E1] text-[#875000]'
                }`}
              >
                {issue.severity === 'error' ? (
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <span className="leading-snug flex-1">{issue.message}</span>
                <span className="text-[10px] font-mono opacity-75 shrink-0">
                  S{issue.stepIndex + 1}
                </span>
              </button>
            ))
          )}
        </div>
      </section>
    </div>
  );
};
