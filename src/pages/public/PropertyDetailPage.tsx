import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BedDouble,
  Bath,
  Maximize2,
  MapPin,
  Heart,
  Share2,
  ShieldCheck,
  Calendar,
  Compass,
} from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { SafeImage } from '../../components/SafeImage';
import { PropertyCard } from '../../components/PropertyCard';
import { EmiCalculator } from '../../components/EmiCalculator';
import { VirtualTourViewer } from '../../components/VirtualTourViewer';
import { InteractiveMap } from '../../components/InteractiveMap';
import { LightboxModal } from '../../components/LightboxModal';
import { useApp } from '../../context/AppContext';
import { formatWhatsAppUrl } from '../../lib/utils';
import { resolvePropertyMedia } from '../../lib/propertyMediaCatalog';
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

export const PropertyDetailPage: React.FC<PropertyDetailPageProps> = ({ propertyId }) => {
  const {
    navigate,
    publishedProperties,
    properties,
    favorites,
    toggleFavorite,
    settings,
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
  const detailBlocksRef = useReveal<HTMLDivElement>({ y: 24, staggerSelector: '.detail-reveal', stagger: 0.08 });
  const heroGalleryRef = useMaskReveal<HTMLButtonElement>('center', 0.04);
  const activeImgRef = usePanelTransition<HTMLDivElement>(galleryIdx, { y: 0, duration: 0.46, blur: 4 });
  const galleryZoomRef = useSlowZoomMount<HTMLDivElement>(1.06, 1.15);
  const topRuleRef = useKineticRule<HTMLDivElement>(0.05);
  const tourMaskRef = useMaskReveal<HTMLDivElement>('up', 0.05);
  const mapMaskRef = useMaskReveal<HTMLDivElement>('up', 0.05);
  const similarRef = useReveal<HTMLElement>({ y: 24, staggerSelector: '.similar-card', stagger: 0.08 });

  // Enquiry / Site Visit form
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [visitDate, setVisitDate] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  if (!property) {
    return (
      <PublicLayout>
        <div className="pt-36 pb-24 text-center px-6">
          <h1 className="font-display text-3xl text-[#171717]">Residence not found</h1>
          <button
            type="button"
            onClick={() => navigate('/properties')}
            className="mt-6 px-6 py-3 bg-[#171717] text-white text-xs font-semibold uppercase tracking-[0.06em]"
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
    .filter((p) => p.id !== property.id && (p.locality === property.locality || p.purpose === property.purpose))
    .slice(0, 3);

  const waUrl = formatWhatsAppUrl(
    settings.whatsapp,
    `Hi ${settings.companyName}, I would like to arrange a viewing for ${property.title} (ID: ${property.code}) listed at ${property.priceDisplay}.`
  );

  const handleEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    setSubmitting(true);
    try {
      await submitEnquiry({
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        propertyId: property.id,
        propertyTitle: property.title,
        propertyCode: property.code,
        locality: `${property.locality} · ${property.priceDisplay}`,
        purpose: property.purpose === 'rent' ? 'Rent' : property.purpose === 'commercial' ? 'Commercial' : 'Buy',
        source: 'Website',
        message: `${visitDate ? `Preferred viewing: ${visitDate}. ` : ''}${message.trim()}`,
      });
      try {
        const existing = JSON.parse(localStorage.getItem('aurelia_my_enquiries_v1') || '[]') as {
          title: string;
          locality: string;
          purpose: string;
          date: string;
        }[];
        const summary = {
          title: property.title,
          locality: `${property.locality} · ${property.priceDisplay}`,
          purpose:
            property.purpose === 'rent'
              ? 'Rent'
              : property.purpose === 'commercial'
              ? 'Commercial'
              : 'Buy',
          date: new Date().toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          }),
        };
        localStorage.setItem(
          'aurelia_my_enquiries_v1',
          JSON.stringify([summary, ...existing].slice(0, 20))
        );
      } catch {
        // ignore storage errors
      }
      setSubmitted(true);
      setName('');
      setPhone('');
      setEmail('');
      setMessage('');
      setVisitDate('');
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

  return (
    <PublicLayout>
      <div className="pt-28 pb-20 max-w-[1380px] mx-auto px-6 lg:px-10 flex flex-col gap-10">
        {/* Breadcrumb & Actions */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 relative">
          <div ref={topRuleRef} className="absolute inset-x-0 bottom-0 h-px bg-[#E8E3DA]" aria-hidden="true" />
          <button
            type="button"
            onClick={() => navigate('/properties')}
            className="inline-flex items-center gap-2 text-xs font-medium text-[#77736D] hover:text-[#171717]"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Residences
          </button>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => toggleFavorite(property.id)}
              className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#E8E3DA] bg-white text-xs font-medium rounded-[4px] hover:border-[#171717]"
            >
              <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-[#A62626] text-[#A62626]' : ''}`} />
              {isFav ? 'Saved' : 'Save'}
            </button>
            <button
              type="button"
              onClick={() => void handleShare()}
              className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#E8E3DA] bg-white text-xs font-medium rounded-[4px] hover:border-[#171717]"
            >
              <Share2 className="w-3.5 h-3.5" />
              Share
            </button>
          </div>
        </div>

        {/* Hero Gallery Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <button
            ref={heroGalleryRef}
            type="button"
            onClick={() => setLightboxOpen(true)}
            className="lg:col-span-8 relative aspect-[16/10] bg-[#ECE8DF] overflow-hidden group text-left"
          >
            <div ref={galleryZoomRef} className="w-full h-full">
              <div ref={activeImgRef} className="w-full h-full">
                <SafeImage
                  src={gallery[safeGalleryIdx] || resolvedMedia.imageUrl}
                  alt={property.title}
                  loading="eager"
                  fetchPriority="high"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                  fallbackLabel={property.title}
                />
              </div>
            </div>
            <span className="absolute bottom-4 right-4 px-3.5 py-2 bg-[#171717]/80 backdrop-blur-sm text-white text-[11px] font-medium rounded-[4px] tabular-nums">
              Open Fullscreen Gallery ({gallery.length})
            </span>
          </button>

          <div className="lg:col-span-4 grid grid-cols-3 lg:grid-cols-2 lg:grid-rows-2 gap-3 lg:min-h-0">
            {gallery.slice(0, 4).map((img, i) => {
              const spanFullBottomRow = i === 2 && gallery.length === 3;
              return (
                <button
                  key={`${img}-${i}`}
                  type="button"
                  aria-label={`View photo ${i + 1} of ${property.title}`}
                  onClick={() => {
                    setGalleryIdx(i);
                    if (i === 3 && gallery.length > 4) setLightboxOpen(true);
                  }}
                  className={`relative aspect-[4/3] lg:aspect-auto lg:h-full min-h-0 overflow-hidden border transition-colors cursor-pointer ${
                    spanFullBottomRow ? 'lg:col-span-2' : ''
                  } ${
                    i === safeGalleryIdx ? 'border-[#B99A68] ring-1 ring-[#B99A68]/40' : 'border-[#E8E3DA] hover:border-[#B99A68]/60'
                  }`}
                >
                  <SafeImage src={img} alt={`${property.title} view ${i + 1}`} className="w-full h-full object-cover" />
                  {i === 3 && gallery.length > 4 && (
                    <span className="absolute inset-0 bg-black/55 text-white text-xs font-medium flex items-center justify-center tabular-nums">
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
          <div ref={detailBlocksRef} className="lg:col-span-8 flex flex-col gap-12">
            {/* Header & Quick Specs */}
            <div className="detail-reveal flex flex-col gap-4 border-b border-[#E8E3DA] pb-8">
              <div className="flex flex-wrap items-baseline justify-between gap-4">
                <p className="text-xs text-[#77736D] tracking-[0.04em]">
                  {property.code} · {property.category} · {property.listingType}
                </p>
                <p className="font-display text-3xl sm:text-4xl font-medium text-[#171717] tabular-nums">
                  {property.priceDisplay}
                </p>
              </div>
              <h1
                ref={detailTitleRef}
                className="font-display text-3xl sm:text-5xl font-medium text-[#171717] leading-[1.12] tracking-[-0.02em]"
              >
                {property.title}
              </h1>
              <p className="text-sm text-[#77736D] flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#B99A68]" />
                {property.address || `${property.sector}, ${property.locality}, ${property.city}`}
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4">
                {[
                  { icon: BedDouble, label: 'Configuration', value: property.configuration },
                  { icon: Bath, label: 'Bathrooms', value: `${property.bathrooms} Baths` },
                  { icon: Maximize2, label: 'Carpet Area', value: `${property.carpetArea.toLocaleString('en-IN')} sq. ft.` },
                  { icon: ShieldCheck, label: 'Possession', value: property.possession },
                ].map((spec) => {
                  const Icon = spec.icon;
                  return (
                    <div key={spec.label} className="bg-white border border-[#E8E3DA] p-4">
                      <Icon className="w-4 h-4 text-[#B99A68] mb-2" />
                      <p className="text-[11px] uppercase tracking-[0.06em] text-[#77736D]">
                        {spec.label}
                      </p>
                      <p className="text-sm font-semibold text-[#171717] mt-0.5 tabular-nums">
                        {spec.value}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Description */}
            <div className="flex flex-col gap-3">
              <h2 className="font-display text-2xl font-medium text-[#171717]">
                Residence Overview
              </h2>
              <p className="text-sm sm:text-base text-[#55514B] leading-[1.8]">
                {property.description}
              </p>
            </div>

            {/* Specifications Table */}
            <div className="flex flex-col gap-4">
              <h2 className="font-display text-2xl font-medium text-[#171717]">Specifications</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 divide-y divide-[#E8E3DA] border-y border-[#E8E3DA] bg-white px-6">
                {[
                  ['Society / Tower', property.society],
                  ['Floor Info', property.floorInfo],
                  ['Facing', property.facing],
                  ['Furnishing', property.furnishing],
                  ['Super Built-Up', `${property.superBuiltUpArea.toLocaleString('en-IN')} sq. ft.`],
                  ['Rate / sq. ft.', property.pricePerSqFt],
                  ['Maintenance', property.maintenanceMonthly],
                  ['Parking', property.parking],
                  ['MahaRERA ID', property.reraId],
                  ['Title / OC Status', property.ocStatus],
                ].map(([label, val]) => (
                  <div key={label} className="py-3.5 flex items-center justify-between gap-4 text-xs">
                    <span className="text-[#77736D]">{label}</span>
                    <span className="font-medium text-[#171717] text-right tabular-nums">{val}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Amenities */}
            <div className="flex flex-col gap-4">
              <h2 className="font-display text-2xl font-medium text-[#171717]">Amenities</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {property.amenities.map((amenity) => (
                  <div
                    key={amenity}
                    className="py-3 px-4 bg-white border border-[#E8E3DA] text-xs font-medium text-[#222222]"
                  >
                    {amenity}
                  </div>
                ))}
              </div>
            </div>

            {/* 360° Virtual Tour */}
            <div ref={tourMaskRef} className="flex flex-col gap-4">
              <div className="flex items-center gap-2">
                <Compass className="w-5 h-5 text-[#B99A68]" />
                <h2 className="font-display text-2xl font-medium text-[#171717]">
                  360° Virtual Tour
                </h2>
              </div>
              <VirtualTourViewer title={property.title} />
            </div>

            {/* Interactive Location Map */}
            <div ref={mapMaskRef} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <h2 className="font-display text-2xl font-medium text-[#171717]">
                  Neighbourhood &amp; Location
                </h2>
                <p className="text-xs text-[#77736D]">
                  {property.society ? `${property.society} · ` : ''}
                  {property.sector}, {property.locality}, {property.city}
                </p>
              </div>
              <InteractiveMap properties={[property]} compact />
            </div>

            {/* Interactive EMI Calculator */}
            {property.purpose !== 'rent' && property.purpose !== 'pg' && (
              <EmiCalculator defaultPrice={property.priceNumeric} />
            )}
          </div>

          {/* Sticky Right Enquiry Panel */}
          <aside className="lg:col-span-4 lg:sticky lg:top-28 flex flex-col gap-5">
            <form
              onSubmit={handleEnquiry}
              className="bg-white border border-[#E8E3DA] p-6 lg:p-7 flex flex-col gap-4"
            >
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#B99A68]">
                  Private Enquiry
                </p>
                <h3 className="font-display text-2xl font-medium text-[#171717] mt-1">
                  Arrange a Viewing
                </h3>
                <p className="text-xs text-[#77736D] mt-1">
                  Direct advisory response within 15 minutes during business hours.
                </p>
              </div>

              <input
                type="text"
                required
                placeholder="Full Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-11 px-3.5 bg-[#F7F5F0] border border-[#E8E3DA] rounded-[4px] text-sm focus:outline-none focus:border-[#B99A68]"
              />
              <input
                type="tel"
                required
                placeholder="Phone / WhatsApp (+91)"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-11 px-3.5 bg-[#F7F5F0] border border-[#E8E3DA] rounded-[4px] text-sm focus:outline-none focus:border-[#B99A68]"
              />
              <input
                type="email"
                placeholder="Email Address (optional)"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 px-3.5 bg-[#F7F5F0] border border-[#E8E3DA] rounded-[4px] text-sm focus:outline-none focus:border-[#B99A68]"
              />
              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-[#77736D] flex items-center gap-1">
                  <Calendar className="w-3 h-3" /> Preferred Viewing Date (optional)
                </span>
                <input
                  type="date"
                  value={visitDate}
                  onChange={(e) => setVisitDate(e.target.value)}
                  className="h-11 px-3.5 bg-[#F7F5F0] border border-[#E8E3DA] rounded-[4px] text-sm focus:outline-none focus:border-[#B99A68]"
                />
              </label>
              <textarea
                rows={3}
                placeholder="Share requirements or preferred time slot..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="p-3.5 bg-[#F7F5F0] border border-[#E8E3DA] rounded-[4px] text-sm focus:outline-none focus:border-[#B99A68] resize-none"
              />

              {submitted && (
                <p className="text-xs text-[#216E4E] bg-[#E3F2EB] p-3 border border-[#216E4E]/25">
                  Thank you — your viewing request has been logged with our advisory desk.
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="h-12 bg-[#171717] text-white text-xs font-semibold uppercase tracking-[0.06em] rounded-[4px] hover:bg-[#B99A68] hover:text-[#171717] transition-colors disabled:opacity-60"
              >
                {submitting ? 'Sending Request...' : 'Request Private Viewing'}
              </button>

              <a
                href={waUrl}
                target="_blank"
                rel="noreferrer"
                className="h-11 border border-[#E8E3DA] text-center flex items-center justify-center text-xs font-medium text-[#171717] hover:border-[#171717] transition-colors rounded-[4px]"
              >
                Enquire via WhatsApp
              </a>
            </form>

            <div className="bg-[#171717] text-white p-6 flex flex-col gap-2">
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#B99A68]">
                Lead Advisor
              </p>
              <p className="font-display text-xl">Rohan Kulkarni</p>
              <p className="text-xs text-white/70">Principal Broker · MahaRERA {settings.mahareraId}</p>
              <p className="text-xs text-[#B99A68] tabular-nums pt-1">{settings.whatsapp}</p>
            </div>
          </aside>
        </div>

        {/* Similar Properties */}
        {similar.length > 0 && (
          <section ref={similarRef} className="pt-12 border-t border-[#E8E3DA]">
            <h2 className="font-display text-3xl font-medium text-[#171717] mb-8">
              Similar Residences
            </h2>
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
