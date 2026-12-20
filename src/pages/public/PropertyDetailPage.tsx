import React, { useMemo, useState } from 'react';
import { PublicLayout } from '../../components/PublicLayout';
import { SafeImage } from '../../components/SafeImage';
import { useApp } from '../../context/AppContext';
import { formatINR, formatWhatsAppUrl } from '../../lib/utils';

interface PropertyDetailPageProps {
  propertyId: string;
}

export const PropertyDetailPage: React.FC<PropertyDetailPageProps> = ({ propertyId }) => {
  const {
    properties,
    publishedProperties,
    navigate,
    favorites,
    toggleFavorite,
    settings,
    submitEnquiry,
    showToast,
  } = useApp();

  const property = useMemo(
    () =>
      properties.find((p) => p.id === propertyId || p.slug === propertyId) ||
      publishedProperties[0],
    [properties, publishedProperties, propertyId]
  );

  const gallery = useMemo(() => {
    if (!property) return [];
    const list = [property.imageUrl, ...(property.galleryUrls || [])].filter(Boolean);
    return Array.from(new Set(list));
  }, [property]);

  const [activePhoto, setActivePhoto] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [planTab, setPlanTab] = useState<'primary' | 'study'>('primary');

  // EMI calculator state
  const baseLoan = useMemo(() => {
    if (!property || property.purpose === 'rent' || property.purpose === 'pg') {
      return 19600000;
    }
    return Math.round(property.priceNumeric * 0.8);
  }, [property]);

  const [loanAmount, setLoanAmount] = useState<number>(baseLoan);
  const [interestRate, setInterestRate] = useState<number>(8.5);
  const [tenureYears, setTenureYears] = useState<number>(20);

  const emiResult = useMemo(() => {
    const P = loanAmount;
    const r = interestRate / 12 / 100;
    const n = tenureYears * 12;
    if (r === 0 || n === 0) return { emi: 0, totalInterest: 0 };
    const emi = (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    return { emi, totalInterest: emi * n - P };
  }, [loanAmount, interestRate, tenureYears]);

  // Booking form state
  const [visitorName, setVisitorName] = useState('');
  const [visitorPhone, setVisitorPhone] = useState('');
  const [visitDate, setVisitDate] = useState('');
  const [visitMessage, setVisitMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  if (!property) {
    return (
      <PublicLayout>
        <div className="max-w-4xl mx-auto px-6 py-20 text-center">
          <h1 className="font-headline text-2xl font-semibold">Property not found</h1>
          <button
            type="button"
            onClick={() => navigate('/properties')}
            className="mt-4 px-5 py-2.5 rounded-lg bg-primary text-on-primary text-sm font-medium"
          >
            Browse Properties
          </button>
        </div>
      </PublicLayout>
    );
  }

  const isFav = favorites.includes(property.id);

  const handleBookViewing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!visitorName.trim() || !visitorPhone.trim()) return;
    setSubmitting(true);
    try {
      await submitEnquiry({
        name: visitorName,
        phone: visitorPhone,
        propertyId: property.id,
        propertyTitle: property.title,
        propertyCode: property.code,
        locality: `${property.locality} · ${property.priceDisplay}`,
        purpose: property.purpose === 'rent' ? 'Rent' : 'Buy',
        source: 'Website',
        message: `${visitDate ? `Preferred slot: ${visitDate}. ` : ''}${visitMessage || 'Requesting private viewing.'}`,
      });
      setSubmitted(true);
      setVisitorName('');
      setVisitorPhone('');
      setVisitDate('');
      setVisitMessage('');
    } finally {
      setSubmitting(false);
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      showToast('Property link copied to clipboard.', 'info');
    } catch {
      showToast('Share URL ready in your browser address bar.', 'info');
    }
  };

  const waUrl = formatWhatsAppUrl(
    settings.whatsapp,
    `Hi ${settings.companyName}, please share availability for ${property.title} (${property.code}) in ${property.locality}.`
  );

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col gap-8">
        {/* Breadcrumbs & Actions */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <nav className="flex flex-wrap items-center gap-1.5 text-xs text-on-surface-variant">
            <button type="button" onClick={() => navigate('/')} className="hover:text-primary">
              Home
            </button>
            <span className="material-symbols-outlined text-[14px]">chevron_right</span>
            <button
              type="button"
              onClick={() => navigate(`/properties?purpose=${property.purpose}`)}
              className="hover:text-primary capitalize"
            >
              {property.purpose}
            </button>
            <span className="material-symbols-outlined text-[14px]">chevron_right</span>
            <button
              type="button"
              onClick={() => navigate(`/properties?locality=${encodeURIComponent(property.locality)}`)}
              className="hover:text-primary"
            >
              {property.locality}
            </button>
            <span className="material-symbols-outlined text-[14px]">chevron_right</span>
            <span className="text-on-surface font-medium">{property.title}</span>
          </nav>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-on-surface-variant tabular-nums mr-2">ID: {property.code}</span>
            <button
              type="button"
              onClick={() => toggleFavorite(property.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-outline-variant bg-surface-container-lowest hover:bg-surface-container text-on-surface"
            >
              <span
                className={`material-symbols-outlined text-[16px] ${
                  isFav ? 'material-symbols-filled text-error' : ''
                }`}
              >
                favorite
              </span>
              {isFav ? 'Saved' : 'Save'}
            </button>
            <button
              type="button"
              onClick={() => void handleShare()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-outline-variant bg-surface-container-lowest hover:bg-surface-container text-on-surface"
            >
              <span className="material-symbols-outlined text-[16px]">share</span>
              Share
            </button>
          </div>
        </div>

        {/* Gallery */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            className="lg:col-span-8 relative aspect-[16/10] rounded-2xl overflow-hidden bg-surface-container text-left group"
          >
            <SafeImage
              src={gallery[activePhoto] || property.imageUrl}
              alt={property.title}
              className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
              fallbackLabel={property.title}
            />
            <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/65 to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-white text-xs">
              <span>
                {property.isVerified ? 'MahaRERA Verified' : 'Verified Listing'} ·{' '}
                {property.possession}
              </span>
              <span className="inline-flex items-center gap-1.5 bg-black/50 backdrop-blur-sm px-3 py-1.5 rounded-lg">
                <span className="material-symbols-outlined text-[16px]">photo_library</span>
                View Gallery ({gallery.length})
              </span>
            </div>
          </button>

          <div className="lg:col-span-4 grid grid-cols-2 gap-3">
            {gallery.slice(0, 4).map((url, idx) => (
              <button
                key={url}
                type="button"
                onClick={() => setActivePhoto(idx)}
                className={`relative aspect-[4/3] lg:aspect-auto rounded-xl overflow-hidden border-2 transition-colors ${
                  activePhoto === idx ? 'border-primary' : 'border-transparent'
                }`}
              >
                <SafeImage
                  src={url}
                  alt={`${property.title} view ${idx + 1}`}
                  className="w-full h-full object-cover"
                />
              </button>
            ))}
          </div>
        </div>

        {/* Main Content + Sticky Enquiry Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 flex flex-col gap-8">
            {/* Title & Price */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-outline-variant">
              <div>
                <p className="text-xs text-on-surface-variant flex items-center gap-1 mb-1">
                  <span className="material-symbols-outlined text-[15px]">location_on</span>
                  {property.address}
                </p>
                <h1 className="font-headline text-3xl sm:text-4xl font-bold text-on-surface tracking-tight">
                  {property.title}
                </h1>
                <p className="text-sm text-on-surface-variant mt-1">
                  {property.society} · {property.facing} · {property.floorInfo}
                </p>
              </div>
              <div className="sm:text-right shrink-0">
                <p className="font-headline text-3xl font-bold text-primary tabular-nums">
                  {property.priceDisplay}
                </p>
                <p className="text-xs text-on-surface-variant mt-0.5 tabular-nums">
                  {property.pricePerSqFt} · Base guide
                </p>
              </div>
            </div>

            {/* 4 Key Specs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { icon: 'bed', label: 'Configuration', value: property.configuration },
                { icon: 'bathtub', label: 'Bathrooms', value: `${property.bathrooms} Baths` },
                {
                  icon: 'square_foot',
                  label: 'Carpet Area',
                  value: `${property.carpetArea.toLocaleString('en-IN')} sq. ft.`,
                },
                { icon: 'directions_car', label: 'Parking', value: property.parking },
              ].map((spec) => (
                <div
                  key={spec.label}
                  className="p-4 rounded-xl bg-surface-container-lowest border border-outline-variant/80 flex flex-col gap-1"
                >
                  <span className="material-symbols-outlined text-[20px] text-primary">
                    {spec.icon}
                  </span>
                  <span className="text-xs text-on-surface-variant">{spec.label}</span>
                  <span className="font-headline text-base font-semibold text-on-surface tabular-nums">
                    {spec.value}
                  </span>
                </div>
              ))}
            </div>

            {/* Overview */}
            <section className="flex flex-col gap-4">
              <h2 className="font-headline text-xl font-semibold text-on-surface">
                Property Overview
              </h2>
              <p className="text-sm text-on-surface-variant leading-relaxed">
                {property.description}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-5 rounded-xl bg-surface-container-low border border-outline-variant/60 text-xs">
                {[
                  ['Super Built-up', `${property.superBuiltUpArea.toLocaleString('en-IN')} sq. ft.`],
                  ['Floor', property.floorInfo],
                  ['Facing', property.facing],
                  ['Furnishing', property.furnishing],
                  ['Ownership', property.ownership],
                  ['Property Age', property.propertyAge],
                  ['Maintenance', property.maintenanceMonthly],
                  ['Possession', property.possession],
                ].map(([label, val]) => (
                  <div key={label} className="flex flex-col gap-0.5">
                    <span className="text-on-surface-variant">{label}</span>
                    <span className="font-semibold text-on-surface tabular-nums">{val}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* Amenities */}
            <section className="flex flex-col gap-4">
              <h2 className="font-headline text-xl font-semibold text-on-surface">
                Amenities &amp; Society Features
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {property.amenities.map((amenity) => (
                  <div
                    key={amenity}
                    className="p-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant/70 flex items-center gap-2.5 text-sm text-on-surface"
                  >
                    <span className="material-symbols-outlined text-[18px] text-primary">
                      check_circle
                    </span>
                    <span className="truncate">{amenity}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* Floor Plans */}
            <section className="p-6 rounded-xl bg-surface-container-lowest border border-outline-variant/80 flex flex-col gap-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-headline text-xl font-semibold text-on-surface">
                    Floor Plans
                  </h2>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    Select a unit configuration to inspect room dimensions
                  </p>
                </div>
                <div className="inline-flex p-1 rounded-lg bg-surface-container border border-outline-variant self-start">
                  <button
                    type="button"
                    onClick={() => setPlanTab('primary')}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                      planTab === 'primary'
                        ? 'bg-primary text-on-primary'
                        : 'text-on-surface-variant'
                    }`}
                  >
                    {property.configuration} · {property.carpetArea} sq. ft.
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlanTab('study')}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                      planTab === 'study'
                        ? 'bg-primary text-on-primary'
                        : 'text-on-surface-variant'
                    }`}
                  >
                    + Study · {property.carpetArea + 260} sq. ft.
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                <div className="md:col-span-7 grid grid-cols-2 gap-3 bg-surface-container-low p-4 rounded-xl border border-outline-variant/60 text-xs">
                  <div className="col-span-2 p-4 rounded-lg bg-surface-container-lowest border border-outline-variant">
                    <p className="font-semibold text-on-surface">Living &amp; Dining</p>
                    <p className="text-on-surface-variant tabular-nums mt-0.5">
                      {planTab === 'primary' ? "22'0\" × 14'6\"" : "24'0\" × 15'0\""}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-lg bg-surface-container-lowest border border-outline-variant">
                    <p className="font-semibold text-on-surface">Master Suite</p>
                    <p className="text-on-surface-variant tabular-nums mt-0.5">15&apos;0&quot; × 12&apos;0&quot;</p>
                  </div>
                  <div className="p-3.5 rounded-lg bg-surface-container-lowest border border-outline-variant">
                    <p className="font-semibold text-on-surface">Kitchen</p>
                    <p className="text-on-surface-variant tabular-nums mt-0.5">12&apos;0&quot; × 9&apos;0&quot;</p>
                  </div>
                  <div className="p-3.5 rounded-lg bg-surface-container-lowest border border-outline-variant">
                    <p className="font-semibold text-on-surface">Bedroom 2</p>
                    <p className="text-on-surface-variant tabular-nums mt-0.5">12&apos;0&quot; × 11&apos;0&quot;</p>
                  </div>
                  <div className="p-3.5 rounded-lg bg-surface-container-lowest border border-outline-variant">
                    <p className="font-semibold text-on-surface">
                      {planTab === 'primary' ? 'Deck Balcony' : 'Private Study'}
                    </p>
                    <p className="text-on-surface-variant tabular-nums mt-0.5">
                      {planTab === 'primary' ? "18'0\" × 5'0\"" : "11'0\" × 9'6\""}
                    </p>
                  </div>
                </div>
                <div className="md:col-span-5 flex flex-col gap-3 text-xs">
                  <p className="font-headline text-sm font-semibold text-on-surface">
                    {planTab === 'primary' ? 'Classic Residence' : 'Residence + Study'}
                  </p>
                  <div className="flex justify-between py-2 border-b border-outline-variant/60">
                    <span className="text-on-surface-variant">Carpet Area</span>
                    <span className="font-semibold tabular-nums">
                      {(planTab === 'primary'
                        ? property.carpetArea
                        : property.carpetArea + 260
                      ).toLocaleString('en-IN')}{' '}
                      sq. ft.
                    </span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-outline-variant/60">
                    <span className="text-on-surface-variant">Super Built-up</span>
                    <span className="font-semibold tabular-nums">
                      {(planTab === 'primary'
                        ? property.superBuiltUpArea
                        : property.superBuiltUpArea + 340
                      ).toLocaleString('en-IN')}{' '}
                      sq. ft.
                    </span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-on-surface-variant">Indicative Price</span>
                    <span className="font-semibold text-primary tabular-nums">
                      {property.priceDisplay}
                    </span>
                  </div>
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-outline-variant hover:bg-surface-container font-medium text-on-surface"
                  >
                    <span className="material-symbols-outlined text-[16px]">description</span>
                    Request Detailed Brochure
                  </a>
                </div>
              </div>
            </section>

            {/* MahaRERA & EMI Calculator */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <section className="p-6 rounded-xl bg-surface-container-lowest border border-outline-variant/80 flex flex-col gap-3">
                <div className="flex items-center gap-2 text-primary">
                  <span className="material-symbols-outlined text-[22px]">verified_user</span>
                  <h2 className="font-headline text-lg font-semibold text-on-surface">
                    MahaRERA &amp; Legal
                  </h2>
                </div>
                <p className="text-xs text-on-surface-variant leading-relaxed">
                  Independently verified title, Occupation Certificate, and MahaRERA registration{' '}
                  <strong className="text-on-surface tabular-nums">{property.reraId}</strong>.
                </p>
                <div className="pt-2 flex flex-col gap-2 text-xs">
                  <div className="flex justify-between py-1.5 border-b border-outline-variant/50">
                    <span className="text-on-surface-variant">Project Name</span>
                    <span className="font-medium text-on-surface">{property.society}</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-outline-variant/50">
                    <span className="text-on-surface-variant">OC &amp; Title Status</span>
                    <span className="font-medium text-success">{property.ocStatus}</span>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <span className="text-on-surface-variant">Est. Stamp Duty (MH)</span>
                    <span className="font-medium tabular-nums">6% (5% Women)</span>
                  </div>
                </div>
              </section>

              <section className="p-6 rounded-xl bg-surface-container-lowest border border-outline-variant/80 flex flex-col gap-4">
                <div>
                  <h2 className="font-headline text-lg font-semibold text-on-surface">
                    Home Loan EMI Calculator
                  </h2>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    Estimate monthly commitment based on 80% financing
                  </p>
                </div>

                <label className="flex flex-col gap-1 text-xs">
                  <span className="flex justify-between">
                    <span className="text-on-surface-variant">Loan Amount</span>
                    <span className="font-semibold tabular-nums">{formatINR(loanAmount)}</span>
                  </span>
                  <input
                    type="range"
                    min={2000000}
                    max={80000000}
                    step={500000}
                    value={loanAmount}
                    onChange={(e) => setLoanAmount(Number(e.target.value))}
                    className="accent-primary"
                  />
                </label>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <label className="flex flex-col gap-1">
                    <span className="text-on-surface-variant">Rate (% p.a.)</span>
                    <input
                      type="number"
                      step="0.1"
                      min="6"
                      max="15"
                      value={interestRate}
                      onChange={(e) => setInterestRate(Number(e.target.value))}
                      className="rounded-lg bg-surface-container-low border border-outline-variant px-2.5 py-1.5 tabular-nums"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-on-surface-variant">Tenure (Years)</span>
                    <input
                      type="number"
                      min="5"
                      max="30"
                      value={tenureYears}
                      onChange={(e) => setTenureYears(Number(e.target.value))}
                      className="rounded-lg bg-surface-container-low border border-outline-variant px-2.5 py-1.5 tabular-nums"
                    />
                  </label>
                </div>

                <div className="p-3.5 rounded-lg bg-surface-container-low flex items-center justify-between">
                  <div>
                    <p className="text-[11px] text-on-surface-variant">Estimated Monthly EMI</p>
                    <p className="font-headline text-xl font-bold text-primary tabular-nums">
                      ₹{Math.round(emiResult.emi).toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div className="text-right text-[11px] text-on-surface-variant tabular-nums">
                    <p>Total Interest</p>
                    <p className="font-semibold text-on-surface">
                      {formatINR(emiResult.totalInterest)}
                    </p>
                  </div>
                </div>
              </section>
            </div>
          </div>

          {/* Sticky Booking Sidebar */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24">
            <div className="p-6 rounded-2xl bg-surface-container-lowest border border-outline-variant flex flex-col gap-5">
              <div>
                <h2 className="font-headline text-xl font-semibold text-on-surface">
                  Schedule Private Viewing
                </h2>
                <p className="text-xs text-on-surface-variant mt-1">
                  Senior advisor Rohan Kulkarni responds within 15 minutes.
                </p>
              </div>

              <form onSubmit={handleBookViewing} className="flex flex-col gap-3">
                <input
                  type="text"
                  required
                  value={visitorName}
                  onChange={(e) => setVisitorName(e.target.value)}
                  placeholder="Full Name"
                  className="rounded-lg bg-surface-container-low border border-outline-variant px-3.5 py-2.5 text-sm focus:outline-none focus:border-primary"
                />
                <input
                  type="tel"
                  required
                  value={visitorPhone}
                  onChange={(e) => setVisitorPhone(e.target.value)}
                  placeholder="Phone / WhatsApp Number"
                  className="rounded-lg bg-surface-container-low border border-outline-variant px-3.5 py-2.5 text-sm focus:outline-none focus:border-primary"
                />
                <input
                  type="text"
                  value={visitDate}
                  onChange={(e) => setVisitDate(e.target.value)}
                  placeholder="Preferred Day & Time (e.g. Saturday 4 PM)"
                  className="rounded-lg bg-surface-container-low border border-outline-variant px-3.5 py-2.5 text-sm focus:outline-none focus:border-primary"
                />
                <textarea
                  rows={3}
                  value={visitMessage}
                  onChange={(e) => setVisitMessage(e.target.value)}
                  placeholder="Any specific questions about parking, floor plan, or possession?"
                  className="rounded-lg bg-surface-container-low border border-outline-variant px-3.5 py-2.5 text-sm focus:outline-none focus:border-primary resize-none"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-colors disabled:opacity-60"
                >
                  {submitting ? 'Sending Request...' : 'Book Private Viewing'}
                </button>
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-3 rounded-lg border border-outline-variant text-on-surface text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-surface-container transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]">chat</span>
                  Chat on WhatsApp
                </a>
              </form>

              {submitted && (
                <div className="p-3 rounded-lg bg-secondary-container text-primary text-xs flex items-start gap-2">
                  <span className="material-symbols-outlined text-[16px] shrink-0">check_circle</span>
                  <span>
                    Request received! Rohan Kulkarni will confirm your viewing slot within 15
                    minutes.
                  </span>
                </div>
              )}

              <p className="text-[11px] text-on-surface-variant text-center">
                Zero brokerage on direct developer inventory · 100% verified listing
              </p>
            </div>
          </aside>
        </div>
      </div>

      {/* Lightbox Modal */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-6"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Close gallery"
            className="absolute top-6 right-6 w-10 h-10 rounded-full bg-white/15 text-white flex items-center justify-center hover:bg-white/25"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
          <div className="max-w-5xl w-full flex flex-col gap-4" onClick={(e) => e.stopPropagation()}>
            <div className="aspect-[16/10] rounded-xl overflow-hidden bg-black">
              <SafeImage
                src={gallery[activePhoto] || property.imageUrl}
                alt={property.title}
                className="w-full h-full object-contain"
              />
            </div>
            <div className="flex items-center justify-center gap-2">
              {gallery.map((url, idx) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setActivePhoto(idx)}
                  className={`w-16 h-12 rounded-lg overflow-hidden border-2 ${
                    idx === activePhoto ? 'border-accent' : 'border-transparent opacity-60'
                  }`}
                >
                  <SafeImage src={url} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </PublicLayout>
  );
};
