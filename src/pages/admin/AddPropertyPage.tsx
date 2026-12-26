import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { AdminLayout } from '../../components/AdminLayout';
import { SafeImage } from '../../components/SafeImage';
import { StatusTag } from '../../components/StatusTag';
import { useApp } from '../../context/AppContext';
import { PROPERTY_MEDIA_PRESETS } from '../../assets/luxuryImages';
import { getGalleryForType, normalizeFlatTypeKey, resolvePropertyMedia } from '../../lib/propertyMediaCatalog';
import { LEAD_STAGE_TONE } from '../../lib/crmTheme';
import { formatPriceFromNumeric, slugify } from '../../lib/utils';
import { FurnishingType, ListingStatus, PropertyPurpose } from '../../types';
import { usePanelTransition } from '../../hooks/useAnimations';

interface AddPropertyPageProps {
  editId?: string;
}

const STEPS = [
  '1. Basic Information',
  '2. Location & Coordinates',
  '3. Property Details',
  '4. Pricing & Commercials',
  '5. Media & Floor Plan',
  '6. Amenities',
  '7. SEO & Publishing',
];

const AMENITY_OPTIONS = [
  'Lift / High-Speed Elevators',
  '24×7 Security',
  'CCTV Surveillance',
  'Equipped Clubhouse Gym',
  'Infinity Podium Pool',
  'Power Backup',
  'EV Charging Bays',
  'Landscaped Zen Garden',
  'Covered Stilt Parking',
  'Concierge Lobby',
];

const INPUT_CLASS =
  'rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2.5 text-sm text-[#171717] focus:outline-none focus:border-[#B99A68] transition-colors';

