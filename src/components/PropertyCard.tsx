import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  Heart,
  MapPin,
  ArrowUpRight,
  BedDouble,
  Bath,
  Maximize2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { PropertyRecord } from '../types';
import { SafeImage } from './SafeImage';
import { TiltCard, TiltLayer } from './TiltCard';
import { useApp } from '../context/AppContext';
import { formatWhatsAppUrl } from '../lib/utils';
import { resolvePropertyMedia } from '../lib/propertyMediaCatalog';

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

  const stepPhoto = (e: React.MouseEvent, delta: number) => {
    e.stopPropagation();
    if (gallery.length <= 1) return;
    setPhotoIdx((i) => (i + delta + gallery.length) % gallery.length);
  };

  const waUrl = formatWhatsAppUrl(
    settings.whatsapp,
    `Hi ${settings.companyName}, I am interested in ${property.title} (ID: ${property.code}) in ${property.locality} listed at ${property.priceDisplay}.`
  );

  const renderPhotoControls = () => {
    if (gallery.length <= 1) return null;
    return (
      <>
        <button
          type="button"
          onClick={(e) => stepPhoto(e, -1)}
          aria-label={`Previous photo of ${property.title}`}
          className="absolute left-2.5 top-1/2 -translate-y-1/2 z-30 w-8 h-8 rounded-full bg-black/55 backdrop-blur-xs text-white flex items-center justify-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity hover:bg-[#B99A68] hover:text-[#171717] cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={(e) => stepPhoto(e, 1)}
          aria-label={`Next photo of ${property.title}`}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 z-30 w-8 h-8 rounded-full bg-black/55 backdrop-blur-xs text-white flex items-center justify-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity hover:bg-[#B99A68] hover:text-[#171717] cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" aria-hidden="true" />
        </button>
        <span className="absolute bottom-3.5 right-3.5 z-20 text-[11px] font-console-mono text-white/90 tracking-[0.04em] tabular-nums pointer-events-none">
          {String(safeIdx + 1).padStart(2, '0')} / {String(gallery.length).padStart(2, '0')}
        </span>
      </>
    );
  };

  if (layout === 'list') {
    return (
      <TiltCard
        maxTilt={3}
        scaleOnHover={1.008}
        className="bg-white border border-[#E8E3DA] overflow-hidden flex flex-col md:flex-row hover:border-[#B99A68] transition-colors group"
      >
        <div
          onClick={() => navigate(`/properties/${property.id}`)}
          className="relative md:w-[340px] aspect-[4/3] md:aspect-auto shrink-0 cursor-pointer overflow-hidden bg-[#ECE8DF]"
        >
          <SafeImage
            src={currentSrc}
            alt={property.title}
            className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
            fallbackLabel={property.title}
          />
          <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/60 via-black/15 to-transparent pointer-events-none" />
          {renderPhotoControls()}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleFavorite(property.id);
            }}
            aria-label={isFav ? 'Remove from saved' : 'Save property'}
            className="absolute top-4 right-4 z-30 w-10 h-10 rounded-full bg-white/95 flex items-center justify-center text-[#222222] hover:text-[#A62626] transition-colors shadow-sm cursor-pointer"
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

        <div className="p-6 lg:p-8 flex-1 flex flex-col justify-between gap-5">
          <div className="flex flex-col gap-2">
            <TiltLayer depth={12} className="flex items-baseline justify-between gap-4">
              <span className="text-[12px] text-[#77736D] tracking-[0.02em]">
                {PURPOSE_LABELS[property.purpose] || property.purpose} · {property.category} ·{' '}
                {property.code}
              </span>
              <span className="font-display text-2xl font-medium text-[#171717] tabular-nums">
                {property.priceDisplay}
              </span>
            </TiltLayer>

            <TiltLayer depth={16}>
              <h3
                onClick={() => navigate(`/properties/${property.id}`)}
                className="font-display text-2xl font-medium text-[#222222] cursor-pointer hover:text-[#B99A68] transition-colors"
              >
                {property.title}
              </h3>
            </TiltLayer>

            <p className="text-sm text-[#77736D] flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#B99A68] shrink-0" aria-hidden="true" />
              {property.sector}, {property.locality}
            </p>

            <div className="flex flex-wrap items-center gap-5 text-xs text-[#77736D] pt-2 tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <BedDouble className="w-3.5 h-3.5" aria-hidden="true" />
                {property.configuration}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Bath className="w-3.5 h-3.5" aria-hidden="true" />
                {property.bathrooms} Baths
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                {property.carpetArea.toLocaleString('en-IN')} sq. ft.
              </span>
              <span>{property.furnishing}</span>
            </div>
          </div>

          <TiltLayer depth={14} className="flex items-center gap-4 pt-4 border-t border-[#E8E3DA]">
            <button
              type="button"
              onClick={() => navigate(`/properties/${property.id}`)}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#171717] text-white text-xs font-medium tracking-[0.03em] hover:bg-[#B99A68] hover:text-[#171717] transition-colors rounded-[4px] cursor-pointer"
            >
              View Residence
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <a
              href={waUrl}
              target="_blank"
              rel="noreferrer"
              className="px-4 py-2.5 border border-[#E8E3DA] text-xs font-medium text-[#222222] hover:border-[#171717] transition-colors rounded-[4px]"
            >
              WhatsApp Enquiry
            </a>
          </TiltLayer>
        </div>
      </TiltCard>
    );
  }

  return (
    <TiltCard
      maxTilt={6.5}
      scaleOnHover={1.018}
      className="h-full bg-white border border-[#E8E3DA] overflow-hidden flex flex-col hover:border-[#B99A68] transition-colors group"
    >
      <div
        onClick={() => navigate(`/properties/${property.id}`)}
        className="relative aspect-[4/3] overflow-hidden cursor-pointer bg-[#ECE8DF]"
      >
        <SafeImage
          src={currentSrc}
          alt={property.title}
          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          fallbackLabel={property.title}
        />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/65 via-black/20 to-transparent pointer-events-none" />
        {renderPhotoControls()}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleFavorite(property.id);
          }}
          aria-label={isFav ? 'Remove from saved' : 'Save property'}
          className="absolute top-3.5 right-3.5 z-30 w-9 h-9 rounded-full bg-white/95 flex items-center justify-center text-[#222222] hover:text-[#A62626] transition-colors shadow-sm cursor-pointer"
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

        <span className="absolute bottom-3.5 left-4 z-20 text-[12px] font-medium text-white/95 tracking-[0.02em]">
          {property.isFeatured ? 'Featured · ' : ''}
          {PURPOSE_LABELS[property.purpose] || property.purpose}
        </span>
      </div>

      <div className="p-6 flex-1 flex flex-col gap-3">
        <TiltLayer depth={14} className="flex items-baseline justify-between gap-3">
          <span className="font-display text-2xl font-medium text-[#171717] tabular-nums">
            {property.priceDisplay}
          </span>
          <span className="text-[11px] font-console-mono text-[#77736D] tabular-nums">
            {property.code}
          </span>
        </TiltLayer>

        <TiltLayer depth={18}>
          <h3
            onClick={() => navigate(`/properties/${property.id}`)}
            className="font-display text-lg font-medium text-[#222222] cursor-pointer hover:text-[#B99A68] transition-colors line-clamp-1"
          >
            {property.title}
          </h3>
          <p className="text-xs text-[#77736D] flex items-center gap-1 mt-1 truncate">
            <MapPin className="w-3.5 h-3.5 text-[#B99A68] shrink-0" aria-hidden="true" />
            {property.sector}, {property.locality}
          </p>
        </TiltLayer>

        <p className="text-xs text-[#77736D] flex items-center gap-2 pt-1 tabular-nums">
          <span>{property.configuration}</span>
          <span aria-hidden="true">·</span>
          <span>{property.bathrooms} Baths</span>
          <span aria-hidden="true">·</span>
          <span>{property.carpetArea.toLocaleString('en-IN')} sq. ft.</span>
        </p>

        <TiltLayer depth={12} className="mt-auto pt-4 border-t border-[#E8E3DA] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate(`/properties/${property.id}`)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#171717] hover:text-[#B99A68] transition-colors whitespace-nowrap cursor-pointer"
          >
            View Details
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <a
            href={waUrl}
            target="_blank"
            rel="noreferrer"
            className="text-xs font-medium text-[#77736D] hover:text-[#171717] transition-colors whitespace-nowrap"
          >
            WhatsApp
          </a>
        </TiltLayer>
      </div>
    </TiltCard>
  );
};
