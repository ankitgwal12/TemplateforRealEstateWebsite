import React from 'react';
import { PropertyRecord } from '../types';
import { SafeImage } from './SafeImage';
import { useApp } from '../context/AppContext';
import { formatWhatsAppUrl } from '../lib/utils';

interface PropertyCardProps {
  property: PropertyRecord;
  layout?: 'grid' | 'list';
}

const PURPOSE_LABELS: Record<string, string> = {
  buy: 'For Sale',
  rent: 'For Rent',
  pg: 'PG / Co-living',
  commercial: 'Commercial',
};

export const PropertyCard: React.FC<PropertyCardProps> = ({ property, layout = 'grid' }) => {
  const { navigate, favorites, toggleFavorite, settings } = useApp();
  const isFav = favorites.includes(property.id);

  const waUrl = formatWhatsAppUrl(
    settings.whatsapp,
    `Hi ${settings.companyName}, I am interested in ${property.title} (ID: ${property.code}) in ${property.locality} listed at ${property.priceDisplay}.`
  );

  if (layout === 'list') {
    return (
      <article className="bg-surface-container-lowest border border-outline-variant/80 rounded-xl overflow-hidden flex flex-col md:flex-row hover:border-primary/40 transition-colors">
        <div
          onClick={() => navigate(`/properties/${property.id}`)}
          className="relative md:w-80 aspect-[4/3] md:aspect-auto shrink-0 cursor-pointer overflow-hidden"
        >
          <SafeImage
            src={property.imageUrl}
            alt={property.title}
            className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
            fallbackLabel={property.title}
          />
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleFavorite(property.id);
            }}
            aria-label={isFav ? 'Remove from saved' : 'Save property'}
            className="absolute top-3 right-3 w-9 h-9 rounded-full bg-surface-container-lowest/95 flex items-center justify-center text-on-surface hover:text-error transition-colors"
          >
            <span
              className={`material-symbols-outlined text-[19px] ${
                isFav ? 'material-symbols-filled text-error' : ''
              }`}
            >
              favorite
            </span>
          </button>
        </div>

        <div className="p-6 flex-1 flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-4 text-xs text-on-surface-variant">
              <span>
                {property.isVerified ? 'Verified' : 'Listing'} ·{' '}
                {PURPOSE_LABELS[property.purpose] || property.purpose} · {property.code}
              </span>
              <span className="font-headline text-xl font-bold text-primary tabular-nums">
                {property.priceDisplay}
              </span>
            </div>
            <h3
              onClick={() => navigate(`/properties/${property.id}`)}
              className="font-headline text-xl font-semibold text-on-surface cursor-pointer hover:text-primary transition-colors"
            >
              {property.title}
            </h3>
            <p className="text-sm text-on-surface-variant flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px]">location_on</span>
              {property.sector}, {property.locality}
            </p>
            <p className="text-xs text-on-surface-variant flex items-center gap-2 pt-1 tabular-nums">
              <span>{property.configuration}</span>
              <span aria-hidden="true">·</span>
              <span>{property.carpetArea.toLocaleString('en-IN')} sq. ft.</span>
              <span aria-hidden="true">·</span>
              <span>{property.furnishing}</span>
            </p>
          </div>

          <div className="flex items-center gap-3 pt-2 border-t border-outline-variant/50">
            <button
              type="button"
              onClick={() => navigate(`/properties/${property.id}`)}
              className="px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-medium hover:bg-primary-container transition-colors"
            >
              View Details
            </button>
            <a
              href={waUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-outline-variant text-on-surface text-xs font-medium hover:bg-surface-container transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]">chat</span>
              WhatsApp
            </a>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="bg-surface-container-lowest border border-outline-variant/80 rounded-xl overflow-hidden flex flex-col hover:border-primary/40 transition-all duration-200 group">
      <div
        onClick={() => navigate(`/properties/${property.id}`)}
        className="relative aspect-[4/3] overflow-hidden cursor-pointer bg-surface-container"
      >
        <SafeImage
          src={property.imageUrl}
          alt={property.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          fallbackLabel={property.title}
        />
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/50 to-transparent pointer-events-none" />
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleFavorite(property.id);
          }}
          aria-label={isFav ? 'Remove from saved' : 'Save property'}
          className="absolute top-3 right-3 w-9 h-9 rounded-full bg-surface-container-lowest/95 flex items-center justify-center text-on-surface hover:text-error transition-colors"
        >
          <span
            className={`material-symbols-outlined text-[19px] ${
              isFav ? 'material-symbols-filled text-error' : ''
            }`}
          >
            favorite
          </span>
        </button>
        <span className="absolute bottom-3 left-3 text-xs font-medium text-white drop-shadow">
          {property.isVerified ? 'Verified · ' : ''}
          {PURPOSE_LABELS[property.purpose] || property.purpose}
        </span>
      </div>

      <div className="p-5 flex-1 flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-headline text-xl font-bold text-primary tabular-nums">
            {property.priceDisplay}
          </span>
          <span className="text-[11px] font-medium text-on-surface-variant tabular-nums">
            {property.code}
          </span>
        </div>

        <div>
          <h3
            onClick={() => navigate(`/properties/${property.id}`)}
            className="font-headline text-base font-semibold text-on-surface cursor-pointer hover:text-primary transition-colors line-clamp-1"
          >
            {property.title}
          </h3>
          <p className="text-xs text-on-surface-variant flex items-center gap-1 mt-1 truncate">
            <span className="material-symbols-outlined text-[14px] shrink-0">location_on</span>
            {property.sector}, {property.locality}
          </p>
        </div>

        <p className="text-xs text-on-surface-variant flex items-center gap-1.5 tabular-nums pt-1">
          <span>{property.configuration}</span>
          <span aria-hidden="true">·</span>
          <span>{property.carpetArea.toLocaleString('en-IN')} sq. ft.</span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{property.furnishing}</span>
        </p>

        <div className="mt-auto pt-3 border-t border-outline-variant/50 flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate(`/properties/${property.id}`)}
            className="flex-1 px-3 py-2 rounded-lg bg-primary text-on-primary text-xs font-medium hover:bg-primary-container transition-colors whitespace-nowrap"
          >
            View Details
          </button>
          <a
            href={waUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg border border-outline-variant text-on-surface text-xs font-medium hover:bg-surface-container transition-colors whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[15px]">chat</span>
            WhatsApp
          </a>
        </div>
      </div>
    </article>
  );
};
