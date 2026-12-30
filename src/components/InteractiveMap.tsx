import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  Map as GoogleMap,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  ArrowUpRight,
  Building2,
  ExternalLink,
  LocateFixed,
  MapPin,
  Navigation,
  ShieldCheck,
} from 'lucide-react';
import { PropertyRecord } from '../types';
import { SafeImage } from './SafeImage';
import { useApp } from '../context/AppContext';
import {
  ResolvedPlaceSummary,
  buildFallbackLocalityQuery,
  buildGoogleMapsLink,
  buildPropertyPlaceQuery,
  extractLatLng,
  getPlacesRequestKey,
  isQuotaError,
} from '../lib/mapHelpers';

interface InteractiveMapProps {
  properties: PropertyRecord[];
  selectedLocality?: string;
  onSelectLocality?: (locality: string) => void;
  compact?: boolean;
}

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
const ATTRIBUTION_ID = 'gmp_mcp_codeassist_v1_aistudio';
const PLACE_FIELDS = [
  'id',
  'displayName',
  'location',
  'formattedAddress',
  'googleMapsURI',
] as const;

// In-memory session cache only (avoids duplicate Places calls without persistent storage)
const sessionPlaceCache: Record<string, ResolvedPlaceSummary | null> = {};
const inFlightPlaceLookups: Record<string, Promise<ResolvedPlaceSummary | null>> = {};

interface SearchByTextPayload {
  textQuery: string;
  fields: string[];
  language: string;
  region: string;
  maxResultCount: number;
  internalUsageAttributionIds: string[];
}

interface RawPlaceResult {
  id?: string | null;
  displayName?: string | null;
  formattedAddress?: string | null;
  googleMapsURI?: string | null;
  location?: { lat: number | (() => number); lng: number | (() => number) } | null;
  attributions?: Array<{ provider?: string | null; providerURI?: string | null }> | null;
}

interface PlacesLibraryCompat {
  Place: {
    searchByText: (req: SearchByTextPayload) => Promise<{ places?: RawPlaceResult[] }>;
  };
}

function toResolvedPlace(
  place: RawPlaceResult | undefined,
  source: 'building' | 'locality'
): ResolvedPlaceSummary | null {
  if (!place) return null;
  const location = extractLatLng(place.location);
  if (!location) return null;
  return {
    placeId: place.id || undefined,
    displayName: place.displayName || undefined,
    formattedAddress: place.formattedAddress || undefined,
    location,
    googleMapsURI: place.googleMapsURI || undefined,
    attributions: place.attributions || undefined,
    source,
  };
}

async function resolvePropertyViaPlaces(
  placesLib: PlacesLibraryCompat,
  property: PropertyRecord
): Promise<ResolvedPlaceSummary | null> {
  const primaryQuery = buildPropertyPlaceQuery(property);

  if (primaryQuery in sessionPlaceCache) {
    return sessionPlaceCache[primaryQuery];
  }
  if (primaryQuery in inFlightPlaceLookups) {
    return inFlightPlaceLookups[primaryQuery];
  }

  const lookup = (async (): Promise<ResolvedPlaceSummary | null> => {
    try {
      const primaryRes = await placesLib.Place.searchByText({
        textQuery: primaryQuery,
        fields: [...PLACE_FIELDS],
        language: 'en',
        region: 'IN',
        maxResultCount: 1,
        internalUsageAttributionIds: [ATTRIBUTION_ID],
      });
      const primaryHit = toResolvedPlace(primaryRes.places?.[0], 'building');
      if (primaryHit) {
        sessionPlaceCache[primaryQuery] = primaryHit;
        return primaryHit;
      }

      // Fallback once to sector + locality if exact building name isn't indexed yet
      const fallbackQuery = buildFallbackLocalityQuery(property);
      if (fallbackQuery && fallbackQuery !== primaryQuery) {
        const fallbackRes = await placesLib.Place.searchByText({
          textQuery: fallbackQuery,
          fields: [...PLACE_FIELDS],
          language: 'en',
          region: 'IN',
          maxResultCount: 1,
          internalUsageAttributionIds: [ATTRIBUTION_ID],
        });
        const fallbackHit = toResolvedPlace(fallbackRes.places?.[0], 'locality');
        sessionPlaceCache[primaryQuery] = fallbackHit;
        return fallbackHit;
      }

      sessionPlaceCache[primaryQuery] = null;
      return null;
    } catch (err) {
      if (isQuotaError(err)) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
      // Cache null for this session so failed lookups never enter retry loops
      sessionPlaceCache[primaryQuery] = null;
      return null;
    } finally {
      delete inFlightPlaceLookups[primaryQuery];
    }
  })();

  inFlightPlaceLookups[primaryQuery] = lookup;
  return lookup;
}