export const AddPropertyPage: React.FC<AddPropertyPageProps> = ({ editId }) => {
  const { properties, navigate, saveProperty } = useApp();

  const existing = useMemo(
    () => (editId ? properties.find((p) => p.id === editId) : undefined),
    [editId, properties]
  );

  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const stepPanelRef = usePanelTransition<HTMLDivElement>(step, {
    x: 12,
    y: 0,
    duration: 0.34,
    blur: 1.5,
  });

  const [purpose, setPurpose] = useState<PropertyPurpose>(existing?.purpose || 'buy');
  const [category, setCategory] = useState(existing?.category || 'Residential Apartment');
  const [title, setTitle] = useState(existing?.title || '');
  const [configuration, setConfiguration] = useState(existing?.configuration || '3 BHK');
  const [listingType, setListingType] = useState<'Resale' | 'New Project'>(
    existing?.listingType || 'Resale'
  );

  const [city, setCity] = useState(existing?.city || 'Navi Mumbai');
  const [locality, setLocality] = useState(existing?.locality || 'Vashi');
  const [sector, setSector] = useState(existing?.sector || 'Sector 14');
  const [society, setSociety] = useState(existing?.society || '');

  const [carpetArea, setCarpetArea] = useState(existing?.carpetArea || 1250);
  const [superBuiltUpArea, setSuperBuiltUpArea] = useState(existing?.superBuiltUpArea || 1620);
  const [furnishing, setFurnishing] = useState<FurnishingType>(
    existing?.furnishing || 'Semi-Furnished'
  );
  const [floorInfo, setFloorInfo] = useState(existing?.floorInfo || '10 of 20 Floors');
  const [facing, setFacing] = useState(existing?.facing || 'East (Vastu)');
  const [parking, setParking] = useState(existing?.parking || '1 Covered');
  const [bedrooms, setBedrooms] = useState(existing?.bedrooms ?? 3);
  const [bathrooms, setBathrooms] = useState(existing?.bathrooms ?? 3);

  const [priceNumeric, setPriceNumeric] = useState(existing?.priceNumeric || 24500000);
  const [maintenanceMonthly, setMaintenanceMonthly] = useState(
    existing?.maintenanceMonthly || '₹6,000 / mo'
  );
  const [description, setDescription] = useState(existing?.description || '');
  const [reraId, setReraId] = useState(existing?.reraId || 'P51700028491');

  const initialMedia = useMemo(
    () =>
      existing
        ? resolvePropertyMedia(existing)
        : resolvePropertyMedia({ category: 'Residential Apartment', purpose: 'buy' }),
    [existing]
  );

  const [imageUrl, setImageUrl] = useState(initialMedia.imageUrl);
  const [galleryUrls, setGalleryUrls] = useState<string[]>(initialMedia.galleryUrls);
  const [customGalleryUrl, setCustomGalleryUrl] = useState('');
  const [amenities, setAmenities] = useState<string[]>(
    existing?.amenities || ['24×7 Security', 'CCTV Surveillance', 'Power Backup']
  );

  const activeMediaType = normalizeFlatTypeKey(category, purpose, title);
  const matchedPresets = useMemo(
    () => [
      ...PROPERTY_MEDIA_PRESETS.filter((p) => p.type === activeMediaType),
      ...PROPERTY_MEDIA_PRESETS.filter((p) => p.type !== activeMediaType),
    ],
    [activeMediaType]
  );

  const toggleGalleryImage = (url: string) => {
    setGalleryUrls((prev) => {
      if (prev.includes(url)) {
        if (prev.length <= 1) return prev;
        const next = prev.filter((x) => x !== url);
        if (imageUrl === url) setImageUrl(next[0]);
        return next;
      }
      if (prev.length >= 10) return prev;
      return [...prev, url];
    });
  };

  const applyTypeGallery = () => {
    const typeSet = getGalleryForType(category, purpose, title);
    setGalleryUrls(typeSet);
    if (typeSet[0]) setImageUrl(typeSet[0]);
  };

  const addCustomGalleryUrl = () => {
    const clean = customGalleryUrl.trim();
    if (!clean) return;
    if (!galleryUrls.includes(clean) && galleryUrls.length < 10) {
      setGalleryUrls((prev) => [...prev, clean]);
    }
    setCustomGalleryUrl('');
  };

  const [code, setCode] = useState(
    existing?.code ||
      `AE-${locality.slice(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 899)}`
  );
  const [slug, setSlug] = useState(existing?.slug || '');
  const [isFeatured, setIsFeatured] = useState(existing?.isFeatured ?? false);

  const toggleAmenity = (name: string) => {
    setAmenities((prev) =>
      prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]
    );
  };

  const handleSave = async (targetStatus: ListingStatus) => {
    if (!title.trim()) {
      setStep(0);
      return;
    }
    setSaving(true);
    try {
      const cleanSlug = slugify(slug || title);
      const priceDisplay = formatPriceFromNumeric(priceNumeric, purpose);
      const pricePerSqFt =
        carpetArea > 0
          ? `₹${Math.round(priceNumeric / carpetArea).toLocaleString('en-IN')} / sq. ft.`
          : 'On Request';

      await saveProperty(
        {
          code: code.toUpperCase().replace(/[^A-Z0-9-]/g, '-'),
          title: title.trim(),
          slug: cleanSlug || `listing-${Date.now()}`,
          purpose,
          category,
          listingType,
          locality,
          sector,
          city,
          society: society || `${locality} Residency`,
          address: `${sector}, ${locality}, ${city}`,
          configuration,
          bedrooms: Number(bedrooms),
          bathrooms: Number(bathrooms),
          carpetArea: Number(carpetArea),
          superBuiltUpArea: Number(superBuiltUpArea),
          priceDisplay,
          priceNumeric: Number(priceNumeric),
          maintenanceMonthly,
          pricePerSqFt,
          floorInfo,
          facing,
          furnishing,
          ownership: 'Freehold Title',
          propertyAge: listingType === 'New Project' ? 'New Launch' : '3 Years Old',
          possession: 'Immediate',
          parking,
          reraId,
          ocStatus: 'OC Received · Clear Title',
          status: targetStatus,
          isFeatured,
          isVerified: true,
          ...(() => {
            const finalized = resolvePropertyMedia({
              code,
              title,
              category,
              purpose,
              imageUrl,
              galleryUrls,
            });
            return {
              imageUrl: finalized.imageUrl,
              galleryUrls: finalized.galleryUrls,
            };
          })(),
          description:
            description.trim() ||
            `Well-planned ${configuration} in ${sector}, ${locality} offering refined ventilation and verified title documentation.`,
          amenities: amenities.slice(0, 16),
          views: existing?.views ?? 0,
          enquiriesCount: existing?.enquiriesCount ?? 0,
          visitsCount: existing?.visitsCount ?? 0,
        },
        existing?.id
      );
      navigate('/admin/properties');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout
      title={existing ? `Edit ${existing.code}` : 'Add New Property'}
      subtitle="Complete the 7-step listing workflow to save a draft or publish live to your storefront."
      actions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/admin/properties')}
            className="lux-btn-ghost px-3.5 py-2 rounded-[4px] text-xs font-medium whitespace-nowrap"
          >
            Back
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave('Draft')}
            className="lux-btn-ghost px-3.5 py-2 rounded-[4px] text-xs font-medium whitespace-nowrap"
          >
            Save Draft
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave('Published')}
            className="lux-btn-primary px-4 py-2 rounded-[4px] text-xs font-medium whitespace-nowrap disabled:opacity-60"
          >
            {saving ? 'Publishing...' : 'Publish Listing'}
          </button>
        </div>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Stepper Rail */}
        <aside className="lg:col-span-3 bg-white border border-[#E8E3DA] rounded-[6px] p-3 flex flex-col gap-1">
          <div className="px-2 pb-2 mb-1 border-b border-[#EFECE6]">
            <div className="h-1 w-full bg-[#EFECE6] rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-[#B99A68]"
                animate={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>
            <p className="text-[10px] font-mono text-[#77736D] mt-1.5 tabular-nums">
              {Math.round(((step + 1) / STEPS.length) * 100)}% complete
            </p>
          </div>
          {STEPS.map((label, idx) => {
            const active = step === idx;
            const done = idx < step;
            return (
              <button
                key={label}
                type="button"
                onClick={() => setStep(idx)}
                className={`relative w-full text-left px-3 py-2.5 rounded-[4px] text-xs font-medium transition-colors flex items-center justify-between ${
                  active
                    ? 'text-[#F7F5F0]'
                    : done
                      ? 'text-[#1A593D] hover:bg-[#E8F3ED]'
                      : 'text-[#57534E] hover:bg-[#F7F5F0]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="prop-step-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-[4px] bg-[#171717]"
                  />
                )}
                <span className="relative z-10">{label}</span>
                {done && !active && (
                  <span className="material-symbols-outlined text-[14px] relative z-10 text-[#216E4E]">
                    check
                  </span>
                )}
              </button>
            );
          })}
        </aside>

        {/* Form Body */}
        <div
          ref={stepPanelRef}
          className="lg:col-span-9 bg-white border border-[#E8E3DA] rounded-[6px] p-6 lg:p-8 flex flex-col gap-6"
        >
          {step === 0 && (
            <div className="flex flex-col gap-4">
              <div>
                <h2 className="font-display text-2xl font-medium text-[#171717]">
                  Step 1: Basic Information
                </h2>
                <p className="text-xs text-[#77736D] mt-0.5">
                  Set the listing purpose, title, category, and configuration.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium text-[#57534E]">Listing Purpose</span>
                  <select
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value as PropertyPurpose)}
                    className={INPUT_CLASS}
                  >
                    <option value="buy">Buy (Sale)</option>
                    <option value="rent">Rent</option>
                    <option value="pg">PG / Co-living</option>
                    <option value="commercial">Commercial Lease</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium text-[#57534E]">Property Category</span>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className={INPUT_CLASS}
                  >
                    <option value="Residential Apartment">Residential Apartment</option>
                    <option value="Luxury Penthouse">Luxury Penthouse</option>
                    <option value="Villa / Row House">Villa / Row House</option>
                    <option value="Commercial Office">Commercial Office</option>
                    <option value="Co-living Studio">Co-living Studio</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1 text-xs sm:col-span-2">
                  <span className="font-medium text-[#57534E]">Property Title *</span>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      if (!existing) setSlug(slugify(e.target.value));
                    }}
                    placeholder="e.g. Emerald Bay Sea-View 3 BHK"
                    className={INPUT_CLASS}
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium text-[#57534E]">Configuration</span>
                  <select
                    value={configuration}
                    onChange={(e) => setConfiguration(e.target.value)}
                    className={INPUT_CLASS}
                  >
                    <option value="1 RK / Studio">1 RK / Studio</option>
                    <option value="1 BHK">1 BHK</option>
                    <option value="2 BHK">2 BHK</option>
                    <option value="3 BHK">3 BHK</option>
                    <option value="4 BHK">4 BHK</option>
                    <option value="Office">Office</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium text-[#57534E]">Listing Type</span>
                  <select
                    value={listingType}
                    onChange={(e) => setListingType(e.target.value as 'Resale' | 'New Project')}
                    className={INPUT_CLASS}
                  >
                    <option value="Resale">Resale</option>
                    <option value="New Project">New Project</option>
                  </select>
                </label>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="flex flex-col gap-4">
              <div>
                <h2 className="font-display text-2xl font-medium text-[#171717]">
                  Step 2: Location Details
                </h2>
                <p className="text-xs text-[#77736D] mt-0.5">
                  Specify city, locality, sector, and society name.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium text-[#57534E]">City</span>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium text-[#57534E]">Locality</span>
                  <select
                    value={locality}
                    onChange={(e) => setLocality(e.target.value)}
                    className={INPUT_CLASS}
                  >
                    <option value="Vashi">Vashi</option>
                    <option value="Nerul">Nerul</option>
                    <option value="Seawoods">Seawoods</option>
                    <option value="Powai">Powai</option>
                    <option value="Kharghar">Kharghar</option>
                    <option value="Ghansoli">Ghansoli</option>
                    <option value="Thane">Thane</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium text-[#57534E]">Sector / Micro-Market</span>
                  <input
                    type="text"
                    value={sector}
                    onChange={(e) => setSector(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium text-[#57534E]">Building / Society</span>
                  <input
                    type="text"
                    value={society}
                    onChange={(e) => setSociety(e.target.value)}
                    placeholder="e.g. Bayview Residences"
                    className={INPUT_CLASS}
                  />
                </label>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="flex flex-col gap-4">
              <div>
                <h2 className="font-display text-2xl font-medium text-[#171717]">
                  Step 3: Property Specifications
                </h2>
                <p className="text-xs text-[#77736D] mt-0.5">
                  Carpet area, floor details, furnishing, and parking.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium text-[#57534E]">Carpet Area (sq. ft.)</span>
                  <input
                    type="number"
                    value={carpetArea}
                    onChange={(e) => setCarpetArea(Number(e.target.value))}
                    className={`${INPUT_CLASS} tabular-nums`}
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium text-[#57534E]">Built-up Area (sq. ft.)</span>
                  <input
                    type="number"
                    value={superBuiltUpArea}
                    onChange={(e) => setSuperBuiltUpArea(Number(e.target.value))}
                    className={`${INPUT_CLASS} tabular-nums`}
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium text-[#57534E]">Furnishing</span>
                  <select
                    value={furnishing}
                    onChange={(e) => setFurnishing(e.target.value as FurnishingType)}
                    className={INPUT_CLASS}
                  >
                    <option value="Semi-Furnished">Semi-Furnished</option>
                    <option value="Fully Furnished">Fully Furnished</option>
                    <option value="Unfurnished">Unfurnished</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium text-[#57534E]">Bedrooms</span>
                  <input
                    type="number"
                    value={bedrooms}
                    onChange={(e) => setBedrooms(Number(e.target.value))}
                    className={`${INPUT_CLASS} tabular-nums`}
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium text-[#57534E]">Bathrooms</span>
                  <input
                    type="number"
                    value={bathrooms}
                    onChange={(e) => setBathrooms(Number(e.target.value))}
                    className={`${INPUT_CLASS} tabular-nums`}
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium text-[#57534E]">Floor / Total</span>
                  <input
                    type="text"
                    value={floorInfo}
                    onChange={(e) => setFloorInfo(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium text-[#57534E]">Facing</span>
                  <input
                    type="text"
                    value={facing}
                    onChange={(e) => setFacing(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium text-[#57534E]">Parking</span>
                  <input
                    type="text"
                    value={parking}
                    onChange={(e) => setParking(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </label>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="flex flex-col gap-4">
              <div>
                <h2 className="font-display text-2xl font-medium text-[#171717]">
                  Step 4: Pricing &amp; Commercials
                </h2>
                <p className="text-xs text-[#77736D] mt-0.5">
                  Set asking price in INR, maintenance, and overview description.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium text-[#57534E]">Asking Price (₹)</span>
                  <input
                    type="number"
                    value={priceNumeric}
                    onChange={(e) => setPriceNumeric(Number(e.target.value))}
                    className={`${INPUT_CLASS} tabular-nums`}
                  />
                  <span className="text-[#755928] font-semibold mt-0.5 tabular-nums">
                    Display: {formatPriceFromNumeric(priceNumeric, purpose)}
                  </span>
                </label>
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium text-[#57534E]">Monthly Maintenance</span>
                  <input
                    type="text"
                    value={maintenanceMonthly}
                    onChange={(e) => setMaintenanceMonthly(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs sm:col-span-2">
                  <span className="font-medium text-[#57534E]">MahaRERA Registration ID</span>
                  <input
                    type="text"
                    value={reraId}
                    onChange={(e) => setReraId(e.target.value)}
                    className={`${INPUT_CLASS} font-mono tabular-nums`}
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs sm:col-span-2">
                  <span className="font-medium text-[#57534E]">Property Description</span>
                  <textarea
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Highlight views, layout, upgrades, and neighborhood connectivity..."
                    className={`${INPUT_CLASS} resize-none`}
                  />
                </label>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-medium text-[#171717]">
                    Step 5: Media &amp; Gallery
                  </h2>
                  <p className="text-xs text-[#77736D] mt-0.5">
                    Select a cover photograph and keep at least 3 distinct images in the gallery.
                    Missing slots are automatically completed for {category}.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={applyTypeGallery}
                  className="lux-btn-ghost px-3 py-2 rounded-[4px] text-xs font-medium"
                >
                  Load {category} Gallery
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium text-[#57534E]">Primary Cover Image URL</span>
                  <input
                    type="url"
                    value={imageUrl}
                    onChange={(e) => {
                      const next = e.target.value;
                      setImageUrl(next);
                      if (next.trim() && !galleryUrls.includes(next.trim())) {
                        setGalleryUrls((prev) => [next.trim(), ...prev]);
                      }
                    }}
                    className={INPUT_CLASS}
                  />
                </label>
                <div className="flex flex-col gap-1 text-xs">
                  <span className="font-medium text-[#57534E]">Add Custom Gallery URL</span>
                  <div className="flex gap-2">
                    <input
                      type="url"
                      placeholder="https://..."
                      value={customGalleryUrl}
                      onChange={(e) => setCustomGalleryUrl(e.target.value)}
                      className={`flex-1 ${INPUT_CLASS}`}
                    />
                    <button
                      type="button"
                      onClick={addCustomGalleryUrl}
                      className="lux-btn-primary px-3.5 py-2 rounded-[4px] text-xs font-medium shrink-0"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#171717]">
                    Selected Gallery ({galleryUrls.length} photos)
                  </span>
                  <StatusTag
                    tone={
                      galleryUrls.length >= 3
                        ? LEAD_STAGE_TONE.Converted
                        : LEAD_STAGE_TONE['Site Visit']
                    }
                    label={
                      galleryUrls.length >= 3
                        ? 'Ready (min 3 met)'
                        : 'Select at least 3 photos'
                    }
                    showDot
                    compact
                  />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {galleryUrls.map((url, idx) => (
                    <div
                      key={`${url}-${idx}`}
                      className={`rounded-[4px] overflow-hidden border-2 bg-[#FAF8F4] ${
                        imageUrl === url ? 'border-[#B99A68]' : 'border-[#E8E3DA]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setImageUrl(url)}
                        className="w-full aspect-[16/10] block"
                        title="Set as cover image"
                      >
                        <SafeImage
                          src={url}
                          alt={`Gallery ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </button>
                      <div className="p-2 flex items-center justify-between text-[11px]">
                        <button
                          type="button"
                          onClick={() => setImageUrl(url)}
                          className={
                            imageUrl === url ? 'font-semibold text-[#755928]' : 'text-[#77736D]'
                          }
                        >
                          {imageUrl === url ? 'Cover' : 'Set Cover'}
                        </button>
                        {galleryUrls.length > 1 && (
                          <button
                            type="button"
                            onClick={() => toggleGalleryImage(url)}
                            className="text-[#77736D] hover:text-[#A62626]"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-xs font-medium text-[#57534E]">
                  Curated Architectural Library (sorted for {category})
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {matchedPresets.map((preset) => {
                    const selected = galleryUrls.includes(preset.url);
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => toggleGalleryImage(preset.url)}
                        className={`rounded-[4px] overflow-hidden border-2 text-left transition-colors ${
                          selected
                            ? 'border-[#B99A68]'
                            : 'border-[#E8E3DA] hover:border-[#171717]/40'
                        }`}
                      >
                        <div className="aspect-[16/10] bg-[#EFECE6] relative">
                          <SafeImage
                            src={preset.url}
                            alt={preset.label}
                            className="w-full h-full object-cover"
                          />
                          {selected && (
                            <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-[3px] bg-[#171717] text-[#B99A68] text-[10px] font-semibold">
                              Added
                            </span>
                          )}
                        </div>
                        <div className="p-2">
                          <p className="text-[11px] font-medium text-[#171717] truncate">
                            {preset.label}
                          </p>
                          <p className="text-[10px] text-[#77736D]">{preset.typeLabel}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="flex flex-col gap-4">
              <div>
                <h2 className="font-display text-2xl font-medium text-[#171717]">
                  Step 6: Building Amenities
                </h2>
                <p className="text-xs text-[#77736D] mt-0.5">
                  Select verified society and apartment amenities.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {AMENITY_OPTIONS.map((a) => {
                  const checked = amenities.includes(a);
                  return (
                    <label
                      key={a}
                      className={`p-3.5 rounded-[4px] border flex items-center gap-3 cursor-pointer text-sm transition-colors ${
                        checked
                          ? 'border-[#B99A68] bg-[#F7F1E5] text-[#171717] font-medium'
                          : 'border-[#E8E3DA] bg-[#FAF8F4] text-[#57534E]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleAmenity(a)}
                        className="accent-[#171717] rounded-[2px]"
                      />
                      <span>{a}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {step === 6 && (
            <div className="flex flex-col gap-4">
              <div>
                <h2 className="font-display text-2xl font-medium text-[#171717]">
                  Step 7: SEO &amp; Publishing
                </h2>
                <p className="text-xs text-[#77736D] mt-0.5">
                  Configure clean URL slug, Property ID, and featured placement.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium text-[#57534E]">Property ID</span>
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className={`${INPUT_CLASS} font-mono tabular-nums`}
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium text-[#57534E]">SEO URL Slug</span>
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="emerald-bay-3-bhk-vashi"
                    className={INPUT_CLASS}
                  />
                </label>
              </div>
              <label className="flex items-center gap-3 p-4 rounded-[4px] border border-[#DAC69E] bg-[#F7F1E5] text-sm text-[#171717] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="accent-[#171717] rounded-[2px]"
                />
                <span>Feature this property on the public homepage</span>
              </label>
            </div>
          )}

          <div className="pt-4 border-t border-[#E8E3DA] flex items-center justify-between">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="lux-btn-ghost px-4 py-2 rounded-[4px] text-xs font-medium disabled:opacity-40"
            >
              Previous
            </button>
            <span className="text-xs text-[#77736D] font-mono tabular-nums">
              Step {step + 1} of {STEPS.length}
            </span>
            {step < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
                className="lux-btn-primary px-5 py-2 rounded-[4px] text-xs font-medium"
              >
                Next Step
              </button>
            ) : (
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave('Published')}
                className="lux-btn-primary px-5 py-2 rounded-[4px] text-xs font-medium disabled:opacity-60"
              >
                {saving ? 'Publishing...' : 'Publish Listing'}
              </button>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};
