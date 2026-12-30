import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowUpRight,
  Bath,
  BedDouble,
  ChevronLeft,
  ChevronRight,
  Compass,
  Heart,
  Images,
  MapPin,
  Maximize2,
  MessageCircle,
  ShieldCheck,
  Sofa,
  Star,
} from 'lucide-react';
import { PropertyRecord } from '../types';
import { SafeImage } from './SafeImage';
import { TiltCard, TiltLayer } from './TiltCard';
import { useApp } from '../context/AppContext';
import { buildPropertyWhatsAppMessage, buildWhatsAppUrl } from '../lib/whatsappHelpers';
import { resolvePropertyMedia } from '../lib/propertyMediaCatalog';
import { computeCarpetEfficiency, computePricePerSqFtDisplay } from '../lib/propertyWizard';

interface PropertyCardProps {
  property: PropertyRecord;
  layout?: 'grid' | 'list';
}

const PURPOSE_LABELS: Record<string, string> = {
  buy: 'For Sale',
  rent: 'For Rent',
  pg: 'Co-living',
  commercial: 'Commercial',
};

export const PropertyCard: React.FC<PropertyCardProps> = ({ property, layout = 'grid' }) => {
  const { navigate, favorites, toggleFavorite, settings } = useApp();
  const isFav = favorites.includes(property.id);

  const resolvedMedia = resolvePropertyMedia(property);
  const gallery = resolvedMedia.galleryUrls;
  const [photoIdx, setPhotoIdx] = useState(0);

  useEffect(() => {
    setPhotoIdx(0);
  }, [property.id]);

  const safeIdx = photoIdx < gallery.length ? photoIdx : 0;
  const currentSrc = gallery[safeIdx] || resolvedMedia.imageUrl;

  const derivedRate =
    property.pricePerSqFt && property.pricePerSqFt.trim() !== '—'
      ? property.pricePerSqFt
      : computePricePerSqFtDisplay(property.priceNumeric, property.carpetArea, property.purpose);
  const carpetEfficiency = computeCarpetEfficiency(property.carpetArea, property.superBuiltUpArea);
  const locationLine = property.society
    ? `${property.society} · ${property.sector}, ${property.locality}`
    : `${property.sector}, ${property.locality}`;

  const stepPhoto = (e: React.MouseEvent, delta: number) => {
    e.stopPropagation();
    if (gallery.length <= 1) return;
    setPhotoIdx((i) => (i + delta + gallery.length) % gallery.length);
  };

  const waUrl =
    buildWhatsAppUrl(
      settings.whatsapp,
      buildPropertyWhatsAppMessage({
        companyName: settings.companyName,
        title: property.title,
        code: property.code,
        locality: property.locality,
        priceDisplay: property.priceDisplay,
        purpose: property.purpose,
        configuration: property.configuration,
      }),
      '919820011223'
    ) || '#';

  const renderPhotoControls = () => {
    if (gallery.length <= 1) return null;
    return (
      <>
        <button
          type="button"
          onClick={(e) => stepPhoto(e, -1)}
          aria-label={`Previous photo of ${property.title}`}
          className="absolute left-2.5 top-1/2 -translate-y-1/2 z-30 w-8 h-8 rounded-[4px] bg-[#171717]/75 backdrop-blur-xs text-white flex items-center justify-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity hover:bg-[#B99A68] hover:text-[#171717] cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={(e) => stepPhoto(e, 1)}
          aria-label={`Next photo of ${property.title}`}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 z-30 w-8 h-8 rounded-[4px] bg-[#171717]/75 backdrop-blur-xs text-white flex items-center justify-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity hover:bg-[#B99A68] hover:text-[#171717] cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" aria-hidden="true" />
        </button>
        <span className="absolute bottom-3 right-3 z-20 inline-flex items-center gap-1.5 px-2 py-1 rounded-[3px] bg-black/55 backdrop-blur-[2px] text-[10px] font-mono text-white/95 tracking-[0.04em] tabular-nums pointer-events-none">
          <Images className="w-3 h-3 text-[#D4BE98]" aria-hidden="true" />
          {String(safeIdx + 1).padStart(2, '0')} / {String(gallery.length).padStart(2, '0')}
        </span>
      </>
    );
  };

  if (layout === 'list') {
    return (
      <TiltCard
        maxTilt={2.5}
        scaleOnHover={1.006}
        className="bg-white border border-[#E8E3DA] rounded-[6px] overflow-hidden flex flex-col md:flex-row hover:border-[#B99A68] transition-colors group"
      >
        <div
          onClick={() => navigate(`/properties/${property.id}`)}
          className="relative md:w-[360px] aspect-[4/3] md:aspect-auto shrink-0 cursor-pointer overflow-hidden bg-[#ECE8DF]"
        >
          <SafeImage
            src={currentSrc}
            alt={property.title}
            className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
            fallbackLabel={property.title}
          />
          <div className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/45 to-transparent pointer-events-none" />
          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/70 via-black/20 to-transparent pointer-events-none" />

          <div className="absolute top-3.5 left-3.5 z-20 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[3px] bg-[#171717]/80 backdrop-blur-[2px] text-[10px] font-semibold uppercase tracking-[0.08em] text-white">
            {property.isFeatured && (
              <Star className="w-3 h-3 text-[#B99A68] fill-[#B99A68]" aria-hidden="true" />
            )}
            <span>
              {property.isFeatured ? 'Featured · ' : ''}
              {PURPOSE_LABELS[property.purpose] || property.purpose}
            </span>
          </div>

          {property.isVerified && (
            <span className="absolute bottom-3.5 left-3.5 z-20 inline-flex items-center gap-1 text-[11px] font-medium text-white/95 tracking-[0.01em] pointer-events-none">
              <ShieldCheck className="w-3.5 h-3.5 text-[#D4BE98]" aria-hidden="true" />
              MahaRERA Verified
            </span>
          )}

          {renderPhotoControls()}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleFavorite(property.id);
            }}
            aria-label={isFav ? 'Remove from saved' : 'Save property'}
            className="absolute top-3.5 right-3.5 z-30 w-9 h-9 rounded-[4px] bg-white/95 flex items-center justify-center text-[#222222] hover:text-[#A62626] transition-colors cursor-pointer"
          >
            <motion.span
              animate={{ scale: isFav ? [1, 1.3, 1] : 1 }}
              transition={{ duration: 0.3 }}
            >
              <Heart
                className={`w-4 h-4 ${isFav ? 'fill-[#A62626] text-[#A62626]' : ''}`}
                aria-hidden="true"
              />
            </motion.span>
          </button>
        </div>

        <div className="p-6 lg:p-7 flex-1 flex flex-col justify-between gap-5 min-w-0">
          <div className="flex flex-col gap-2.5 min-w-0">
            <TiltLayer depth={10} className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[#77736D]">
                <span>{property.category}</span>
                <span className="text-[#D4CEC2]" aria-hidden="true">·</span>
                <span>{property.listingType}</span>
                <span className="text-[#D4CEC2]" aria-hidden="true">·</span>
                <span className="font-mono text-[#755928] font-medium tabular-nums">
                  {property.code}
                </span>
              </div>
              <div className="text-right shrink-0">
                <p className="font-display text-2xl sm:text-3xl leading-none font-medium text-[#171717] tabular-nums">
                  {property.priceDisplay}
                </p>
                {derivedRate !== '—' && (
                  <p className="text-[11px] font-mono text-[#77736D] mt-1 tabular-nums">
                    {derivedRate}
                  </p>
                )}
              </div>
            </TiltLayer>

            <TiltLayer depth={14}>
              <h3
                onClick={() => navigate(`/properties/${property.id}`)}
                className="font-display text-2xl leading-snug font-medium text-[#171717] cursor-pointer hover:text-[#967641] transition-colors"
              >
                {property.title}
              </h3>
              <p className="text-xs sm:text-sm text-[#6B665F] flex items-center gap-1.5 mt-1 truncate">
                <MapPin className="w-3.5 h-3.5 text-[#B99A68] shrink-0" aria-hidden="true" />
                <span className="truncate">{locationLine}</span>
              </p>
            </TiltLayer>

            <div className="flex flex-wrap items-stretch gap-2 pt-2">
              {[
                {
                  icon: BedDouble,
                  label: 'Config',
                  value: property.purpose === 'commercial' ? property.configuration : `${property.bedrooms} Bed`,
                },
                { icon: Bath, label: 'Bathrooms', value: `${property.bathrooms} Baths` },
                {
                  icon: Maximize2,
                  label: 'Carpet',
                  value: `${property.carpetArea.toLocaleString('en-IN')} sq. ft.`,
                },
                { icon: Sofa, label: 'Furnishing', value: property.furnishing },
              ].map((spec) => {
                const Icon = spec.icon;
                return (
                  <div
                    key={spec.label}
                    className="flex items-center gap-2 px-3 py-2 bg-[#FAF8F4] border border-[#EFECE6] rounded-[4px] flex-1 min-w-0 sm:min-w-[116px]"
                  >
                    <Icon className="w-3.5 h-3.5 text-[#967641] shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-[10px] uppercase tracking-[0.06em] text-[#77736D] leading-none">
                        {spec.label}
                      </p>
                      <p className="text-xs font-medium text-[#171717] mt-1 truncate sm:whitespace-nowrap tabular-nums">
                        {spec.value}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#77736D] pt-1">
              {property.facing && (
                <span className="inline-flex items-center gap-1">
                  <Compass className="w-3.5 h-3.5 text-[#B99A68]" aria-hidden="true" />
                  {property.facing}
                </span>
              )}
              {carpetEfficiency !== null && (
                <span className="font-mono tabular-nums">
                  {carpetEfficiency}% carpet efficiency
                </span>
              )}
              {property.possession && <span>{property.possession}</span>}
            </div>
          </div>

          <TiltLayer
            depth={12}
            className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#EFECE6]"
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => navigate(`/properties/${property.id}`)}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#171717] text-white text-xs font-medium tracking-[0.03em] hover:bg-[#B99A68] hover:text-[#171717] transition-colors rounded-[4px] whitespace-nowrap cursor-pointer"
              >
                View Residence
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <a
                href={waUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-[#E8E3DA] text-xs font-medium text-[#171717] hover:border-[#171717] transition-colors rounded-[4px] whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#216E4E]" aria-hidden="true" />
                WhatsApp
              </a>
            </div>
            {property.amenities.length > 0 && (
              <span className="text-[11px] font-mono text-[#77736D] tabular-nums">
                {property.amenities.length} amenities
              </span>
            )}
          </TiltLayer>
        </div>
      </TiltCard>
    );
  }

  return (
    <TiltCard
      maxTilt={5.5}
      scaleOnHover={1.015}
      className="h-full bg-white border border-[#E8E3DA] rounded-[6px] overflow-hidden flex flex-col hover:border-[#B99A68] transition-colors group"
    >
      <div
        onClick={() => navigate(`/properties/${property.id}`)}
        className="relative aspect-[16/11] overflow-hidden cursor-pointer bg-[#ECE8DF]"
      >
        <SafeImage
          src={currentSrc}
          alt={property.title}
          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          fallbackLabel={property.title}
        />
        <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/45 to-transparent pointer-events-none" />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/70 via-black/20 to-transparent pointer-events-none" />
        {renderPhotoControls()}

        <div className="absolute top-3 left-3 z-20 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[3px] bg-[#171717]/80 backdrop-blur-[2px] text-[10px] font-semibold uppercase tracking-[0.08em] text-white">
          {property.isFeatured && (
            <Star className="w-3 h-3 text-[#B99A68] fill-[#B99A68]" aria-hidden="true" />
          )}
          <span>
            {property.isFeatured ? 'Featured · ' : ''}
            {PURPOSE_LABELS[property.purpose] || property.purpose}
          </span>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleFavorite(property.id);
          }}
          aria-label={isFav ? 'Remove from saved' : 'Save property'}
          className="absolute top-3 right-3 z-30 w-9 h-9 rounded-[4px] bg-white/95 flex items-center justify-center text-[#222222] hover:text-[#A62626] transition-colors cursor-pointer"
        >
          <motion.span
            animate={{ scale: isFav ? [1, 1.32, 1] : 1 }}
            transition={{ duration: 0.32 }}
          >
            <Heart
              className={`w-4 h-4 ${isFav ? 'fill-[#A62626] text-[#A62626]' : ''}`}
              aria-hidden="true"
            />
          </motion.span>
        </button>

        {property.isVerified && (
          <span className="absolute bottom-3 left-3 z-20 inline-flex items-center gap-1 text-[11px] font-medium text-white/95 tracking-[0.01em] pointer-events-none">
            <ShieldCheck className="w-3.5 h-3.5 text-[#D4BE98]" aria-hidden="true" />
            Verified
          </span>
        )}
      </div>

      <div className="p-5 flex-1 flex flex-col gap-3">
        <TiltLayer depth={12} className="flex items-start justify-between gap-2">
          <div>
            <p className="font-display text-2xl leading-none font-medium text-[#171717] tabular-nums">
              {property.priceDisplay}
            </p>
            {derivedRate !== '—' && (
              <p className="text-[11px] font-mono text-[#77736D] mt-1 tabular-nums">
                {derivedRate}
              </p>
            )}
          </div>
          <span className="text-[11px] font-mono font-medium text-[#755928] tabular-nums shrink-0 pt-0.5">
            {property.code}
          </span>
        </TiltLayer>

        <TiltLayer depth={16} className="min-w-0">
          <h3
            onClick={() => navigate(`/properties/${property.id}`)}
            className="font-display text-xl leading-snug font-medium text-[#171717] cursor-pointer hover:text-[#967641] transition-colors line-clamp-1"
          >
            {property.title}
          </h3>
          <p className="text-xs text-[#6B665F] flex items-center gap-1.5 mt-1 truncate">
            <MapPin className="w-3.5 h-3.5 text-[#B99A68] shrink-0" aria-hidden="true" />
            <span className="truncate">{locationLine}</span>
          </p>
        </TiltLayer>

        <div className="pt-3 border-t border-[#EFECE6] flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-[#57534E] tabular-nums">
          <span className="inline-flex items-center gap-1">
            <BedDouble className="w-3.5 h-3.5 text-[#967641]" aria-hidden="true" />
            {property.purpose === 'commercial' ? property.configuration : `${property.bedrooms} Bed`}
          </span>
          <span className="text-[#D8D2C8]" aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1">
            <Bath className="w-3.5 h-3.5 text-[#967641]" aria-hidden="true" />
            {property.bathrooms} Bath
          </span>
          <span className="text-[#D8D2C8]" aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1">
            <Maximize2 className="w-3.5 h-3.5 text-[#967641]" aria-hidden="true" />
            {property.carpetArea.toLocaleString('en-IN')} sq. ft.
          </span>
        </div>

        <p className="text-[11px] text-[#77736D] truncate">
          {property.category} · {property.furnishing}
        </p>

        <TiltLayer
          depth={12}
          className="mt-auto pt-3.5 border-t border-[#EFECE6] flex items-center justify-between gap-3"
        >
          <button
            type="button"
            onClick={() => navigate(`/properties/${property.id}`)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#171717] hover:text-[#967641] transition-colors whitespace-nowrap cursor-pointer"
          >
            View Residence
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <a
            href={waUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#77736D] hover:text-[#171717] transition-colors whitespace-nowrap"
          >
            <MessageCircle className="w-3.5 h-3.5 text-[#216E4E]" aria-hidden="true" />
            WhatsApp
          </a>
        </TiltLayer>
      </div>
    </TiltCard>
  );
};