interface MapSceneProps {
  properties: PropertyRecord[];
  activeId: string;
  onSelectProperty: (id: string) => void;
  resolvedById: Record<string, ResolvedPlaceSummary>;
  onResolved: (updates: Record<string, ResolvedPlaceSummary>, key: string) => void;
  onResolvingChange: (resolving: boolean) => void;
  onResolveError: (message: string | null) => void;
  fitTrigger: number;
  compact: boolean;
}

const MapScene: React.FC<MapSceneProps> = ({
  properties,
  activeId,
  onSelectProperty,
  resolvedById,
  onResolved,
  onResolvingChange,
  onResolveError,
  fitTrigger,
  compact,
}) => {
  const map = useMap();
  const placesLib = useMapsLibrary('places') as unknown as PlacesLibraryCompat | null;
  const coreLib = useMapsLibrary('core') as unknown as {
    LatLngBounds: new () => {
      extend: (point: { lat: number; lng: number }) => void;
    };
  } | null;
  const lastFetchedKeyRef = useRef<string>('');
  const lastFitKeyRef = useRef<string>('');
  const onResolvedRef = useRef(onResolved);
  const onResolvingChangeRef = useRef(onResolvingChange);
  const onResolveErrorRef = useRef(onResolveError);

  useEffect(() => {
    onResolvedRef.current = onResolved;
    onResolvingChangeRef.current = onResolvingChange;
    onResolveErrorRef.current = onResolveError;
  });

  const requestKey = useMemo(() => getPlacesRequestKey(properties), [properties]);

  // Keep latest properties list accessible without triggering effect on array identity
  const propertiesRef = useRef(properties);
  propertiesRef.current = properties;

  useEffect(() => {
    if (!placesLib || !requestKey || lastFetchedKeyRef.current === requestKey) {
      return;
    }
    let cancelled = false;
    const targets = propertiesRef.current;

    const run = async () => {
      onResolvingChangeRef.current(true);
      onResolveErrorRef.current(null);

      try {
        const updates: Record<string, ResolvedPlaceSummary> = {};
        let foundAny = false;

        // Resolve sequentially in small batches to stay gentle on burst quota
        const batchSize = 3;
        for (let i = 0; i < targets.length; i += batchSize) {
          const slice = targets.slice(i, i + batchSize);
          const results = await Promise.all(
            slice.map(async (prop) => ({
              id: prop.id,
              resolved: await resolvePropertyViaPlaces(placesLib, prop),
            }))
          );
          if (cancelled) return;
          for (const item of results) {
            if (item.resolved) {
              updates[item.id] = item.resolved;
              foundAny = true;
            }
          }
        }

        if (cancelled) return;
        lastFetchedKeyRef.current = requestKey;
        onResolvedRef.current(updates, requestKey);
        if (!foundAny && targets.length > 0) {
          onResolveErrorRef.current(
            'Exact Google Maps pins could not be resolved right now. Use the Open in Google Maps link below to inspect the address.'
          );
        }
      } catch (err) {
        if (cancelled) return;
        lastFetchedKeyRef.current = requestKey;
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        onResolveErrorRef.current('Unable to resolve property locations from Google Maps.');
      } finally {
        if (!cancelled) {
          onResolvingChangeRef.current(false);
        }
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [placesLib, requestKey]);

  const markerEntries = useMemo(
    () =>
      properties
        .map((property) => ({
          property,
          resolved: resolvedById[property.id],
        }))
        .filter(
          (entry): entry is { property: PropertyRecord; resolved: ResolvedPlaceSummary } =>
            Boolean(entry.resolved)
        ),
    [properties, resolvedById]
  );

  // Fit bounds when visible markers or explicit reset trigger changes
  const markerIdsKey = markerEntries.map((e) => e.property.id).join(',');
  useEffect(() => {
    if (!map || markerEntries.length === 0) return;
    const fitKey = `${markerIdsKey}::${fitTrigger}`;
    if (lastFitKeyRef.current === fitKey) return;

    if (markerEntries.length === 1) {
      lastFitKeyRef.current = fitKey;
      map.setCenter(markerEntries[0].resolved.location);
      map.setZoom(16);
      return;
    }

    if (!coreLib) return;
    lastFitKeyRef.current = fitKey;
    const bounds = new coreLib.LatLngBounds();
    markerEntries.forEach((entry) => bounds.extend(entry.resolved.location));
    map.fitBounds(bounds as unknown as Parameters<typeof map.fitBounds>[0], {
      top: 64,
      right: 64,
      bottom: 64,
      left: 64,
    });
  }, [map, coreLib, markerEntries, markerIdsKey, fitTrigger, compact]);

  // Smoothly pan when user clicks a marker or building chip
  useEffect(() => {
    if (!map || !activeId) return;
    const target = resolvedById[activeId];
    if (!target) return;
    if (markerEntries.length > 1) {
      map.panTo(target.location);
    }
  }, [map, activeId, resolvedById, markerEntries.length]);

  return (
    <>
      {markerEntries.map(({ property, resolved }) => {
        const isSelected = property.id === activeId;
        return (
          <AdvancedMarker
            key={property.id}
            position={resolved.location}
            zIndex={isSelected ? 50 : 10}
            title={`${property.society || property.title} — ${property.priceDisplay}`}
            onClick={() => onSelectProperty(property.id)}
          >
            <div className="relative flex flex-col items-center cursor-pointer select-none group">
              <div
                className={`px-2.5 py-1.5 rounded-[4px] border text-[11px] font-semibold tabular-nums whitespace-nowrap shadow-xl transition-all duration-200 flex items-center gap-1.5 ${
                  isSelected
                    ? 'bg-[#B99A68] text-[#171717] border-white scale-110 ring-2 ring-[#171717]/40'
                    : 'bg-[#171717] text-[#F7F5F0] border-[#B99A68]/60 hover:bg-[#B99A68] hover:text-[#171717]'
                }`}
              >
                <span className="max-w-[110px] truncate text-[10px] font-medium opacity-85 hidden sm:inline">
                  {property.society || property.locality}
                </span>
                <span>{property.priceDisplay}</span>
              </div>
              <div
                className={`w-2.5 h-2.5 rotate-45 -mt-1.5 border-r border-b ${
                  isSelected
                    ? 'bg-[#B99A68] border-white'
                    : 'bg-[#171717] border-[#B99A68]/60 group-hover:bg-[#B99A68]'
                }`}
                aria-hidden="true"
              />
            </div>
          </AdvancedMarker>
        );
      })}
    </>
  );
};

export const InteractiveMap: React.FC<InteractiveMapProps> = ({
  properties,
  selectedLocality = '',
  onSelectLocality,
  compact = false,
}) => {
  const { navigate } = useApp();
  const [activeId, setActiveId] = useState<string>(properties[0]?.id || '');
  const [resolvedById, setResolvedById] = useState<Record<string, ResolvedPlaceSummary>>({});
  const [resolving, setResolving] = useState<boolean>(Boolean(MAPS_API_KEY && properties.length > 0));
  const [resolveError, setResolveError] = useState<string | null>(null);
  const [fitTrigger, setFitTrigger] = useState<number>(0);

  // Keep active selection valid when filters narrow the list
  useEffect(() => {
    if (properties.length === 0) {
      setActiveId('');
      return;
    }
    if (!properties.some((p) => p.id === activeId)) {
      setActiveId(properties[0].id);
    }
  }, [properties, activeId]);

  const activeProperty = properties.find((p) => p.id === activeId) || properties[0];
  const activeResolved = activeProperty ? resolvedById[activeProperty.id] : undefined;

  const resolvedCount = useMemo(
    () => properties.filter((p) => Boolean(resolvedById[p.id])).length,
    [properties, resolvedById]
  );

  const handleResolved = useCallback(
    (updates: Record<string, ResolvedPlaceSummary>) => {
      if (Object.keys(updates).length === 0) return;
      setResolvedById((prev) => ({ ...prev, ...updates }));
    },
    []
  );

  const localityButtons = ['All', 'Vashi', 'Seawoods', 'Nerul', 'Kharghar', 'Powai', 'Ghansoli'];
  const mapsExternalUrl = activeProperty
    ? buildGoogleMapsLink(activeProperty, activeResolved)
    : '#';

  return (
    <div className="bg-white border border-[#E8E3DA] overflow-hidden flex flex-col">
      {onSelectLocality && (
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#E8E3DA] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] uppercase tracking-[0.1em] text-[#77736D] mr-1">
              Filter Enclave
            </span>
            {localityButtons.map((loc) => {
              const active =
                (loc === 'All' && !selectedLocality) ||
                selectedLocality.toLowerCase() === loc.toLowerCase();
              return (
                <button
                  key={loc}
                  type="button"
                  onClick={() => onSelectLocality(loc === 'All' ? '' : loc)}
                  className={`px-3 py-1 text-xs font-medium rounded-[4px] border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#171717] text-white border-[#171717]'
                      : 'bg-[#F7F5F0] text-[#77736D] border-[#E8E3DA] hover:text-[#171717]'
                  }`}
                >
                  {loc}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2.5 text-[11px] text-[#77736D]">
            <span className="tabular-nums">
              {resolvedCount}/{properties.length} pinned
            </span>
            {resolvedCount > 1 && (
              <button
                type="button"
                onClick={() => setFitTrigger((v) => v + 1)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[4px] border border-[#E8E3DA] bg-[#FAF8F4] text-[#171717] hover:border-[#B99A68] cursor-pointer transition-colors"
                title="Fit all visible listings on the map"
              >
                <LocateFixed className="w-3 h-3 text-[#B99A68]" />
                Fit All
              </button>
            )}
          </div>
        </div>
      )}

      <div
        className={`relative w-full ${
          compact ? 'h-[360px]' : 'h-[440px] lg:h-[520px]'
        } bg-[#1C1B19] overflow-hidden`}
      >
        {!MAPS_API_KEY ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-[#171717] text-[#F7F5F0] gap-3">
            <MapPin className="w-7 h-7 text-[#B99A68]" />
            <p className="font-display text-xl">Google Maps key not configured</p>
            <p className="text-xs text-[#F7F5F0]/70 max-w-md leading-relaxed">
              Add <code className="font-mono text-[#B99A68]">VITE_GOOGLE_MAPS_API_KEY</code> in
              environment secrets to render live building pins and directions on Google Maps.
            </p>
            {activeProperty && (
              <a
                href={mapsExternalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-[4px] bg-[#B99A68] text-[#171717] text-xs font-semibold text-center max-w-full"
              >
                Open {activeProperty.society || activeProperty.locality} in Google Maps
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        ) : (
          <APIProvider
            apiKey={MAPS_API_KEY}
            language="en"
            region="IN"
            libraries={['places', 'marker', 'core']}
          >
            <GoogleMap
              mapId="DEMO_MAP_ID"
              internalUsageAttributionIds={[ATTRIBUTION_ID]}
              defaultCenter={{ lat: 0, lng: 0 }}
              defaultZoom={2}
              gestureHandling="greedy"
              mapTypeControl={true}
              streetViewControl={false}
              fullscreenControl={true}
              zoomControl={true}
              style={{ width: '100%', height: '100%' }}
            >
              <MapScene
                properties={properties}
                activeId={activeId}
                onSelectProperty={setActiveId}
                resolvedById={resolvedById}
                onResolved={handleResolved}
                onResolvingChange={setResolving}
                onResolveError={setResolveError}
                fitTrigger={fitTrigger}
                compact={compact}
              />
            </GoogleMap>
          </APIProvider>
        )}

        {/* Loading Overlay while initial Places coordinates resolve */}
        {MAPS_API_KEY && resolving && resolvedCount === 0 && (
          <div className="absolute inset-0 bg-[#171717]/80 backdrop-blur-[2px] z-20 flex flex-col items-center justify-center gap-3 text-[#F7F5F0]">
            <div className="w-7 h-7 border-2 border-[#B99A68]/30 border-t-[#B99A68] rounded-full animate-spin" />
            <p className="text-[11px] uppercase tracking-[0.14em] text-[#F7F5F0]/80">
              Locating building pins on Google Maps…
            </p>
          </div>
        )}

        {/* Non-blocking notice if Places lookup returned zero matches */}
        {MAPS_API_KEY && !resolving && resolveError && resolvedCount === 0 && (
          <div className="absolute top-4 left-4 right-4 sm:right-auto sm:max-w-sm bg-[#171717]/95 border border-[#B99A68]/45 text-[#F7F5F0] px-4 py-3 text-xs z-20 shadow-lg">
            {resolveError}
          </div>
        )}
      </div>

      {/* Active Property Dock Card (keeps every pin & Google map control 100% unobstructed) */}
      {activeProperty && (
        <div className="border-t border-[#E8E3DA] bg-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="w-full sm:w-36 h-28 sm:h-24 shrink-0 bg-[#ECE8DF] overflow-hidden border border-[#E8E3DA]">
            <SafeImage
              src={activeProperty.imageUrl}
              alt={activeProperty.title}
              className="w-full h-full object-cover"
              fallbackLabel={activeProperty.title}
            />
          </div>

          <div className="flex-1 min-w-0 flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <p className="font-display text-xl font-medium text-[#171717] tabular-nums">
                {activeProperty.priceDisplay}
              </p>
              <span className="text-[11px] text-[#77736D] uppercase tracking-[0.06em]">
                {activeProperty.locality} · {activeProperty.configuration}
              </span>
              {activeResolved && (
                <span
                  className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#EDF5F1] border border-[#C6DFD2] rounded-[4px] text-[10px] font-medium text-[#2E5E4E] shrink-0"
                  title={
                    activeResolved.source === 'building'
                      ? 'Matched building on Google Maps'
                      : 'Matched sector / locality on Google Maps'
                  }
                >
                  <ShieldCheck className="w-3 h-3" />
                  {activeResolved.source === 'building' ? 'Verified Pin' : 'Area Pin'}
                </span>
              )}
            </div>

            <p className="text-sm font-semibold text-[#171717] truncate">
              {activeProperty.society || activeProperty.title}
              {activeProperty.society && activeProperty.society !== activeProperty.title && (
                <span className="font-normal text-[#55514B]"> — {activeProperty.title}</span>
              )}
            </p>

            <p className="text-xs text-[#77736D] flex items-start gap-1.5 leading-snug">
              <MapPin className="w-3.5 h-3.5 text-[#B99A68] shrink-0 mt-0.5" />
              <span>
                {activeResolved?.formattedAddress ||
                  activeProperty.address ||
                  `${activeProperty.sector}, ${activeProperty.locality}, ${activeProperty.city}`}
              </span>
            </p>

            {activeResolved?.attributions && activeResolved.attributions.length > 0 && (
              <p className="text-[10px] text-[#77736D] truncate">
                {activeResolved.attributions.map((a, i) => (
                  <span key={i}>
                    {i > 0 ? ' · ' : ''}
                    {a.providerURI ? (
                      <a
                        href={a.providerURI}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline"
                      >
                        {a.provider}
                      </a>
                    ) : (
                      a.provider
                    )}
                  </span>
                ))}
              </p>
            )}
          </div>

          <div className="flex flex-wrap sm:flex-col items-stretch sm:items-end gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate(`/properties/${activeProperty.id}`)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-[4px] bg-[#171717] text-[#F7F5F0] text-xs font-medium hover:bg-[#2A2A2A] cursor-pointer transition-colors whitespace-nowrap"
            >
              Open Residence
              <ArrowUpRight className="w-3.5 h-3.5 text-[#B99A68]" />
            </button>
            <a
              href={mapsExternalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-[4px] border border-[#E8E3DA] bg-[#FAF8F4] text-[#171717] text-xs font-medium hover:border-[#B99A68] transition-colors whitespace-nowrap"
            >
              <Navigation className="w-3.5 h-3.5 text-[#B99A68]" />
              Google Maps
            </a>
          </div>
        </div>
      )}

      {/* Horizontal quick-select building rail when multiple listings are shown */}
      {!compact && properties.length > 1 && (
        <div className="border-t border-[#E8E3DA] bg-[#FAF8F4] px-4 py-3 overflow-x-auto">
          <div className="flex items-stretch gap-2.5 min-w-max">
            {properties.map((p) => {
              const isSelected = activeProperty?.id === p.id;
              const isPinned = Boolean(resolvedById[p.id]);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setActiveId(p.id)}
                  className={`text-left px-3.5 py-2 rounded-[4px] border w-[210px] transition-all cursor-pointer shrink-0 ${
                    isSelected
                      ? 'bg-[#171717] text-[#F7F5F0] border-[#171717] shadow-sm'
                      : 'bg-white text-[#171717] border-[#E8E3DA] hover:border-[#B99A68]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] uppercase tracking-[0.08em] opacity-70 truncate">
                      {p.locality}
                    </span>
                    <span
                      className={`text-[10px] font-semibold tabular-nums whitespace-nowrap ${
                        isSelected ? 'text-[#B99A68]' : 'text-[#171717]'
                      }`}
                    >
                      {p.priceDisplay}
                    </span>
                  </div>
                  <p className="text-xs font-medium truncate mt-0.5 flex items-center gap-1.5">
                    <Building2
                      className={`w-3 h-3 shrink-0 ${
                        isPinned ? 'text-[#B99A68]' : 'opacity-40'
                      }`}
                    />
                    <span className="truncate">{p.society || p.title}</span>
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
