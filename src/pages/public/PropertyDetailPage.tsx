import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpDown,
  Bath,
  BedDouble,
  Building,
  Calculator,
  Calendar,
  Car,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Expand,
  ExternalLink,
  FileText,
  Heart,
  Images,
  IndianRupee,
  KeyRound,
  Layers,
  Mail,
  MapPin,
  Maximize2,
  MessageCircle,
  MessageSquare,
  Phone,
  Ruler,
  Send,
  Share2,
  ShieldCheck,
  Sofa,
  Star,
  User,
} from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { SafeImage } from '../../components/SafeImage';
import { PropertyCard } from '../../components/PropertyCard';
import { EmiCalculator } from '../../components/EmiCalculator';
import { VirtualTourViewer } from '../../components/VirtualTourViewer';
import { InteractiveMap } from '../../components/InteractiveMap';
import { LightboxModal } from '../../components/LightboxModal';
import { useApp } from '../../context/AppContext';
import {
  buildPropertyWhatsAppMessage,
  buildTelHref,
  buildWhatsAppUrl,
  resolveCallablePhone,
} from '../../lib/whatsappHelpers';
import { resolvePropertyMedia } from '../../lib/propertyMediaCatalog';
import { resolveAmenityIcon } from '../../lib/amenityIcons';
import { computeCarpetEfficiency, computePricePerSqFtDisplay } from '../../lib/propertyWizard';
import {
  EMAIL_REGEX,
  ENQUIRY_FIELD_LIMITS,
  isValidPhoneNumber,
  mapCanonicalPropertyPurpose,
  saveLocalEnquirySummary,
  todayIsoDate,
} from '../../lib/enquiryHelpers';
import {
  useBlurToFocus,
  useReveal,
  useMaskReveal,
  useKineticRule,
  usePanelTransition,
  useSlowZoomMount,
} from '../../hooks/useAnimations';

interface PropertyDetailPageProps {
  propertyId: string;
}

const PURPOSE_BADGE_LABEL: Record<string, string> = {
  buy: 'For Sale',
  rent: 'For Rent',
  pg: 'Co-living',
  commercial: 'Commercial',
};

