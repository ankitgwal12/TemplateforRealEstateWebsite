import React, { useState } from 'react';
import { PublicLayout } from '../../components/PublicLayout';
import { PropertyCard } from '../../components/PropertyCard';
import { SafeImage } from '../../components/SafeImage';
import { useApp } from '../../context/AppContext';
import { OTHER_LOCALITIES, POPULAR_LOCALITIES, STITCH_IMAGES } from '../../data/seedData';
import { formatWhatsAppUrl } from '../../lib/utils';

export const HomePage: React.FC = () => {
  const { navigate, publishedProperties, publishedTestimonials, settings, submitEnquiry } =
    useApp();

  const [purpose, setPurpose] = useState<'buy' | 'rent' | 'pg' | 'commercial'>('buy');
  const [locality, setLocality] = useState('');
  const [config, setConfig] = useState('');
  const [budget, setBudget] = useState('');
  const [layout, setLayout] = useState<'grid' | 'list'>('grid');

  const [ownerName, setOwnerName] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [ownerPurpose, setOwnerPurpose] = useState('Sell Property');
  const [ownerDetails, setOwnerDetails] = useState('');
  const [ownerSubmitting, setOwnerSubmitting] = useState(false);
  const [ownerSubmitted, setOwnerSubmitted] = useState(false);

  const featured = publishedProperties.filter((p) => p.isFeatured).slice(0, 3);
  const displayFeatured = featured.length > 0 ? featured : publishedProperties.slice(0, 3);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    params.set('purpose', purpose);
    if (locality.trim()) params.set('locality', locality.trim());
    if (config) params.set('config', config);
    if (budget) params.set('budget', budget);
    navigate(`/properties?${params.toString()}`);
  };

  const handleOwnerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ownerName.trim() || !ownerPhone.trim()) return;
    setOwnerSubmitting(true);
    try {
      await submitEnquiry({
        name: ownerName,
        phone: ownerPhone,
        propertyTitle: `Owner Submission: ${ownerDetails || ownerPurpose}`,
        propertyCode: 'MANDATE',
        locality: ownerDetails || 'Navi Mumbai',
        purpose: ownerPurpose,
        source: 'Owner',
        message: ownerDetails,
      });
      setOwnerSubmitted(true);
      setOwnerName('');
      setOwnerPhone('');
      setOwnerDetails('');
    } finally {
      setOwnerSubmitting(false);
    }
  };

  const categories = [
    {
      title: 'Residential for Sale',
      count: '84 listings',
      image: STITCH_IMAGES.catResidentialSale,
      purpose: 'buy',
    },
    {
      title: 'Residential for Rent',
      count: '62 listings',
      image: STITCH_IMAGES.catResidentialRent,
      purpose: 'rent',
    },
    {
      title: 'PG & Co-living',
      count: '29 spaces',
      image: STITCH_IMAGES.catPgColiving,
      purpose: 'pg',
    },
    {
      title: 'Commercial & Projects',
      count: '31 spaces',
      image: STITCH_IMAGES.catCommercial,
      purpose: 'commercial',
    },
  ];

  const pillars = [
    {
      icon: 'fact_check',
      title: 'Verified Listing Information',
      desc: 'Carpet area, society NOCs, and RERA registration checked before publishing.',
    },
    {
      icon: 'map',
      title: 'Local Market Expertise',
      desc: 'Sector-level pricing benchmarks across Navi Mumbai, Thane, and Central Suburbs.',
    },
    {
      icon: 'handshake',
      title: 'Transparent Communication',
      desc: 'Clear brokerage, deposit, and stamp-duty estimates upfront with zero surprises.',
    },
    {
      icon: 'directions_walk',
      title: 'Assisted Site Visits',
      desc: 'Coordinated back-to-back viewings and end-to-end buyer or tenant support.',
    },
  ];

  const whatsappUrl = formatWhatsAppUrl(
    settings.whatsapp,
    `Hi ${settings.companyName}, I would like curated property recommendations.`
  );

  return (
    <PublicLayout>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-primary text-on-primary">
        <div className="absolute inset-0">
          <SafeImage
            src={settings.heroBackgroundUrl || STITCH_IMAGES.heroApartment}
            alt="Contemporary residential tower overlooking Palm Beach Road"
            className="w-full h-full object-cover opacity-35 animate-hero-img"
            fallbackIcon="apartment"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-primary/95 via-primary/80 to-primary/45" />
        </div>

        <div className="relative max-w-7xl mx-auto px-6 py-16 lg:py-24 flex flex-col gap-10">
          <div className="max-w-3xl flex flex-col gap-5 animate-fade-up">
            <p className="text-xs font-medium tracking-wide text-on-primary-container flex flex-wrap items-center gap-2">
              <span>100% RERA &amp; Field Verified</span>
              <span aria-hidden="true">·</span>
              <span>18 New Listings This Week</span>
              <span aria-hidden="true">·</span>
              <span>Vashi · Nerul · Seawoods · Powai · Thane</span>
            </p>
            <h1 className="font-headline text-4xl sm:text-5xl lg:text-[54px] font-bold leading-[1.1] tracking-tight text-balance">
              {settings.heroHeadline}
            </h1>
            <p className="text-base sm:text-lg text-on-primary/85 leading-relaxed max-w-2xl">
              {settings.heroSubtitle}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate('/properties')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-accent text-on-accent text-sm font-semibold hover:brightness-105 transition-all"
              >
                {settings.heroCtaText}
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </button>
              <a
                href="#list-property"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-on-primary/35 text-on-primary text-sm font-medium hover:bg-on-primary/10 transition-colors"
              >
                List Your Property
              </a>
            </div>
          </div>

          {/* Floating Search Panel */}
          <form
            onSubmit={handleHeroSearch}
            className="bg-surface-container-lowest text-on-surface rounded-2xl p-4 sm:p-5 border border-outline-variant/60 shadow-lg max-w-5xl"
          >
            <div className="flex flex-wrap items-center gap-1 pb-4 border-b border-outline-variant/60">
              {(
                [
                  { id: 'buy', label: 'Buy' },
                  { id: 'rent', label: 'Rent' },
                  { id: 'pg', label: 'PG' },
                  { id: 'commercial', label: 'Commercial' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPurpose(tab.id)}
                  className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    purpose === tab.id
                      ? 'bg-primary text-on-primary'
                      : 'text-on-surface-variant hover:bg-surface-container'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-4">
              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-medium text-on-surface-variant">Location</span>
                <select
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                  className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2.5 text-sm text-on-surface focus:outline-none focus:border-primary"
                >
                  <option value="">All Localities</option>
                  <option value="Vashi">Vashi</option>
                  <option value="Nerul">Nerul</option>
                  <option value="Seawoods">Seawoods</option>
                  <option value="Powai">Powai</option>
                  <option value="Kharghar">Kharghar</option>
                  <option value="Ghansoli">Ghansoli</option>
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-medium text-on-surface-variant">
                  Configuration
                </span>
                <select
                  value={config}
                  onChange={(e) => setConfig(e.target.value)}
                  className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2.5 text-sm text-on-surface focus:outline-none focus:border-primary"
                >
                  <option value="">Any BHK</option>
                  <option value="1 BHK">1 BHK / Studio</option>
                  <option value="2 BHK">2 BHK</option>
                  <option value="3 BHK">3 BHK</option>
                  <option value="4 BHK">4+ BHK / Villa</option>
                  <option value="Office">Office / Retail</option>
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-medium text-on-surface-variant">Budget</span>
                <select
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2.5 text-sm text-on-surface focus:outline-none focus:border-primary"
                >
                  <option value="">Any Budget</option>
                  <option value="under-1cr">Under ₹1 Cr / Rent</option>
                  <option value="1cr-3cr">₹1 Cr – ₹3 Cr</option>
                  <option value="above-3cr">₹3 Cr+</option>
                </select>
              </label>

              <div className="flex items-end">
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-on-primary text-sm font-medium hover:bg-primary-container transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]">search</span>
                  Search
                </button>
              </div>
            </div>
          </form>
        </div>
      </section>

      {/* Browse by Category */}
      {settings.sectionsEnabled.categories && (
        <section className="max-w-7xl mx-auto px-6 py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-headline text-2xl sm:text-3xl font-semibold text-on-surface tracking-tight">
                Browse by Property Category
              </h2>
              <p className="text-sm text-on-surface-variant mt-1">
                Curated residences, verified rentals, and grade-A commercial spaces.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/properties')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline whitespace-nowrap"
            >
              View all categories
              <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {categories.map((cat) => (
              <button
                key={cat.title}
                type="button"
                onClick={() => navigate(`/properties?purpose=${cat.purpose}`)}
                className="group relative aspect-[4/3] rounded-xl overflow-hidden text-left bg-primary"
              >
                <SafeImage
                  src={cat.image}
                  alt={cat.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  fallbackLabel={cat.title}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-5 flex items-end justify-between gap-2 text-white">
                  <div>
                    <h3 className="font-headline text-base font-semibold">{cat.title}</h3>
                    <p className="text-xs text-white/80 mt-0.5 tabular-nums">{cat.count}</p>
                  </div>
                  <span className="material-symbols-outlined text-[20px] group-hover:translate-x-1 transition-transform">
                    arrow_forward
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Featured Properties */}
      {settings.sectionsEnabled.featured && (
        <section className="bg-surface-container-low border-y border-outline-variant/50 py-16">
          <div className="max-w-7xl mx-auto px-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <h2 className="font-headline text-2xl sm:text-3xl font-semibold text-on-surface tracking-tight">
                  Featured Properties
                </h2>
                <p className="text-sm text-on-surface-variant mt-1">
                  Handpicked listings verified on site with transparent pricing and RERA details.
                </p>
              </div>
              <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-surface-container border border-outline-variant self-start">
                <button
                  type="button"
                  onClick={() => setLayout('grid')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    layout === 'grid'
                      ? 'bg-primary text-on-primary'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">grid_view</span>
                  Grid
                </button>
                <button
                  type="button"
                  onClick={() => setLayout('list')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    layout === 'list'
                      ? 'bg-primary text-on-primary'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">view_list</span>
                  List
                </button>
              </div>
            </div>

            <div
              className={
                layout === 'grid'
                  ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
                  : 'flex flex-col gap-5'
              }
            >
              {displayFeatured.map((p) => (
                <PropertyCard key={p.id} property={p} layout={layout} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Popular Localities */}
      {settings.sectionsEnabled.localities && (
        <section className="max-w-7xl mx-auto px-6 py-16">
          <div className="mb-8">
            <h2 className="font-headline text-2xl sm:text-3xl font-semibold text-on-surface tracking-tight">
              Popular Localities We Serve
            </h2>
            <p className="text-sm text-on-surface-variant mt-1">
              Explore neighbourhood insights, price trends, and verified inventory across key
              micro-markets.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            {POPULAR_LOCALITIES.map((loc) => (
              <button
                key={loc.name}
                type="button"
                onClick={() => navigate(`/properties?locality=${encodeURIComponent(loc.name)}`)}
                className="group relative aspect-[16/10] rounded-xl overflow-hidden text-left bg-primary"
              >
                <SafeImage
                  src={loc.image}
                  alt={loc.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  fallbackLabel={loc.name}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-5 flex items-end justify-between text-white">
                  <div>
                    <h3 className="font-headline text-xl font-semibold">{loc.name}</h3>
                    <p className="text-xs text-white/80 mt-0.5 tabular-nums">{loc.count}</p>
                  </div>
                  <span className="material-symbols-outlined text-[20px] group-hover:translate-x-1 transition-transform">
                    arrow_forward
                  </span>
                </div>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {OTHER_LOCALITIES.map((loc) => (
              <button
                key={loc.name}
                type="button"
                onClick={() => navigate(`/properties?locality=${encodeURIComponent(loc.name)}`)}
                className="p-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant/80 hover:border-primary text-left transition-colors"
              >
                <p className="font-headline text-sm font-semibold text-on-surface">{loc.name}</p>
                <p className="text-xs text-on-surface-variant mt-0.5 tabular-nums">{loc.count}</p>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Why Families & Investors Work With Us */}
      <section className="bg-surface-container border-y border-outline-variant/50 py-16">
        <div className="max-w-7xl mx-auto px-6">
          <div className="max-w-2xl mb-10">
            <h2 className="font-headline text-2xl sm:text-3xl font-semibold text-on-surface tracking-tight">
              Why Families &amp; Investors Work With Us
            </h2>
            <p className="text-sm text-on-surface-variant mt-1">
              Every listing is backed by physical verification, clear paperwork, and direct local
              guidance.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {pillars.map((item) => (
              <div
                key={item.title}
                className="p-6 rounded-xl bg-surface-container-lowest border border-outline-variant/80 flex flex-col gap-3"
              >
                <span className="w-10 h-10 rounded-lg bg-secondary-container text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
                </span>
                <h3 className="font-headline text-base font-semibold text-on-surface">
                  {item.title}
                </h3>
                <p className="text-sm text-on-surface-variant leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* List Your Property Form */}
      {settings.sectionsEnabled.listProperty && (
        <section id="list-property" className="max-w-7xl mx-auto px-6 py-16">
          <div className="rounded-2xl bg-primary text-on-primary p-8 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 flex flex-col gap-3">
              <h2 className="font-headline text-2xl sm:text-3xl font-semibold tracking-tight">
                Have a Property to Sell or Rent?
              </h2>
              <p className="text-sm text-on-primary-container leading-relaxed">
                Share your property details and our local advisor will arrange a free valuation and
                photography visit.
              </p>
            </div>
            <form
              onSubmit={handleOwnerSubmit}
              className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5"
            >
              <input
                type="text"
                required
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="Your Name"
                className="rounded-lg bg-on-primary text-on-surface px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-accent"
              />
              <input
                type="tel"
                required
                value={ownerPhone}
                onChange={(e) => setOwnerPhone(e.target.value)}
                placeholder="Mobile / WhatsApp"
                className="rounded-lg bg-on-primary text-on-surface px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-accent"
              />
              <select
                value={ownerPurpose}
                onChange={(e) => setOwnerPurpose(e.target.value)}
                className="rounded-lg bg-on-primary text-on-surface px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-accent"
              >
                <option value="Sell Property">Sell Property</option>
                <option value="Rent Out">Rent Out</option>
                <option value="Commercial Lease">Commercial Lease</option>
              </select>
              <input
                type="text"
                value={ownerDetails}
                onChange={(e) => setOwnerDetails(e.target.value)}
                placeholder="Locality & Configuration (e.g. Vashi 3 BHK)"
                className="rounded-lg bg-on-primary text-on-surface px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-accent"
              />
              <div className="sm:col-span-2 flex flex-wrap items-center gap-4 pt-1">
                <button
                  type="submit"
                  disabled={ownerSubmitting}
                  className="px-6 py-3 rounded-lg bg-accent text-on-accent text-sm font-semibold hover:brightness-105 transition-all disabled:opacity-60"
                >
                  {ownerSubmitting ? 'Submitting...' : 'List Your Property'}
                </button>
                {ownerSubmitted && (
                  <span className="text-xs text-on-primary-container flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[16px]">check_circle</span>
                    Thank you. Our advisor will reach out within 2 business hours.
                  </span>
                )}
              </div>
            </form>
          </div>
        </section>
      )}

      {/* Client Stories */}
      {settings.sectionsEnabled.testimonials && publishedTestimonials.length > 0 && (
        <section className="max-w-7xl mx-auto px-6 pb-16">
          <div className="mb-8">
            <h2 className="font-headline text-2xl sm:text-3xl font-semibold text-on-surface tracking-tight">
              Client Stories
            </h2>
            <p className="text-sm text-on-surface-variant mt-1">
              Feedback from buyers, tenants, and property owners we have assisted.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {publishedTestimonials.map((item) => (
              <blockquote
                key={item.id}
                className="p-6 rounded-xl bg-surface-container-lowest border border-outline-variant/80 flex flex-col justify-between gap-6"
              >
                <p className="text-sm text-on-surface leading-relaxed">“{item.quote}”</p>
                <footer className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-full bg-primary text-on-primary text-xs font-semibold flex items-center justify-center shrink-0">
                    {item.authorInitials}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-on-surface">{item.authorName}</p>
                    <p className="text-xs text-on-surface-variant">{item.role}</p>
                  </div>
                </footer>
              </blockquote>
            ))}
          </div>
        </section>
      )}

      {/* Closing CTA */}
      <section className="bg-surface-container-low border-t border-outline-variant/50 py-14">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h2 className="font-headline text-2xl sm:text-3xl font-semibold text-on-surface tracking-tight">
              Your Next Property Is Just One Conversation Away.
            </h2>
            <p className="text-sm text-on-surface-variant mt-1">
              Speak directly with a local property advisor for curated shortlists or a private site
              visit.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <a
              href={`tel:${settings.whatsapp.replace(/\s/g, '')}`}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-outline-variant bg-surface-container-lowest text-sm font-medium text-on-surface hover:bg-surface-container transition-colors tabular-nums"
            >
              <span className="material-symbols-outlined text-[18px]">call</span>
              Call {settings.whatsapp}
            </a>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-primary text-on-primary text-sm font-medium hover:bg-primary-container transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">chat</span>
              WhatsApp Us
            </a>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};
