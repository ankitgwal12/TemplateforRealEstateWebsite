import React, { useMemo, useState } from 'react';
import { AdminLayout } from '../../components/AdminLayout';
import { SafeImage } from '../../components/SafeImage';
import { useApp } from '../../context/AppContext';
import { STITCH_IMAGES } from '../../data/seedData';
import { formatPriceFromNumeric, slugify } from '../../lib/utils';
import { FurnishingType, ListingStatus, PropertyPurpose } from '../../types';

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

const IMAGE_PRESETS = [
  { label: 'Vashi Sea-View 3 BHK', url: STITCH_IMAGES.propVashi3Bhk },
  { label: 'Nerul Courtyard 2 BHK', url: STITCH_IMAGES.propNerul2Bhk },
  { label: 'Powai Sky Penthouse', url: STITCH_IMAGES.propPowaiPenthouse },
  { label: 'Kharghar Commercial Office', url: STITCH_IMAGES.propKhargharOffice },
  { label: 'Seawoods Waterfront', url: STITCH_IMAGES.locSeawoods },
  { label: 'Co-living Studio', url: STITCH_IMAGES.catPgColiving },
];

export const AddPropertyPage: React.FC<AddPropertyPageProps> = ({ editId }) => {
  const { properties, navigate, saveProperty } = useApp();

  const existing = useMemo(
    () => (editId ? properties.find((p) => p.id === editId) : undefined),
    [editId, properties]
  );

  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);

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

  const [imageUrl, setImageUrl] = useState(existing?.imageUrl || STITCH_IMAGES.propVashi3Bhk);
  const [amenities, setAmenities] = useState<string[]>(
    existing?.amenities || ['24×7 Security', 'CCTV Surveillance', 'Power Backup']
  );

  const [code, setCode] = useState(
    existing?.code || `AE-${locality.slice(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 899)}`
  );
  const [slug, setSlug] = useState(existing?.slug || '');
  const [isFeatured, setIsFeatured] = useState(existing?.isFeatured ?? false);

  const toggleAmenity = (name: string) => {
    setAmenities((prev) => (prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]));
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
          imageUrl,
          galleryUrls: [imageUrl, STITCH_IMAGES.heroApartment],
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
            className="px-3.5 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-xs font-medium"
          >
            Back
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave('Draft')}
            className="px-3.5 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-xs font-medium"
          >
            Save Draft
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave('Published')}
            className="px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container"
          >
            {saving ? 'Publishing...' : 'Publish Listing'}
          </button>
        </div>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Stepper Rail */}
        <aside className="lg:col-span-3 bg-surface-container-lowest border border-outline-variant rounded-xl p-3 flex flex-col gap-1">
          {STEPS.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => setStep(idx)}
              className={`w-full text-left px-3 py-2.5 rounded-lg text-xs font-medium transition-colors ${
                step === idx
                  ? 'bg-primary text-on-primary'
                  : idx < step
                  ? 'text-primary hover:bg-surface-container'
                  : 'text-on-surface-variant hover:bg-surface-container'
              }`}
            >
              {label}
            </button>
          ))}
        </aside>

        {/* Form Body */}
        <div className="lg:col-span-9 bg-surface-container-lowest border border-outline-variant rounded-xl p-6 lg:p-8 flex flex-col gap-6">
          {step === 0 && (
            <div className="flex flex-col gap-4">
              <div>
                <h2 className="font-headline text-xl font-semibold">Step 1: Basic Information</h2>
                <p className="text-xs text-on-surface-variant">
                  Set the listing purpose, title, category, and configuration.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium">Listing Purpose</span>
                  <select
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value as PropertyPurpose)}
                    className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2.5 text-sm"
                  >
                    <option value="buy">Buy (Sale)</option>
                    <option value="rent">Rent</option>
                    <option value="pg">PG / Co-living</option>
                    <option value="commercial">Commercial Lease</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium">Property Category</span>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2.5 text-sm"
                  >
                    <option value="Residential Apartment">Residential Apartment</option>
                    <option value="Luxury Penthouse">Luxury Penthouse</option>
                    <option value="Villa / Row House">Villa / Row House</option>
                    <option value="Commercial Office">Commercial Office</option>
                    <option value="Co-living Studio">Co-living Studio</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1 text-xs sm:col-span-2">
                  <span className="font-medium">Property Title *</span>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      if (!existing) setSlug(slugify(e.target.value));
                    }}
                    placeholder="e.g. Emerald Bay Sea-View 3 BHK"
                    className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2.5 text-sm"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium">Configuration</span>
                  <select
                    value={configuration}
                    onChange={(e) => setConfiguration(e.target.value)}
                    className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2.5 text-sm"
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
                  <span className="font-medium">Listing Type</span>
                  <select
                    value={listingType}
                    onChange={(e) => setListingType(e.target.value as 'Resale' | 'New Project')}
                    className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2.5 text-sm"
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
                <h2 className="font-headline text-xl font-semibold">Step 2: Location Details</h2>
                <p className="text-xs text-on-surface-variant">
                  Specify city, locality, sector, and society name.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium">City</span>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2.5 text-sm"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium">Locality</span>
                  <select
                    value={locality}
                    onChange={(e) => setLocality(e.target.value)}
                    className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2.5 text-sm"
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
                  <span className="font-medium">Sector / Micro-Market</span>
                  <input
                    type="text"
                    value={sector}
                    onChange={(e) => setSector(e.target.value)}
                    className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2.5 text-sm"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium">Building / Society</span>
                  <input
                    type="text"
                    value={society}
                    onChange={(e) => setSociety(e.target.value)}
                    placeholder="e.g. Bayview Residences"
                    className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2.5 text-sm"
                  />
                </label>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="flex flex-col gap-4">
              <div>
                <h2 className="font-headline text-xl font-semibold">
                  Step 3: Property Specifications
                </h2>
                <p className="text-xs text-on-surface-variant">
                  Carpet area, floor details, furnishing, and parking.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium">Carpet Area (sq. ft.)</span>
                  <input
                    type="number"
                    value={carpetArea}
                    onChange={(e) => setCarpetArea(Number(e.target.value))}
                    className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2.5 text-sm tabular-nums"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium">Built-up Area (sq. ft.)</span>
                  <input
                    type="number"
                    value={superBuiltUpArea}
                    onChange={(e) => setSuperBuiltUpArea(Number(e.target.value))}
                    className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2.5 text-sm tabular-nums"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium">Furnishing</span>
                  <select
                    value={furnishing}
                    onChange={(e) => setFurnishing(e.target.value as FurnishingType)}
                    className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2.5 text-sm"
                  >
                    <option value="Semi-Furnished">Semi-Furnished</option>
                    <option value="Fully Furnished">Fully Furnished</option>
                    <option value="Unfurnished">Unfurnished</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium">Bedrooms</span>
                  <input
                    type="number"
                    value={bedrooms}
                    onChange={(e) => setBedrooms(Number(e.target.value))}
                    className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2.5 text-sm tabular-nums"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium">Bathrooms</span>
                  <input
                    type="number"
                    value={bathrooms}
                    onChange={(e) => setBathrooms(Number(e.target.value))}
                    className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2.5 text-sm tabular-nums"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium">Floor / Total</span>
                  <input
                    type="text"
                    value={floorInfo}
                    onChange={(e) => setFloorInfo(e.target.value)}
                    className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2.5 text-sm"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium">Facing</span>
                  <input
                    type="text"
                    value={facing}
                    onChange={(e) => setFacing(e.target.value)}
                    className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2.5 text-sm"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium">Parking</span>
                  <input
                    type="text"
                    value={parking}
                    onChange={(e) => setParking(e.target.value)}
                    className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2.5 text-sm"
                  />
                </label>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="flex flex-col gap-4">
              <div>
                <h2 className="font-headline text-xl font-semibold">
                  Step 4: Pricing &amp; Commercials
                </h2>
                <p className="text-xs text-on-surface-variant">
                  Set asking price in INR, maintenance, and overview description.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium">Asking Price (₹)</span>
                  <input
                    type="number"
                    value={priceNumeric}
                    onChange={(e) => setPriceNumeric(Number(e.target.value))}
                    className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2.5 text-sm tabular-nums"
                  />
                  <span className="text-primary font-medium mt-0.5 tabular-nums">
                    Display: {formatPriceFromNumeric(priceNumeric, purpose)}
                  </span>
                </label>
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium">Monthly Maintenance</span>
                  <input
                    type="text"
                    value={maintenanceMonthly}
                    onChange={(e) => setMaintenanceMonthly(e.target.value)}
                    className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2.5 text-sm"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs sm:col-span-2">
                  <span className="font-medium">MahaRERA Registration ID</span>
                  <input
                    type="text"
                    value={reraId}
                    onChange={(e) => setReraId(e.target.value)}
                    className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2.5 text-sm tabular-nums"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs sm:col-span-2">
                  <span className="font-medium">Property Description</span>
                  <textarea
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Highlight views, layout, upgrades, and neighborhood connectivity..."
                    className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2.5 text-sm resize-none"
                  />
                </label>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="flex flex-col gap-4">
              <div>
                <h2 className="font-headline text-xl font-semibold">Step 5: Media &amp; Cover Photo</h2>
                <p className="text-xs text-on-surface-variant">
                  Select a curated architectural photograph or paste a verified image URL.
                </p>
              </div>
              <label className="flex flex-col gap-1 text-xs">
                <span className="font-medium">Primary Image URL</span>
                <input
                  type="url"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2.5 text-sm"
                />
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {IMAGE_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setImageUrl(preset.url)}
                    className={`rounded-xl overflow-hidden border-2 text-left transition-colors ${
                      imageUrl === preset.url ? 'border-primary' : 'border-outline-variant/60'
                    }`}
                  >
                    <div className="aspect-[16/10] bg-surface-container">
                      <SafeImage src={preset.url} alt={preset.label} className="w-full h-full object-cover" />
                    </div>
                    <p className="p-2 text-[11px] font-medium truncate">{preset.label}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="flex flex-col gap-4">
              <div>
                <h2 className="font-headline text-xl font-semibold">Step 6: Building Amenities</h2>
                <p className="text-xs text-on-surface-variant">
                  Select verified society and apartment amenities.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {AMENITY_OPTIONS.map((a) => {
                  const checked = amenities.includes(a);
                  return (
                    <label
                      key={a}
                      className={`p-3.5 rounded-xl border flex items-center gap-3 cursor-pointer text-sm ${
                        checked
                          ? 'border-primary bg-secondary-container/40 text-primary font-medium'
                          : 'border-outline-variant bg-surface-container-low'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleAmenity(a)}
                        className="accent-primary rounded"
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
                <h2 className="font-headline text-xl font-semibold">Step 7: SEO &amp; Publishing</h2>
                <p className="text-xs text-on-surface-variant">
                  Configure clean URL slug, Property ID, and featured placement.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium">Property ID</span>
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2.5 text-sm tabular-nums"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium">SEO URL Slug</span>
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="emerald-bay-3-bhk-vashi"
                    className="rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2.5 text-sm"
                  />
                </label>
              </div>
              <label className="flex items-center gap-3 p-4 rounded-xl border border-outline-variant bg-surface-container-low text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="accent-primary rounded"
                />
                <span>Feature this property on the public homepage</span>
              </label>
            </div>
          )}

          <div className="pt-4 border-t border-outline-variant flex items-center justify-between">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="px-4 py-2 rounded-lg border border-outline-variant text-xs font-medium disabled:opacity-40"
            >
              Previous
            </button>
            <span className="text-xs text-on-surface-variant tabular-nums">
              Step {step + 1} of {STEPS.length}
            </span>
            {step < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
                className="px-5 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container"
              >
                Next Step
              </button>
            ) : (
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave('Published')}
                className="px-5 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container"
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