export const PropertyDetailPage: React.FC<PropertyDetailPageProps> = ({ propertyId }) => {
  const {
    navigate,
    publishedProperties,
    properties,
    agents,
    favorites,
    toggleFavorite,
    settings,
    user,
    submitEnquiry,
    showToast,
  } = useApp();

  const property = useMemo(
    () =>
      publishedProperties.find((p) => p.id === propertyId || p.slug === propertyId) ||
      properties.find((p) => p.id === propertyId || p.slug === propertyId) ||
      publishedProperties[0],
    [publishedProperties, properties, propertyId]
  );

  const [galleryIdx, setGalleryIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    setGalleryIdx(0);
    setLightboxOpen(false);
  }, [propertyId]);

  const detailTitleRef = useBlurToFocus<HTMLHeadingElement>(0.04);
  const detailBlocksRef = useReveal<HTMLDivElement>({
    y: 24,
    staggerSelector: '.detail-reveal',
    stagger: 0.08,
  });
  const heroGalleryRef = useMaskReveal<HTMLDivElement>('center', 0.04);
  const activeImgRef = usePanelTransition<HTMLDivElement>(galleryIdx, {
    y: 0,
    duration: 0.46,
    blur: 4,
  });
  const galleryZoomRef = useSlowZoomMount<HTMLDivElement>(1.06, 1.15);
  const topRuleRef = useKineticRule<HTMLDivElement>(0.05);
  const tourMaskRef = useMaskReveal<HTMLDivElement>('up', 0.05);
  const mapMaskRef = useMaskReveal<HTMLDivElement>('up', 0.05);
  const similarRef = useReveal<HTMLElement>({
    y: 24,
    staggerSelector: '.similar-card',
    stagger: 0.08,
  });

  // Enquiry / Site Visit form
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [visitDate, setVisitDate] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!user) return;
    if (user.displayName) setName((prev) => prev || user.displayName || '');
    if (user.email) setEmail((prev) => prev || user.email || '');
  }, [user]);

  if (!property) {
    return (
      <PublicLayout>
        <div className="pt-36 pb-24 text-center px-6">
          <h1 className="font-display text-3xl text-[#171717]">Residence not found</h1>
          <button
            type="button"
            onClick={() => navigate('/properties')}
            className="mt-6 px-6 py-3 bg-[#171717] text-white text-xs font-semibold uppercase tracking-[0.06em] rounded-[4px] cursor-pointer"
          >
            Back to Portfolio
          </button>
        </div>
      </PublicLayout>
    );
  }

  const resolvedMedia = resolvePropertyMedia(property);
  const gallery = resolvedMedia.galleryUrls;
  const safeGalleryIdx = galleryIdx < gallery.length ? galleryIdx : 0;
  const isFav = favorites.includes(property.id);
  const similar = publishedProperties
    .filter(
      (p) => p.id !== property.id && (p.locality === property.locality || p.purpose === property.purpose)
    )
    .slice(0, 3);

  const showEmi = property.purpose !== 'rent' && property.purpose !== 'pg';
  const unitRateDisplay =
    property.pricePerSqFt && property.pricePerSqFt.trim() !== '—'
      ? property.pricePerSqFt
      : computePricePerSqFtDisplay(property.priceNumeric, property.carpetArea, property.purpose);
  const carpetEfficiency = computeCarpetEfficiency(property.carpetArea, property.superBuiltUpArea);
  const fullAddress =
    property.address ||
    [property.society, property.sector, property.locality, property.city].filter(Boolean).join(', ');
  const mapsQueryUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddress)}`;

  const leadAdvisor =
    agents.find((a) => a.routingActive && a.territories.toLowerCase().includes(property.locality.toLowerCase())) ||
    agents.find((a) => a.routingActive) ||
    agents[0];
  const advisorName = leadAdvisor?.name || 'Rohan Kulkarni';
  const advisorInitials =
    leadAdvisor?.initials ||
    advisorName
      .split(' ')
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  const advisorRole = leadAdvisor?.role || 'Principal Broker';
  const advisorRera = leadAdvisor?.reraId || settings.mahareraId;
  const advisorPhone = resolveCallablePhone(leadAdvisor?.phone, settings.whatsapp);
  const advisorCleanTel = buildTelHref(advisorPhone);

  const waUrl =
    buildWhatsAppUrl(
      advisorPhone,
      buildPropertyWhatsAppMessage({
        companyName: settings.companyName,
        title: property.title,
        code: property.code,
        locality: property.locality,
        priceDisplay: property.priceDisplay,
        purpose: property.purpose,
        configuration: property.configuration,
        name,
        phone,
        message,
      }),
      settings.whatsapp || '919820011223'
    ) || '#';

  const handleWhatsAppEnquiryClick = () => {
    if (submitted) return;
    const cleanName = name.trim();
    const cleanPhone = phone.trim();
    if (cleanName.length < 2 || !isValidPhoneNumber(cleanPhone)) return;
    const resolvedPurpose = mapCanonicalPropertyPurpose(property.purpose);
    void submitEnquiry({
      name: cleanName,
      phone: cleanPhone,
      email: email.trim().toLowerCase() || undefined,
      propertyId: property.id,
      propertyTitle: property.title,
      propertyCode: property.code,
      locality: property.locality,
      budget: property.priceDisplay,
      purpose: resolvedPurpose,
      source: 'WhatsApp',
      message:
        message.trim() ||
        `Initiated via WhatsApp for ${property.title} (${property.code}).`,
    }).catch(() => {
      // Non-blocking: WhatsApp handoff proceeds smoothly
    });
    saveLocalEnquirySummary({
      title: property.title,
      locality: property.locality,
      purpose: resolvedPurpose,
    });
  };

  const stepHeroPhoto = (e: React.MouseEvent, delta: number) => {
    e.stopPropagation();
    if (gallery.length <= 1) return;
    setGalleryIdx((i) => (i + delta + gallery.length) % gallery.length);
  };

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const cleanName = name.trim();
    const cleanPhone = phone.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanMessage = message.trim();

    if (cleanName.length < 2) {
      setFormError('Please enter your full name.');
      return;
    }
    if (!isValidPhoneNumber(cleanPhone)) {
      setFormError('Please enter a valid 8–15 digit phone or WhatsApp number.');
      return;
    }
    if (cleanEmail && !EMAIL_REGEX.test(cleanEmail)) {
      setFormError('Please enter a valid email address.');
      return;
    }

    const canonicalPurpose = mapCanonicalPropertyPurpose(property.purpose);
    const formattedMessage = [
      visitDate ? `Preferred viewing date: ${visitDate}.` : '',
      cleanMessage,
    ]
      .filter(Boolean)
      .join(' ');

    setSubmitting(true);
    try {
      await submitEnquiry({
        name: cleanName,
        phone: cleanPhone,
        email: cleanEmail || undefined,
        propertyId: property.id,
        propertyTitle: property.title,
        propertyCode: property.code,
        locality: property.locality,
        budget: property.priceDisplay,
        purpose: canonicalPurpose,
        source: 'Website',
        message: formattedMessage,
      });
      saveLocalEnquirySummary({
        title: property.title,
        locality: property.locality,
        purpose: canonicalPurpose,
      });
      setSubmitted(true);
      setMessage('');
      setVisitDate('');
      if (!user) {
        setName('');
        setEmail('');
      }
      setPhone('');
    } catch {
      showToast('Unable to send viewing request right now. Please try WhatsApp instead.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast('Property link copied to clipboard.');
    } catch {
      showToast('Copy the URL from your browser address bar.', 'info');
    }
  };

  const quickNavItems = [
    { id: 'overview', label: 'Overview', icon: FileText },
    { id: 'specifications', label: 'Specifications', icon: Ruler },
    { id: 'amenities', label: 'Amenities', icon: ShieldCheck },
    { id: 'virtual-tour', label: '360° Tour', icon: Compass },
    { id: 'location', label: 'Location', icon: MapPin },
    ...(showEmi ? [{ id: 'emi-calculator', label: 'EMI Calculator', icon: Calculator }] : []),
  ];

  const keySpecs = [
    {
      icon: BedDouble,
      label: 'Configuration',
      value: property.configuration,
    },
    {
      icon: Bath,
      label: 'Bathrooms',
      value: `${property.bathrooms} ${property.bathrooms === 1 ? 'Bath' : 'Baths'}`,
    },
    {
      icon: Maximize2,
      label: 'Carpet Area',
      value: `${property.carpetArea.toLocaleString('en-IN')} sq. ft.`,
    },
    {
      icon: Layers,
      label: 'Floor Info',
      value: property.floorInfo || '—',
    },
    {
      icon: Compass,
      label: 'Facing',
      value: property.facing || '—',
    },
    {
      icon: Clock,
      label: 'Possession',
      value: property.possession || 'Immediate',
    },
  ];

  const specRows = [
    { icon: Building, label: 'Society / Tower', value: property.society || '—' },
    { icon: ArrowUpDown, label: 'Floor & Elevation', value: property.floorInfo || '—' },
    { icon: Compass, label: 'Orientation / Facing', value: property.facing || '—' },
    { icon: Sofa, label: 'Furnishing Status', value: property.furnishing || '—' },
    {
      icon: Maximize2,
      label: 'Super Built-Up Area',
      value: `${property.superBuiltUpArea.toLocaleString('en-IN')} sq. ft.`,
    },
    { icon: IndianRupee, label: 'Indicative Rate', value: unitRateDisplay },
    { icon: Layers, label: 'Monthly Maintenance', value: property.maintenanceMonthly || '—' },
    { icon: Car, label: 'Parking Allocation', value: property.parking || '—' },
    { icon: Calendar, label: 'Property Age', value: property.propertyAge || '—' },
    { icon: KeyRound, label: 'Ownership Structure', value: property.ownership || 'Freehold Title' },
    { icon: ShieldCheck, label: 'MahaRERA Registration', value: property.reraId || settings.mahareraId },
    { icon: FileText, label: 'Title / OC Status', value: property.ocStatus || 'Clear Title' },
  ];

  return (
    <PublicLayout>
      <div className="pt-28 pb-20 max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 flex flex-col gap-8">
        {/* Breadcrumb & Actions */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 relative">
          <div
            ref={topRuleRef}
            className="absolute inset-x-0 bottom-0 h-px bg-[#E8E3DA]"
            aria-hidden="true"
          />
          <div className="flex flex-wrap items-center gap-3 text-xs text-[#77736D]">
            <button
              type="button"
              onClick={() => navigate('/properties')}
              className="inline-flex items-center gap-2 font-medium text-[#171717] hover:text-[#967641] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              Back to Portfolio
            </button>
            <span className="text-[#D4CEC2] hidden sm:inline" aria-hidden="true">/</span>
            <button
              type="button"
              onClick={() => navigate(`/properties?locality=${encodeURIComponent(property.locality)}`)}
              className="hidden sm:inline hover:text-[#171717] transition-colors cursor-pointer"
            >
              {property.locality}
            </button>
            <span className="text-[#D4CEC2] hidden sm:inline" aria-hidden="true">/</span>
            <span className="hidden sm:inline font-mono text-[#755928] font-medium tabular-nums">
              {property.code}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => toggleFavorite(property.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 border text-xs font-medium rounded-[4px] transition-colors whitespace-nowrap cursor-pointer ${
                isFav
                  ? 'border-[#A62626]/40 bg-[#FDF2F2] text-[#8C2525]'
                  : 'border-[#E8E3DA] bg-white text-[#171717] hover:border-[#171717]'
              }`}
            >
              <Heart
                className={`w-3.5 h-3.5 ${isFav ? 'fill-[#A62626] text-[#A62626]' : ''}`}
                aria-hidden="true"
              />
              {isFav ? 'Saved' : 'Save'}
            </button>
            <button
              type="button"
              onClick={() => void handleShare()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#E8E3DA] bg-white text-xs font-medium text-[#171717] rounded-[4px] hover:border-[#171717] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
              Share
            </button>
          </div>
        </div>

        {/* Hero Gallery Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
          <div
            ref={heroGalleryRef}
            onClick={() => setLightboxOpen(true)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setLightboxOpen(true);
              }
            }}
            aria-label={`Open fullscreen gallery for ${property.title}`}
            className="lg:col-span-8 relative aspect-[16/10] bg-[#ECE8DF] rounded-[6px] overflow-hidden group cursor-pointer border border-[#E8E3DA]"
          >
            <div ref={galleryZoomRef} className="w-full h-full">
              <div ref={activeImgRef} className="w-full h-full">
                <SafeImage
                  src={gallery[safeGalleryIdx] || resolvedMedia.imageUrl}
                  alt={property.title}
                  loading="eager"
                  fetchPriority="high"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.025]"
                  fallbackLabel={property.title}
                />
              </div>
            </div>
            <div className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/45 to-transparent pointer-events-none" />
            <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/65 via-black/15 to-transparent pointer-events-none" />

            <div className="absolute top-4 left-4 z-20 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[3px] bg-[#171717]/80 backdrop-blur-[2px] text-[10px] font-semibold uppercase tracking-[0.08em] text-white">
              {property.isFeatured && (
                <Star className="w-3 h-3 text-[#B99A68] fill-[#B99A68]" aria-hidden="true" />
              )}
              <span>
                {property.isFeatured ? 'Featured · ' : ''}
                {PURPOSE_BADGE_LABEL[property.purpose] || property.purpose}
              </span>
            </div>

            {property.isVerified && (
              <span className="absolute bottom-4 left-4 z-20 inline-flex items-center gap-1.5 text-xs font-medium text-white/95 pointer-events-none">
                <ShieldCheck className="w-4 h-4 text-[#D4BE98]" aria-hidden="true" />
                MahaRERA Verified Mandate
              </span>
            )}

            {gallery.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => stepHeroPhoto(e, -1)}
                  aria-label="Previous photo"
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-[4px] bg-[#171717]/75 backdrop-blur-xs text-white flex items-center justify-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity hover:bg-[#B99A68] hover:text-[#171717] cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={(e) => stepHeroPhoto(e, 1)}
                  aria-label="Next photo"
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-[4px] bg-[#171717]/75 backdrop-blur-xs text-white flex items-center justify-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity hover:bg-[#B99A68] hover:text-[#171717] cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </>
            )}

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxOpen(true);
              }}
              className="absolute bottom-4 right-4 z-20 inline-flex items-center gap-2 px-3.5 py-2 bg-[#171717]/80 backdrop-blur-xs hover:bg-[#171717] text-white text-[11px] font-medium rounded-[4px] tabular-nums transition-colors cursor-pointer"
            >
              <Expand className="w-3.5 h-3.5 text-[#D4BE98]" aria-hidden="true" />
              <span>
                {String(safeGalleryIdx + 1).padStart(2, '0')} / {String(gallery.length).padStart(2, '0')}
              </span>
              <span className="hidden sm:inline text-white/70">· Fullscreen</span>
            </button>
          </div>

          <div className="lg:col-span-4 grid grid-cols-3 lg:grid-cols-2 lg:grid-rows-2 gap-3 lg:min-h-0">
            {gallery.slice(0, 4).map((img, i) => {
              const spanFullBottomRow = i === 2 && gallery.length === 3;
              const hasMoreOverlay = i === 3 && gallery.length > 4;
              return (
                <button
                  key={`${img}-${i}`}
                  type="button"
                  aria-label={`View photo ${i + 1} of ${property.title}`}
                  onClick={() => {
                    setGalleryIdx(i);
                    if (hasMoreOverlay) setLightboxOpen(true);
                  }}
                  className={`relative aspect-[4/3] lg:aspect-auto lg:h-full min-h-0 rounded-[6px] overflow-hidden border transition-all cursor-pointer ${
                    spanFullBottomRow ? 'lg:col-span-2' : ''
                  } ${
                    i === safeGalleryIdx
                      ? 'border-[#B99A68] ring-2 ring-[#B99A68]/30'
                      : 'border-[#E8E3DA] hover:border-[#B99A68]/70'
                  }`}
                >
                  <SafeImage
                    src={img}
                    alt={`${property.title} view ${i + 1}`}
                    className="w-full h-full object-cover"
                  />
                  {hasMoreOverlay && (
                    <span className="absolute inset-0 bg-[#171717]/60 text-white text-xs font-medium flex flex-col items-center justify-center gap-1 tabular-nums">
                      <Images className="w-4 h-4 text-[#D4BE98]" aria-hidden="true" />
                      +{gallery.length - 3} more
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Content + Sticky Enquiry Column */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <div ref={detailBlocksRef} className="lg:col-span-8 flex flex-col gap-10 min-w-0">
            {/* Header & Price Intelligence */}
            <div className="detail-reveal flex flex-col gap-5 border-b border-[#E8E3DA] pb-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex flex-col gap-2 min-w-0 flex-1">
                  <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#77736D]">
                    {property.category} · {property.listingType} ·{' '}
                    <span className="font-mono text-[#755928] tabular-nums">{property.code}</span>
                  </p>
                  <h1
                    ref={detailTitleRef}
                    className="font-display text-3xl sm:text-5xl font-medium text-[#171717] leading-[1.1] tracking-[-0.02em]"
                  >
                    {property.title}
                  </h1>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-[#6B665F]">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-[#B99A68] shrink-0" aria-hidden="true" />
                      {fullAddress}
                    </span>
                    <a
                      href={mapsQueryUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#755928] hover:text-[#171717] transition-colors whitespace-nowrap"
                    >
                      Open in Maps
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  </div>
                </div>

                <div className="w-full sm:w-auto text-left sm:text-right shrink-0 bg-[#FAF8F4] border border-[#E8E3DA] rounded-[6px] px-5 py-3.5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#77736D]">
                    Asking Price
                  </p>
                  <p className="font-display text-3xl sm:text-4xl leading-none font-medium text-[#171717] mt-1 tabular-nums">
                    {property.priceDisplay}
                  </p>
                  {unitRateDisplay !== '—' && (
                    <p className="text-[11px] font-mono text-[#755928] mt-1.5 tabular-nums">
                      {unitRateDisplay}
                    </p>
                  )}
                </div>
              </div>

              {/* 6 Icon-Backed Spec Tiles */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
                {keySpecs.map((spec) => {
                  const Icon = spec.icon;
                  return (
                    <div
                      key={spec.label}
                      className="flex items-center gap-3 bg-white border border-[#E8E3DA] rounded-[6px] p-3.5 hover:border-[#B99A68]/70 transition-colors"
                    >
                      <span className="w-9 h-9 rounded-[4px] bg-[#FAF8F4] border border-[#EFECE6] flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4 text-[#967641]" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[10px] font-medium uppercase tracking-[0.06em] text-[#77736D]">
                          {spec.label}
                        </p>
                        <p className="text-sm font-semibold text-[#171717] mt-0.5 truncate tabular-nums">
                          {spec.value}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Section Quick-Jump Bar */}
            <nav
              aria-label="Property sections"
              className="flex items-center gap-1 overflow-x-auto pb-2 border-b border-[#E8E3DA]"
            >
              {quickNavItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => scrollToSection(item.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[4px] text-xs font-medium text-[#57534E] hover:text-[#171717] hover:bg-white border border-transparent hover:border-[#E8E3DA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Icon className="w-3.5 h-3.5 text-[#967641]" aria-hidden="true" />
                    {item.label}
                  </button>
                );
              })}
            </nav>

            {/* Overview */}
            <section id="overview" className="scroll-mt-28 flex flex-col gap-5">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-[4px] bg-[#171717] text-[#D4BE98] flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-display text-2xl font-medium text-[#171717] leading-tight">
                    Residence Overview
                  </h2>
                  <p className="text-xs text-[#77736D]">
                    Architectural brief, provenance, and title clarity.
                  </p>
                </div>
              </div>

              <p className="text-sm sm:text-base text-[#4A4640] leading-[1.85]">
                {property.description}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                {[
                  {
                    icon: KeyRound,
                    label: 'Ownership',
                    value: property.ownership || 'Freehold Title',
                  },
                  {
                    icon: CheckCircle2,
                    label: 'Compliance & OC',
                    value: property.ocStatus || 'OC Received · Clear Title',
                  },
                  {
                    icon: Calendar,
                    label: 'Building Age',
                    value: property.propertyAge || 'Well Maintained',
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.label}
                      className="flex items-start gap-3 p-4 rounded-[6px] bg-[#FAF8F4] border border-[#E8E3DA]"
                    >
                      <Icon className="w-4 h-4 text-[#967641] shrink-0 mt-0.5" aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#77736D]">
                          {item.label}
                        </p>
                        <p className="text-xs font-medium text-[#171717] mt-1 leading-snug">
                          {item.value}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Specifications + Carpet Efficiency */}
            <section id="specifications" className="scroll-mt-28 flex flex-col gap-5">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-[4px] bg-[#171717] text-[#D4BE98] flex items-center justify-center shrink-0">
                    <Ruler className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="font-display text-2xl font-medium text-[#171717] leading-tight">
                      Specifications
                    </h2>
                    <p className="text-xs text-[#77736D]">
                      Verified structural measurements and statutory records.
                    </p>
                  </div>
                </div>
              </div>

              {/* Carpet Efficiency Bar */}
              {carpetEfficiency !== null && (
                <div className="bg-white border border-[#E8E3DA] rounded-[6px] p-5 flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#171717]">
                      <Maximize2 className="w-3.5 h-3.5 text-[#967641]" aria-hidden="true" />
                      Carpet-to-Built-Up Efficiency
                    </span>
                    <span className="text-sm font-mono font-semibold text-[#171717] tabular-nums">
                      {carpetEfficiency}% usable carpet
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-[3px] bg-[#EFECE6] overflow-hidden">
                    <div
                      className="h-full bg-[#171717] rounded-[3px] transition-all duration-500"
                      style={{ width: `${Math.min(100, Math.max(8, carpetEfficiency))}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#77736D] font-mono tabular-nums">
                    <span>Carpet: {property.carpetArea.toLocaleString('en-IN')} sq. ft.</span>
                    <span>Super Built-Up: {property.superBuiltUpArea.toLocaleString('en-IN')} sq. ft.</span>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 bg-white border border-[#E8E3DA] rounded-[6px] overflow-hidden">
                {specRows.map((row, idx) => {
                  const Icon = row.icon;
                  const isLastSingleRow = idx === specRows.length - 1 && specRows.length % 2 === 1;
                  return (
                    <div
                      key={row.label}
                      className={`px-5 py-3.5 flex items-center justify-between gap-4 text-xs border-b border-[#EFECE6] ${
                        idx % 2 === 0 && !isLastSingleRow ? 'sm:border-r sm:border-[#EFECE6]' : ''
                      }`}
                    >
                      <span className="inline-flex items-center gap-2 text-[#6B665F] min-w-0">
                        <Icon className="w-3.5 h-3.5 text-[#967641] shrink-0" aria-hidden="true" />
                        <span className="truncate">{row.label}</span>
                      </span>
                      <span className="font-medium text-[#171717] text-right tabular-nums shrink-0 max-w-[52%] truncate">
                        {row.value}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Amenities */}
            <section id="amenities" className="scroll-mt-28 flex flex-col gap-5">
              <div className="flex items-end justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-[4px] bg-[#171717] text-[#D4BE98] flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="font-display text-2xl font-medium text-[#171717] leading-tight">
                      Society Amenities
                    </h2>
                    <p className="text-xs text-[#77736D]">
                      Curated lifestyle, security, and wellness facilities.
                    </p>
                  </div>
                </div>
                <span className="text-xs font-mono text-[#77736D] tabular-nums shrink-0">
                  {property.amenities.length} included
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {property.amenities.map((amenity) => {
                  const Icon = resolveAmenityIcon(amenity);
                  return (
                    <div
                      key={amenity}
                      className="flex items-center gap-3 p-3.5 bg-white border border-[#E8E3DA] rounded-[6px] hover:border-[#B99A68] transition-colors"
                    >
                      <span className="w-9 h-9 rounded-[4px] bg-[#FAF8F4] border border-[#EFECE6] flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4 text-[#967641]" aria-hidden="true" />
                      </span>
                      <span className="text-xs font-medium text-[#171717] leading-snug">
                        {amenity}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* 360° Virtual Tour */}
            <section id="virtual-tour" ref={tourMaskRef} className="scroll-mt-28 flex flex-col gap-4">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-[4px] bg-[#171717] text-[#D4BE98] flex items-center justify-center shrink-0">
                  <Compass className="w-4 h-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-display text-2xl font-medium text-[#171717] leading-tight">
                    360° Virtual Tour
                  </h2>
                  <p className="text-xs text-[#77736D]">
                    Interactive panoramic walkthrough of the residence.
                  </p>
                </div>
              </div>
              <VirtualTourViewer title={property.title} />
            </section>

            {/* Interactive Location Map */}
            <section id="location" ref={mapMaskRef} className="scroll-mt-28 flex flex-col gap-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-[4px] bg-[#171717] text-[#D4BE98] flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="font-display text-2xl font-medium text-[#171717] leading-tight">
                      Neighbourhood &amp; Location
                    </h2>
                    <p className="text-xs text-[#77736D]">
                      {property.society ? `${property.society} · ` : ''}
                      {property.sector}, {property.locality}, {property.city}
                    </p>
                  </div>
                </div>
                <a
                  href={mapsQueryUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#755928] hover:text-[#171717] transition-colors"
                >
                  Directions on Google Maps
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
              <InteractiveMap properties={[property]} compact />
            </section>

            {/* Interactive EMI Calculator */}
            {showEmi && (
              <section id="emi-calculator" className="scroll-mt-28">
                <EmiCalculator defaultPrice={property.priceNumeric} />
              </section>
            )}
          </div>

          {/* Sticky Right Enquiry Panel */}
          <aside className="lg:col-span-4 lg:sticky lg:top-28 flex flex-col gap-5">
            <form
              onSubmit={handleEnquiry}
              className="bg-white border border-[#E8E3DA] rounded-[6px] p-5 sm:p-6 lg:p-7 flex flex-col gap-4"
            >
              <div className="pb-3 border-b border-[#EFECE6]">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#967641]">
                  Private Advisory Desk
                </p>
                <h3 className="font-display text-2xl font-medium text-[#171717] mt-1">
                  Arrange a Viewing
                </h3>
                <p className="text-xs text-[#77736D] mt-1.5 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#967641] shrink-0" aria-hidden="true" />
                  Direct advisory response within 15 minutes during business hours.
                </p>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#57534E]">
                  Full Name *
                </span>
                <div className="relative">
                  <User className="w-3.5 h-3.5 text-[#8E8880] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                  <input
                    type="text"
                    required
                    maxLength={ENQUIRY_FIELD_LIMITS.name}
                    placeholder="Your full name"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      setFormError(null);
                    }}
                    className="w-full h-11 pl-9 pr-3.5 bg-[#FAF8F4] border border-[#E8E3DA] rounded-[4px] text-sm text-[#171717] placeholder:text-[#969087] focus:outline-none focus:bg-white focus:border-[#B99A68] transition-colors"
                  />
                </div>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#57534E]">
                  Phone / WhatsApp *
                </span>
                <div className="relative">
                  <Phone className="w-3.5 h-3.5 text-[#8E8880] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                  <input
                    type="tel"
                    required
                    maxLength={ENQUIRY_FIELD_LIMITS.phone}
                    placeholder="+91 98XXX XXXXX"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      setFormError(null);
                    }}
                    className="w-full h-11 pl-9 pr-3.5 bg-[#FAF8F4] border border-[#E8E3DA] rounded-[4px] text-sm text-[#171717] placeholder:text-[#969087] focus:outline-none focus:bg-white focus:border-[#B99A68] transition-colors tabular-nums"
                  />
                </div>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#57534E]">
                  Email Address
                </span>
                <div className="relative">
                  <Mail className="w-3.5 h-3.5 text-[#8E8880] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                  <input
                    type="email"
                    maxLength={ENQUIRY_FIELD_LIMITS.email}
                    placeholder="name@example.com (optional)"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setFormError(null);
                    }}
                    className="w-full h-11 pl-9 pr-3.5 bg-[#FAF8F4] border border-[#E8E3DA] rounded-[4px] text-sm text-[#171717] placeholder:text-[#969087] focus:outline-none focus:bg-white focus:border-[#B99A68] transition-colors"
                  />
                </div>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#57534E]">
                  Preferred Viewing Date
                </span>
                <div className="relative">
                  <Calendar className="w-3.5 h-3.5 text-[#8E8880] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                  <input
                    type="date"
                    min={todayIsoDate()}
                    value={visitDate}
                    onChange={(e) => setVisitDate(e.target.value)}
                    className="w-full h-11 pl-9 pr-3.5 bg-[#FAF8F4] border border-[#E8E3DA] rounded-[4px] text-sm text-[#171717] focus:outline-none focus:bg-white focus:border-[#B99A68] transition-colors tabular-nums"
                  />
                </div>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#57534E]">
                  Notes / Time Preference
                </span>
                <div className="relative">
                  <MessageSquare className="w-3.5 h-3.5 text-[#8E8880] absolute left-3 top-3 pointer-events-none" aria-hidden="true" />
                  <textarea
                    rows={3}
                    maxLength={1000}
                    placeholder="Share requirements or preferred time slot..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full pl-9 pr-3.5 py-2.5 bg-[#FAF8F4] border border-[#E8E3DA] rounded-[4px] text-sm text-[#171717] placeholder:text-[#969087] focus:outline-none focus:bg-white focus:border-[#B99A68] transition-colors resize-none"
                  />
                </div>
              </label>

              {formError && (
                <p className="text-xs text-[#8C2525] bg-[#FDF2F2] p-3 border border-[#E4BBBB] rounded-[4px]">
                  {formError}
                </p>
              )}

              {submitted && (
                <p className="text-xs text-[#1A593D] bg-[#E8F3ED] p-3 border border-[#1A593D]/25 rounded-[4px] flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Thank you — your viewing request has been logged with our advisory desk.</span>
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="h-12 bg-[#171717] text-white text-xs font-semibold uppercase tracking-[0.06em] rounded-[4px] hover:bg-[#B99A68] hover:text-[#171717] transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                {submitting ? 'Sending Request...' : 'Request Private Viewing'}
              </button>

              <a
                href={waUrl}
                target="_blank"
                rel="noreferrer"
                onClick={handleWhatsAppEnquiryClick}
                className="h-11 border border-[#E8E3DA] text-center flex items-center justify-center gap-2 text-xs font-medium text-[#171717] hover:border-[#171717] transition-colors rounded-[4px]"
              >
                <MessageCircle className="w-4 h-4 text-[#216E4E]" aria-hidden="true" />
                Enquire via WhatsApp
              </a>
            </form>

            {/* Lead Advisor Card */}
            <div className="bg-[#171717] text-white rounded-[6px] p-5 sm:p-6 flex flex-col gap-4">
              <div className="flex items-center gap-3.5">
                <span className="w-12 h-12 rounded-[4px] bg-[#B99A68] text-[#171717] font-display text-lg font-semibold flex items-center justify-center shrink-0">
                  {advisorInitials}
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#D4BE98]">
                    Lead Advisor
                  </p>
                  <p className="font-display text-xl leading-tight truncate">{advisorName}</p>
                  <p className="text-xs text-white/70 truncate">{advisorRole}</p>
                </div>
              </div>

              <div className="pt-3 border-t border-white/10 flex flex-col gap-1.5 text-xs text-white/75">
                <p className="inline-flex items-center gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#D4BE98] shrink-0" aria-hidden="true" />
                  <span className="truncate font-mono text-[11px] tabular-nums">
                    MahaRERA {advisorRera}
                  </span>
                </p>
                {leadAdvisor?.territories && (
                  <p className="inline-flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-[#D4BE98] shrink-0" aria-hidden="true" />
                    <span className="truncate">{leadAdvisor.territories}</span>
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                {advisorCleanTel ? (
                  <a
                    href={advisorCleanTel}
                    className="h-10 rounded-[4px] border border-white/20 text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:border-[#D4BE98] hover:text-[#D4BE98] transition-colors tabular-nums"
                  >
                    <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    Call Desk
                  </a>
                ) : (
                  <span className="h-10 rounded-[4px] border border-white/10 text-white/40 text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-not-allowed">
                    <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    Call Desk
                  </span>
                )}
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noreferrer"
                  onClick={handleWhatsAppEnquiryClick}
                  className="h-10 rounded-[4px] bg-[#B99A68] text-[#171717] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#D4BE98] transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  WhatsApp
                </a>
              </div>
            </div>
          </aside>
        </div>

        {/* Similar Properties */}
        {similar.length > 0 && (
          <section ref={similarRef} className="pt-12 border-t border-[#E8E3DA]">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#967641]">
                  Curated Selection
                </p>
                <h2 className="font-display text-3xl font-medium text-[#171717] mt-1">
                  Similar Residences
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/properties')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#171717] hover:text-[#967641] transition-colors cursor-pointer"
              >
                Explore Full Portfolio
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {similar.map((p) => (
                <div key={p.id} className="similar-card">
                  <PropertyCard property={p} />
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      <LightboxModal
        images={gallery}
        activeIndex={safeGalleryIdx}
        isOpen={lightboxOpen}
        title={property.title}
        onClose={() => setLightboxOpen(false)}
        onChangeIndex={setGalleryIdx}
      />
    </PublicLayout>
  );
};
