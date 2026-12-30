import React, { useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Armchair,
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  Bath,
  BedDouble,
  Box,
  Briefcase,
  Building,
  Building2,
  Calendar,
  Car,
  Castle,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Crown,
  DoorOpen,
  ExternalLink,
  FileText,
  Globe,
  Hash,
  Home,
  Images,
  IndianRupee,
  KeyRound,
  Layers,
  Link2,
  MapPin,
  Maximize2,
  Minus,
  Navigation,
  Plus,
  RefreshCw,
  Ruler,
  Save,
  Send,
  ShieldCheck,
  Sofa,
  Star,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { SafeImage } from '../../components/SafeImage';
import { StatusTag } from '../../components/StatusTag';
import { PropertyWizardPreview } from '../../components/PropertyWizardPreview';
import { useApp } from '../../context/AppContext';
import { PROPERTY_MEDIA_PRESETS } from '../../assets/luxuryImages';
import {
  getGalleryForType,
  normalizeFlatTypeKey,
  resolvePropertyMedia,
} from '../../lib/propertyMediaCatalog';
import { LEAD_STAGE_TONE } from '../../lib/crmTheme';
import {
  computeCarpetEfficiency,
  computePricePerSqFtDisplay,
  computeStepCompletion,
  getPublishReadinessIssues,
  validateCustomImageUrl,
} from '../../lib/propertyWizard';
import { AMENITY_ITEMS, resolveAmenityIcon } from '../../lib/amenityIcons';
import { isSupabaseConfigured, uploadPropertyImage } from '../../lib/supabase';
import { formatPriceFromNumeric, slugify } from '../../lib/utils';
import { FurnishingType, ListingStatus, PropertyPurpose } from '../../types';
import { usePanelTransition } from '../../hooks/useAnimations';

interface AddPropertyPageProps {
  editId?: string;
}

const STEPS = [
  { label: 'Basic Info', fullTitle: 'Basic Information', desc: 'Listing purpose, category, title, and configuration.', icon: Home },
  { label: 'Location', fullTitle: 'Location & Society', desc: 'City, micro-market, sector, and building identity.', icon: MapPin },
  { label: 'Specs', fullTitle: 'Property Specifications', desc: 'Area efficiency, bedrooms, furnishing, and orientation.', icon: Ruler },
  { label: 'Pricing', fullTitle: 'Pricing & Legal', desc: 'Asking value, maintenance, ownership, and MahaRERA details.', icon: IndianRupee },
  { label: 'Media', fullTitle: 'Media & Gallery', desc: 'Upload, reorder, and curate high-resolution photography.', icon: Images },
  { label: 'Amenities', fullTitle: 'Building Amenities', desc: 'Highlight verified society and lifestyle facilities.', icon: ShieldCheck },
  { label: 'Publish', fullTitle: 'SEO & Publishing', desc: 'Review code, slug, search snippet, and homepage feature.', icon: Globe },
] as const;

const PURPOSE_OPTIONS: {
  value: PropertyPurpose;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { value: 'buy', label: 'Buy (Sale)', desc: 'Resale or new launch mandate', icon: Home },
  { value: 'rent', label: 'Rent / Lease', desc: 'Residential monthly tenancy', icon: KeyRound },
  { value: 'pg', label: 'PG / Co-living', desc: 'Executive serviced suites', icon: Users },
  { value: 'commercial', label: 'Commercial', desc: 'Grade-A office or retail', icon: Building2 },
];

const CATEGORY_OPTIONS: {
  value: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { value: 'Residential Apartment', label: 'Apartment', icon: Building },
  { value: 'Luxury Penthouse', label: 'Penthouse', icon: Crown },
  { value: 'Villa / Row House', label: 'Villa / Row House', icon: Castle },
  { value: 'Commercial Office', label: 'Commercial Office', icon: Briefcase },
  { value: 'Co-living Studio', label: 'Co-living Studio', icon: DoorOpen },
];

const CONFIG_OPTIONS = ['1 RK / Studio', '1 BHK', '2 BHK', '3 BHK', '4 BHK', '5+ BHK', 'Office'];

const LOCALITY_OPTIONS = ['Vashi', 'Seawoods', 'Nerul', 'Powai', 'Kharghar', 'Thane', 'Ghansoli'];

const FACING_OPTIONS = [
  'East (Vastu)',
  'North-East',
  'North',
  'West (Sea / Sunset)',
  'South-East',
];

const FURNISHING_OPTIONS: {
  value: FurnishingType;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { value: 'Fully Furnished', label: 'Fully Furnished', desc: 'Turnkey interiors & appliances', icon: Sofa },
  { value: 'Semi-Furnished', label: 'Semi-Furnished', desc: 'Modular kitchen & wardrobes', icon: Armchair },
  { value: 'Unfurnished', label: 'Unfurnished', desc: 'Bare shell ready to design', icon: Box },
];

const PARKING_PRESETS = ['1 Covered', '2 Covered', '3 Covered', 'Open Stilt', 'No Dedicated'];
const POSSESSION_PRESETS = ['Immediate', 'Ready to Move', 'Within 3 Months', 'Within 6 Months', 'Under Construction'];
const OWNERSHIP_OPTIONS = ['Freehold Title', 'Leasehold', 'Co-op Society', 'Power of Attorney'];

const INPUT_BASE =
  'w-full rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] px-3 py-2.5 text-sm text-[#171717] placeholder:text-[#969087] focus:outline-none focus:bg-white focus:border-[#B99A68] transition-colors';

const ICON_INPUT =
  'w-full rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA] pl-9 pr-3 py-2.5 text-sm text-[#171717] placeholder:text-[#969087] focus:outline-none focus:bg-white focus:border-[#B99A68] transition-colors';

const FIELD_LABEL = 'flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#57534E]';

function makePropertyCode(loc: string): string {
  const prefix = (loc || 'MUM').replace(/[^a-zA-Z]/g, '').slice(0, 3).toUpperCase().padEnd(3, 'X');
  return `AE-${prefix}-${Math.floor(100 + Math.random() * 899)}`;
}

export const AddPropertyPage: React.FC<AddPropertyPageProps> = ({ editId }) => {
  const { properties, navigate, saveProperty, showToast } = useApp();

  const existing = useMemo(
    () => (editId ? properties.find((p) => p.id === editId) : undefined),
    [editId, properties]
  );

  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [customAmenity, setCustomAmenity] = useState('');
  const stepPanelRef = usePanelTransition<HTMLDivElement>(step, {
    x: 10,
    y: 0,
    duration: 0.3,
    blur: 1.5,
  });

  // Step 1 — Basics
  const [purpose, setPurpose] = useState<PropertyPurpose>(existing?.purpose || 'buy');
  const [category, setCategory] = useState(existing?.category || 'Residential Apartment');
  const [title, setTitle] = useState(existing?.title || '');
  const [configuration, setConfiguration] = useState(existing?.configuration || '3 BHK');
  const [listingType, setListingType] = useState<'Resale' | 'New Project'>(
    existing?.listingType || 'Resale'
  );

  // Step 2 — Location
  const [city, setCity] = useState(existing?.city || 'Navi Mumbai');
  const [locality, setLocality] = useState(existing?.locality || 'Vashi');
  const [sector, setSector] = useState(existing?.sector || 'Sector 14');
  const [society, setSociety] = useState(existing?.society || '');

  // Step 3 — Specs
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
  const [possession, setPossession] = useState(existing?.possession || 'Immediate');
  const [propertyAge, setPropertyAge] = useState(
    existing?.propertyAge || (listingType === 'New Project' ? 'New Launch' : '3 Years Old')
  );

  // Step 4 — Pricing & Legal
  const [priceNumeric, setPriceNumeric] = useState(existing?.priceNumeric || 24500000);
  const [maintenanceMonthly, setMaintenanceMonthly] = useState(
    existing?.maintenanceMonthly || '₹6,000 / mo'
  );
  const [ownership, setOwnership] = useState(existing?.ownership || 'Freehold Title');
  const [ocStatus, setOcStatus] = useState(existing?.ocStatus || 'OC Received · Clear Title');
  const [description, setDescription] = useState(existing?.description || '');
  const [reraId, setReraId] = useState(existing?.reraId || 'P51700028491');

  // Step 5 — Media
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
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Step 6 — Amenities
  const [amenities, setAmenities] = useState<string[]>(
    existing?.amenities || ['Lift / High-Speed Elevators', '24×7 Security', 'CCTV Surveillance', 'Power Backup']
  );

  // Step 7 — SEO
  const [code, setCode] = useState(existing?.code || makePropertyCode(locality));
  const [slug, setSlug] = useState(existing?.slug || '');
  const [isFeatured, setIsFeatured] = useState(existing?.isFeatured ?? false);

  const wizardState = useMemo(
    () => ({
      purpose,
      category,
      title,
      configuration,
      city,
      locality,
      sector,
      society,
      carpetArea,
      superBuiltUpArea,
      bedrooms,
      bathrooms,
      priceNumeric,
      reraId,
      description,
      galleryUrls,
      amenities,
      code,
      slug,
    }),
    [
      purpose,
      category,
      title,
      configuration,
      city,
      locality,
      sector,
      society,
      carpetArea,
      superBuiltUpArea,
      bedrooms,
      bathrooms,
      priceNumeric,
      reraId,
      description,
      galleryUrls,
      amenities,
      code,
      slug,
    ]
  );

  const stepCompletion = useMemo(() => computeStepCompletion(wizardState), [wizardState]);
  const completedStepsCount = stepCompletion.filter((s) => s.complete).length;
  const readinessIssues = useMemo(() => getPublishReadinessIssues(wizardState), [wizardState]);
  const carpetEfficiency = computeCarpetEfficiency(carpetArea, superBuiltUpArea);
  const ratePerSqFt = computePricePerSqFtDisplay(priceNumeric, carpetArea, purpose);

  const activeMediaType = normalizeFlatTypeKey(category, purpose, title);
  const matchedPresets = useMemo(
    () => [
      ...PROPERTY_MEDIA_PRESETS.filter((p) => p.type === activeMediaType),
      ...PROPERTY_MEDIA_PRESETS.filter((p) => p.type !== activeMediaType),
    ],
    [activeMediaType]
  );

  const addressPreview = [society.trim(), sector.trim(), locality.trim(), city.trim()]
    .filter(Boolean)
    .join(', ');

  const mapsTestUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${addressPreview || `${locality} ${city}`}, Maharashtra, India`
  )}`;

  const toggleGalleryImage = (url: string) => {
    setGalleryUrls((prev) => {
      if (prev.includes(url)) {
        if (prev.length <= 1) {
          showToast('Keep at least one cover photograph in the gallery.', 'info');
          return prev;
        }
        const next = prev.filter((x) => x !== url);
        if (imageUrl === url) setImageUrl(next[0]);
        return next;
      }
      if (prev.length >= 10) {
        showToast('Gallery supports up to 10 photographs.', 'info');
        return prev;
      }
      return [...prev, url];
    });
  };

  const moveGalleryItem = (idx: number, dir: -1 | 1) => {
    setGalleryUrls((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
  };

  const applyTypeGallery = () => {
    const typeSet = getGalleryForType(category, purpose, title);
    setGalleryUrls(typeSet);
    if (typeSet[0]) setImageUrl(typeSet[0]);
    showToast(`Loaded curated ${category} gallery.`);
  };

  const addCustomGalleryUrl = () => {
    const clean = customGalleryUrl.trim();
    if (!clean) return;
    if (!validateCustomImageUrl(clean)) {
      showToast('Please paste a valid https:// image URL.', 'error');
      return;
    }
    if (galleryUrls.includes(clean)) {
      showToast('That photo is already in your gallery.', 'info');
      setCustomGalleryUrl('');
      return;
    }
    if (galleryUrls.length >= 10) {
      showToast('Gallery already has the maximum of 10 photos.', 'info');
      return;
    }
    setGalleryUrls((prev) => [...prev, clean]);
    setCustomGalleryUrl('');
    showToast('Photo added to gallery.');
  };

  const processUploadFiles = async (files: File[]) => {
    if (files.length === 0) return;
    if (!isSupabaseConfigured) {
      showToast('Supabase storage is not configured in .env yet.', 'error');
      return;
    }
    const imageFiles = files.filter((f) => /^image\/(jpeg|png|webp|avif)$/.test(f.type));
    if (imageFiles.length === 0) {
      showToast('Only JPG, PNG, WebP, or AVIF images are supported.', 'error');
      return;
    }
    const availableSlots = Math.max(0, 10 - galleryUrls.length);
    if (availableSlots === 0) {
      showToast('Gallery already has the maximum of 10 photos.', 'info');
      return;
    }
    setUploadingMedia(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of imageFiles.slice(0, availableSlots)) {
        const url = await uploadPropertyImage(file, code || 'LISTING');
        uploadedUrls.push(url);
      }
      if (uploadedUrls.length > 0) {
        setGalleryUrls((prev) => [...uploadedUrls, ...prev].slice(0, 10));
        setImageUrl(uploadedUrls[0]);
        showToast(
          uploadedUrls.length === 1
            ? 'Image uploaded to Supabase Storage.'
            : `${uploadedUrls.length} images uploaded to Supabase Storage.`
        );
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Image upload failed.';
      showToast(msg, 'error');
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleUploadFiles = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    await processUploadFiles(files);
  };

  const toggleAmenity = (name: string) => {
    setAmenities((prev) =>
      prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]
    );
  };

  const addCustomAmenity = () => {
    const clean = customAmenity.trim();
    if (!clean) return;
    if (amenities.length >= 20) {
      showToast('Maximum of 20 amenities per listing.', 'info');
      return;
    }
    if (!amenities.includes(clean)) {
      setAmenities((prev) => [...prev, clean]);
    }
    setCustomAmenity('');
  };

  const insertDraftDescription = () => {
    const bhk = purpose === 'commercial' ? configuration : `${configuration} residence`;
    const areaLine =
      carpetArea > 0 ? `spanning ${carpetArea.toLocaleString('en-IN')} sq. ft. carpet area` : '';
    const soc = society.trim() ? `in ${society.trim()}, ` : '';
    const draft = `Positioned on ${floorInfo || 'an elevated floor'} ${soc}${sector}, ${locality}, this ${furnishing.toLowerCase()} ${bhk} ${areaLine} pairs ${facing.toLowerCase()} natural ventilation with refined finishes, ${parking.toLowerCase()} parking, and verified MahaRERA documentation (${reraId || 'available on request'}). Ideal for discerning end-users seeking quiet privacy and seamless connectivity across ${city}.`;
    setDescription(draft.replace(/\s+/g, ' ').trim());
    showToast('Draft overview inserted. Customize as needed.');
  };

  const handleSave = async (targetStatus: ListingStatus) => {
    if (!title.trim()) {
      setStep(0);
      showToast('Please enter a property title before saving.', 'error');
      return;
    }
    if (targetStatus === 'Published') {
      const blocking = readinessIssues.find((i) => i.severity === 'error');
      if (blocking) {
        setStep(blocking.stepIndex);
        showToast(blocking.message, 'error');
        return;
      }
    }

    setSaving(true);
    try {
      const cleanSlug = slugify(slug || title);
      const priceDisplay = formatPriceFromNumeric(priceNumeric, purpose);
      const pricePerSqFt =
        carpetArea > 0
          ? `₹${Math.round(priceNumeric / carpetArea).toLocaleString('en-IN')} / sq. ft.`
          : 'On Request';

      const finalizedMedia = resolvePropertyMedia({
        code,
        title,
        category,
        purpose,
        imageUrl,
        galleryUrls,
      });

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
          society: society.trim() || `${locality} Residency`,
          address: `${sector}, ${locality}, ${city}`,
          configuration,
          bedrooms: Math.max(0, Number(bedrooms)),
          bathrooms: Math.max(0, Number(bathrooms)),
          carpetArea: Math.max(0, Number(carpetArea)),
          superBuiltUpArea: Math.max(0, Number(superBuiltUpArea)),
          priceDisplay,
          priceNumeric: Math.max(0, Number(priceNumeric)),
          maintenanceMonthly,
          pricePerSqFt,
          floorInfo,
          facing,
          furnishing,
          ownership,
          propertyAge: propertyAge.trim() || (listingType === 'New Project' ? 'New Launch' : '3 Years Old'),
          possession: possession.trim() || 'Immediate',
          parking,
          reraId,
          ocStatus: ocStatus.trim() || 'OC Received · Clear Title',
          status: targetStatus,
          isFeatured,
          isVerified: true,
          imageUrl: finalizedMedia.imageUrl,
          galleryUrls: finalizedMedia.galleryUrls,
          description:
            description.trim() ||
            `Well-planned ${configuration} in ${sector}, ${locality} offering refined ventilation and verified title documentation.`,
          amenities: amenities.slice(0, 20),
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

  const activeStepMeta = STEPS[step];
  const ActiveStepIcon = activeStepMeta.icon;
  const priceIncrements =
    purpose === 'buy'
      ? [
          { label: '+₹10L', delta: 1000000 },
          { label: '+₹25L', delta: 2500000 },
          { label: '+₹50L', delta: 5000000 },
          { label: '+₹1 Cr', delta: 10000000 },
        ]
      : [
          { label: '+₹5k', delta: 5000 },
          { label: '+₹10k', delta: 10000 },
          { label: '+₹25k', delta: 25000 },
          { label: '+₹50k', delta: 50000 },
        ];

  const allDisplayAmenities = useMemo(() => {
    const knownNames = new Set(AMENITY_ITEMS.map((a) => a.name));
    const extras = amenities
      .filter((name) => !knownNames.has(name))
      .map((name) => ({ name, icon: resolveAmenityIcon(name), essential: false }));
    return [...AMENITY_ITEMS, ...extras];
  }, [amenities]);

  return (
    <AdminLayout
      title={existing ? `Edit ${existing.code}` : 'Add New Property'}
      subtitle="Craft a verified mandate with live storefront preview, media curation, and SEO metadata."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/admin/properties')}
            className="lux-btn-ghost inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[4px] text-xs font-medium whitespace-nowrap cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave('Draft')}
            className="lux-btn-ghost inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[4px] text-xs font-medium whitespace-nowrap cursor-pointer disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            Save Draft
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave('Published')}
            className="lux-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-[4px] text-xs font-medium whitespace-nowrap cursor-pointer disabled:opacity-60"
          >
            <Send className="w-3.5 h-3.5" />
            {saving ? 'Publishing...' : 'Publish Listing'}
          </button>
        </div>
      }
    >
      {/* Horizontal 7-Step Studio Stepper Bar */}
      <nav
        aria-label="Property creation steps"
        className="bg-white border border-[#E8E3DA] rounded-[6px] overflow-hidden"
      >
        <div className="h-[3px] w-full bg-[#EFECE6]">
          <motion.div
            className="h-full bg-[#B99A68]"
            initial={false}
            animate={{ width: `${(completedStepsCount / STEPS.length) * 100}%` }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          />
        </div>
        <div className="px-2 py-2 flex items-center gap-1 overflow-x-auto">
          {STEPS.map((s, idx) => {
            const Icon = s.icon;
            const active = step === idx;
            const complete = stepCompletion[idx]?.complete;
            return (
              <button
                key={s.label}
                type="button"
                onClick={() => setStep(idx)}
                className={`relative shrink-0 flex-1 min-w-[116px] px-3 py-2.5 rounded-[4px] flex items-center justify-center gap-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'text-[#F7F5F0]'
                    : complete
                      ? 'text-[#1A593D] hover:bg-[#E8F3ED]/60'
                      : 'text-[#57534E] hover:bg-[#F7F5F0] hover:text-[#171717]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="studio-step-active"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-[4px] bg-[#171717]"
                  />
                )}
                <span
                  className={`relative z-10 w-5 h-5 rounded-[3px] flex items-center justify-center shrink-0 ${
                    active
                      ? 'bg-[#B99A68]/20 text-[#B99A68]'
                      : complete
                        ? 'bg-[#E8F3ED] text-[#216E4E]'
                        : 'bg-[#F4F2EE] text-[#77736D]'
                  }`}
                >
                  {complete && !active ? (
                    <Check className="w-3 h-3 stroke-[2.5]" aria-hidden="true" />
                  ) : (
                    <Icon className="w-3 h-3" aria-hidden="true" />
                  )}
                </span>
                <span className="relative z-10">{s.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Main 2-Column Studio Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Form Canvas */}
        <div
          ref={stepPanelRef}
          className="xl:col-span-8 bg-white border border-[#E8E3DA] rounded-[6px] p-4 sm:p-6 lg:p-8 flex flex-col gap-6"
        >
          {/* Step Editorial Header */}
          <div className="flex items-start gap-4 pb-5 border-b border-[#EFECE6]">
            <div className="w-11 h-11 rounded-[4px] bg-[#171717] text-[#B99A68] flex items-center justify-center shrink-0">
              <ActiveStepIcon className="w-5 h-5 stroke-[1.6]" aria-hidden="true" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-mono text-[#755928] tabular-nums">
                Step 0{step + 1} of 0{STEPS.length}
              </p>
              <h2 className="font-display text-2xl sm:text-[26px] leading-tight font-medium text-[#171717]">
                {activeStepMeta.fullTitle}
              </h2>
              <p className="text-xs text-[#77736D] mt-1">{activeStepMeta.desc}</p>
            </div>
          </div>

          {/* STEP 1 — BASIC INFO */}
          {step === 0 && (
            <div className="flex flex-col gap-6">
              <div className="flex flex-col gap-2.5">
                <span className={FIELD_LABEL}>
                  <KeyRound className="w-3.5 h-3.5 text-[#B99A68]" aria-hidden="true" />
                  Listing Purpose
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {PURPOSE_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const active = purpose === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setPurpose(opt.value)}
                        className={`p-3.5 rounded-[4px] border text-left transition-all cursor-pointer flex flex-col gap-2 ${
                          active
                            ? 'bg-[#171717] border-[#171717] text-[#F7F5F0]'
                            : 'bg-[#FAF8F4] border-[#E8E3DA] text-[#171717] hover:border-[#B99A68]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <Icon
                            className={`w-4 h-4 ${active ? 'text-[#B99A68]' : 'text-[#57534E]'}`}
                          />
                          {active && <Check className="w-3.5 h-3.5 text-[#B99A68]" />}
                        </div>
                        <div>
                          <p className="text-xs font-semibold">{opt.label}</p>
                          <p
                            className={`text-[10px] mt-0.5 leading-snug ${
                              active ? 'text-[#C8C2B8]' : 'text-[#77736D]'
                            }`}
                          >
                            {opt.desc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-2.5">
                <span className={FIELD_LABEL}>
                  <Building2 className="w-3.5 h-3.5 text-[#B99A68]" aria-hidden="true" />
                  Property Category
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
                  {CATEGORY_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const active = category === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setCategory(opt.value)}
                        className={`px-3 py-3 rounded-[4px] border flex flex-col items-center gap-1.5 text-center transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#F7F1E5] border-[#B99A68] text-[#171717] font-semibold'
                            : 'bg-[#FAF8F4] border-[#E8E3DA] text-[#57534E] hover:border-[#B99A68]/60 hover:text-[#171717]'
                        }`}
                      >
                        <Icon className={`w-4 h-4 ${active ? 'text-[#755928]' : 'text-[#77736D]'}`} />
                        <span className="text-[11px] leading-tight">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="flex items-center justify-between">
                  <span className={FIELD_LABEL}>
                    <FileText className="w-3.5 h-3.5 text-[#B99A68]" aria-hidden="true" />
                    Property Title *
                  </span>
                  <span className="text-[11px] font-mono text-[#77736D] tabular-nums">
                    {title.length} / 120
                  </span>
                </span>
                <div className="relative">
                  <Home className="w-4 h-4 text-[#8E8880] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      if (!existing) setSlug(slugify(e.target.value));
                    }}
                    placeholder="e.g. Emerald Bay Sea-View 3 BHK"
                    className={ICON_INPUT}
                  />
                </div>
              </label>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="flex flex-col gap-2">
                  <span className={FIELD_LABEL}>
                    <BedDouble className="w-3.5 h-3.5 text-[#B99A68]" aria-hidden="true" />
                    Configuration
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {CONFIG_OPTIONS.map((cfg) => {
                      const active = configuration === cfg;
                      return (
                        <button
                          key={cfg}
                          type="button"
                          onClick={() => {
                            setConfiguration(cfg);
                            const match = cfg.match(/^(\d+)/);
                            if (match && !cfg.includes('RK')) {
                              setBedrooms(Number(match[1]));
                            } else if (cfg === 'Office') {
                              setBedrooms(0);
                            }
                          }}
                          className={`px-3 py-2 rounded-[4px] border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                            active
                              ? 'bg-[#171717] border-[#171717] text-[#F7F5F0]'
                              : 'bg-[#FAF8F4] border-[#E8E3DA] text-[#57534E] hover:border-[#B99A68]'
                          }`}
                        >
                          {cfg}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <span className={FIELD_LABEL}>
                    <Layers className="w-3.5 h-3.5 text-[#B99A68]" aria-hidden="true" />
                    Listing Type
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {(['Resale', 'New Project'] as const).map((lt) => {
                      const active = listingType === lt;
                      return (
                        <button
                          key={lt}
                          type="button"
                          onClick={() => {
                            setListingType(lt);
                            if (!existing) {
                              setPropertyAge(lt === 'New Project' ? 'New Launch' : '3 Years Old');
                            }
                          }}
                          className={`px-3 py-2.5 rounded-[4px] border text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#F7F1E5] border-[#B99A68] text-[#171717]'
                              : 'bg-[#FAF8F4] border-[#E8E3DA] text-[#57534E] hover:border-[#B99A68]/60'
                          }`}
                        >
                          {lt === 'Resale' ? (
                            <KeyRound className="w-3.5 h-3.5 text-[#755928]" />
                          ) : (
                            <Building className="w-3.5 h-3.5 text-[#755928]" />
                          )}
                          <span>{lt}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2 — LOCATION */}
          {step === 1 && (
            <div className="flex flex-col gap-6">
              <div className="flex flex-col gap-2.5">
                <span className={FIELD_LABEL}>
                  <Navigation className="w-3.5 h-3.5 text-[#B99A68]" aria-hidden="true" />
                  Select Prime Micro-Market
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {LOCALITY_OPTIONS.map((loc) => {
                    const active = locality === loc;
                    return (
                      <button
                        key={loc}
                        type="button"
                        onClick={() => {
                          setLocality(loc);
                          if (!existing) setCode(makePropertyCode(loc));
                        }}
                        className={`px-3 py-2.5 rounded-[4px] border text-xs font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#171717] border-[#171717] text-[#F7F5F0]'
                            : 'bg-[#FAF8F4] border-[#E8E3DA] text-[#57534E] hover:border-[#B99A68]'
                        }`}
                      >
                        <MapPin
                          className={`w-3.5 h-3.5 shrink-0 ${
                            active ? 'text-[#B99A68]' : 'text-[#8E8880]'
                          }`}
                        />
                        <span className="truncate">{loc}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className={FIELD_LABEL}>City</span>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-[#8E8880] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      maxLength={80}
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className={ICON_INPUT}
                    />
                  </div>
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className={FIELD_LABEL}>Custom / Selected Locality</span>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-[#8E8880] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      maxLength={80}
                      value={locality}
                      onChange={(e) => setLocality(e.target.value)}
                      className={ICON_INPUT}
                    />
                  </div>
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className={FIELD_LABEL}>Sector / Road</span>
                  <div className="relative">
                    <Navigation className="w-4 h-4 text-[#8E8880] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      maxLength={100}
                      value={sector}
                      onChange={(e) => setSector(e.target.value)}
                      placeholder="e.g. Sector 14, Palm Beach Road"
                      className={ICON_INPUT}
                    />
                  </div>
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className={FIELD_LABEL}>Building / Society</span>
                  <div className="relative">
                    <Building className="w-4 h-4 text-[#8E8880] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      maxLength={120}
                      value={society}
                      onChange={(e) => setSociety(e.target.value)}
                      placeholder="e.g. Bayview Residences Phase II"
                      className={ICON_INPUT}
                    />
                  </div>
                </label>
              </div>

              <div className="p-4 rounded-[4px] border border-[#E8E3DA] bg-[#FAF8F4] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <MapPin className="w-4 h-4 text-[#B99A68] mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#77736D]">
                      Formatted Storefront Address
                    </p>
                    <p className="text-sm font-medium text-[#171717] mt-0.5 break-words">
                      {addressPreview || 'Enter sector, locality, and city above'}
                    </p>
                  </div>
                </div>
                <a
                  href={mapsTestUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="lux-btn-ghost inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] text-xs font-medium whitespace-nowrap"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Verify on Maps
                </a>
              </div>
            </div>
          )}

          {/* STEP 3 — SPECIFICATIONS */}
          {step === 2 && (
            <div className="flex flex-col gap-6">
              {/* Interactive Bedroom & Bathroom Steppers */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { label: 'Bedrooms', value: bedrooms, setter: setBedrooms, icon: BedDouble },
                  { label: 'Bathrooms', value: bathrooms, setter: setBathrooms, icon: Bath },
                ].map((ctrl) => {
                  const Icon = ctrl.icon;
                  return (
                    <div
                      key={ctrl.label}
                      className="p-4 rounded-[4px] border border-[#E8E3DA] bg-[#FAF8F4] flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-[4px] bg-white border border-[#E8E3DA] flex items-center justify-center text-[#755928]">
                          <Icon className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-[#171717]">{ctrl.label}</p>
                          <p className="text-[10px] text-[#77736D]">Adjust count</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          aria-label={`Decrease ${ctrl.label}`}
                          onClick={() => ctrl.setter((v) => Math.max(0, v - 1))}
                          className="w-8 h-8 rounded-[4px] bg-white border border-[#E8E3DA] flex items-center justify-center text-[#171717] hover:border-[#B99A68] cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-8 text-center font-mono text-sm font-semibold text-[#171717] tabular-nums">
                          {ctrl.value}
                        </span>
                        <button
                          type="button"
                          aria-label={`Increase ${ctrl.label}`}
                          onClick={() => ctrl.setter((v) => Math.min(20, v + 1))}
                          className="w-8 h-8 rounded-[4px] bg-white border border-[#E8E3DA] flex items-center justify-center text-[#171717] hover:border-[#B99A68] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Areas + Live Carpet Efficiency */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className={FIELD_LABEL}>Carpet Area (sq. ft.)</span>
                  <div className="relative">
                    <Maximize2 className="w-4 h-4 text-[#8E8880] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="number"
                      min={0}
                      value={carpetArea}
                      onChange={(e) => setCarpetArea(Math.max(0, Number(e.target.value)))}
                      className={`${ICON_INPUT} font-mono tabular-nums`}
                    />
                  </div>
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className={FIELD_LABEL}>Super Built-Up Area (sq. ft.)</span>
                  <div className="relative">
                    <Layers className="w-4 h-4 text-[#8E8880] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="number"
                      min={0}
                      value={superBuiltUpArea}
                      onChange={(e) => setSuperBuiltUpArea(Math.max(0, Number(e.target.value)))}
                      className={`${ICON_INPUT} font-mono tabular-nums`}
                    />
                  </div>
                </label>
              </div>

              <div className="p-3.5 rounded-[4px] border border-[#E8E3DA] bg-[#FAF8F4] flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#57534E]">Carpet-to-Built-Up Efficiency</span>
                  <span className="font-mono font-semibold text-[#171717] tabular-nums">
                    {carpetEfficiency !== null
                      ? `${carpetEfficiency}%`
                      : carpetArea > superBuiltUpArea && superBuiltUpArea > 0
                        ? 'Check values (carpet > built-up)'
                        : '—'}
                  </span>
                </div>
                <div className="h-1.5 w-full bg-[#E8E3DA] rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      carpetEfficiency !== null ? 'bg-[#216E4E]' : 'bg-[#B06E08]'
                    }`}
                    style={{ width: `${carpetEfficiency ?? 0}%` }}
                  />
                </div>
              </div>

              {/* Furnishing Visual Cards */}
              <div className="flex flex-col gap-2.5">
                <span className={FIELD_LABEL}>
                  <Sofa className="w-3.5 h-3.5 text-[#B99A68]" aria-hidden="true" />
                  Furnishing Status
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {FURNISHING_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const active = furnishing === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setFurnishing(opt.value)}
                        className={`p-3.5 rounded-[4px] border text-left transition-colors cursor-pointer flex items-start gap-3 ${
                          active
                            ? 'bg-[#F7F1E5] border-[#B99A68] text-[#171717]'
                            : 'bg-[#FAF8F4] border-[#E8E3DA] text-[#57534E] hover:border-[#B99A68]/60'
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 mt-0.5 shrink-0 ${
                            active ? 'text-[#755928]' : 'text-[#77736D]'
                          }`}
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#171717]">{opt.label}</p>
                          <p className="text-[10px] text-[#77736D] mt-0.5">{opt.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Facing Quick Buttons */}
              <div className="flex flex-col gap-2">
                <span className={FIELD_LABEL}>
                  <Compass className="w-3.5 h-3.5 text-[#B99A68]" aria-hidden="true" />
                  Orientation / Facing
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {FACING_OPTIONS.map((f) => {
                    const active = facing === f;
                    return (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setFacing(f)}
                        className={`px-3 py-1.5 rounded-[4px] border text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#171717] border-[#171717] text-[#F7F5F0]'
                            : 'bg-[#FAF8F4] border-[#E8E3DA] text-[#57534E] hover:border-[#B99A68]'
                        }`}
                      >
                        {f}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className={FIELD_LABEL}>Floor / Total</span>
                  <div className="relative">
                    <ArrowUpDown className="w-3.5 h-3.5 text-[#8E8880] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      maxLength={60}
                      value={floorInfo}
                      onChange={(e) => setFloorInfo(e.target.value)}
                      className={ICON_INPUT}
                    />
                  </div>
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className={FIELD_LABEL}>Parking</span>
                  <div className="relative">
                    <Car className="w-3.5 h-3.5 text-[#8E8880] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <select
                      value={parking}
                      onChange={(e) => setParking(e.target.value)}
                      className={ICON_INPUT}
                    >
                      {PARKING_PRESETS.map((pk) => (
                        <option key={pk} value={pk}>
                          {pk}
                        </option>
                      ))}
                    </select>
                  </div>
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className={FIELD_LABEL}>Possession</span>
                  <div className="relative">
                    <Clock className="w-3.5 h-3.5 text-[#8E8880] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <select
                      value={possession}
                      onChange={(e) => setPossession(e.target.value)}
                      className={ICON_INPUT}
                    >
                      {POSSESSION_PRESETS.map((ps) => (
                        <option key={ps} value={ps}>
                          {ps}
                        </option>
                      ))}
                    </select>
                  </div>
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className={FIELD_LABEL}>Property Age</span>
                  <div className="relative">
                    <Calendar className="w-3.5 h-3.5 text-[#8E8880] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      maxLength={50}
                      value={propertyAge}
                      onChange={(e) => setPropertyAge(e.target.value)}
                      placeholder="e.g. 3 Years Old"
                      className={ICON_INPUT}
                    />
                  </div>
                </label>
              </div>
            </div>
          )}

          {/* STEP 4 — PRICING & LEGAL */}
          {step === 3 && (
            <div className="flex flex-col gap-6">
              <div className="p-5 rounded-[6px] border border-[#DAC69E] bg-[#F7F1E5]/70 flex flex-col gap-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                  <label className="flex flex-col gap-1.5 sm:col-span-2">
                    <span className={FIELD_LABEL}>
                      <IndianRupee className="w-3.5 h-3.5 text-[#755928]" aria-hidden="true" />
                      {purpose === 'buy' ? 'Asking Price (INR)' : 'Monthly Rent (INR)'}
                    </span>
                    <div className="relative">
                      <IndianRupee className="w-4 h-4 text-[#755928] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="number"
                        min={0}
                        value={priceNumeric}
                        onChange={(e) => setPriceNumeric(Math.max(0, Number(e.target.value)))}
                        className="w-full rounded-[4px] bg-white border border-[#DAC69E] pl-9 pr-3 py-3 text-base font-mono font-semibold text-[#171717] tabular-nums focus:outline-none focus:border-[#171717]"
                      />
                    </div>
                  </label>
                  <div className="bg-white border border-[#DAC69E] rounded-[4px] px-4 py-2.5">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#77736D]">
                      Display Price
                    </p>
                    <p className="font-mono text-lg font-semibold text-[#171717] tabular-nums leading-tight mt-0.5">
                      {priceNumeric > 0 ? formatPriceFromNumeric(priceNumeric, purpose) : '—'}
                    </p>
                    <p className="text-[10px] font-mono text-[#755928] tabular-nums mt-0.5">
                      {ratePerSqFt}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] text-[#755928] font-medium">Quick adjust:</span>
                  {priceIncrements.map((inc) => (
                    <button
                      key={inc.label}
                      type="button"
                      onClick={() => setPriceNumeric((v) => v + inc.delta)}
                      className="px-2.5 py-1 rounded-[3px] bg-white border border-[#DAC69E] text-[11px] font-mono font-medium text-[#171717] hover:bg-[#171717] hover:text-[#F7F5F0] hover:border-[#171717] transition-colors cursor-pointer"
                    >
                      {inc.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className={FIELD_LABEL}>Monthly Maintenance</span>
                  <div className="relative">
                    <IndianRupee className="w-3.5 h-3.5 text-[#8E8880] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      maxLength={60}
                      value={maintenanceMonthly}
                      onChange={(e) => setMaintenanceMonthly(e.target.value)}
                      className={ICON_INPUT}
                    />
                  </div>
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className={FIELD_LABEL}>Ownership Type</span>
                  <div className="relative">
                    <KeyRound className="w-3.5 h-3.5 text-[#8E8880] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <select
                      value={ownership}
                      onChange={(e) => setOwnership(e.target.value)}
                      className={ICON_INPUT}
                    >
                      {OWNERSHIP_OPTIONS.map((own) => (
                        <option key={own} value={own}>
                          {own}
                        </option>
                      ))}
                    </select>
                  </div>
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className={FIELD_LABEL}>MahaRERA Registration ID</span>
                  <div className="relative">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#8E8880] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      maxLength={60}
                      value={reraId}
                      onChange={(e) => setReraId(e.target.value)}
                      className={`${ICON_INPUT} font-mono tabular-nums`}
                    />
                  </div>
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className={FIELD_LABEL}>OC / Title Status</span>
                  <div className="relative">
                    <FileText className="w-3.5 h-3.5 text-[#8E8880] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      maxLength={80}
                      value={ocStatus}
                      onChange={(e) => setOcStatus(e.target.value)}
                      className={ICON_INPUT}
                    />
                  </div>
                </label>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="flex flex-wrap items-center justify-between gap-2">
                  <span className={FIELD_LABEL}>
                    <FileText className="w-3.5 h-3.5 text-[#B99A68]" aria-hidden="true" />
                    Editorial Description
                  </span>
                  <span className="inline-flex items-center gap-3">
                    <button
                      type="button"
                      onClick={insertDraftDescription}
                      className="text-[11px] font-medium text-[#755928] hover:text-[#171717] underline underline-offset-2 cursor-pointer"
                    >
                      Insert Draft Copy
                    </button>
                    <span className="text-[11px] font-mono text-[#77736D] tabular-nums">
                      {description.length} / 2000
                    </span>
                  </span>
                </span>
                <textarea
                  rows={5}
                  maxLength={2000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Highlight architectural craft, views, natural light, society pedigree, and neighbourhood connectivity..."
                  className={`${INPUT_BASE} resize-y leading-relaxed`}
                />
              </label>
            </div>
          )}

          {/* STEP 5 — MEDIA & GALLERY */}
          {step === 4 && (
            <div className="flex flex-col gap-6">
              {/* Drag & Drop Upload Zone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  void processUploadFiles(Array.from(e.dataTransfer.files || []));
                }}
                className={`p-6 rounded-[6px] border-2 border-dashed transition-colors flex flex-col sm:flex-row items-center justify-between gap-4 ${
                  isDragging
                    ? 'border-[#B99A68] bg-[#F7F1E5]'
                    : 'border-[#D8D2C8] bg-[#FAF8F4]'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  multiple
                  className="hidden"
                  onChange={(e) => void handleUploadFiles(e)}
                />
                <div className="flex items-center gap-4 text-center sm:text-left">
                  <div className="w-12 h-12 rounded-[4px] bg-white border border-[#E8E3DA] flex items-center justify-center text-[#755928] shrink-0">
                    {uploadingMedia ? (
                      <span className="w-5 h-5 rounded-full border-2 border-[#B99A68] border-t-transparent animate-spin" />
                    ) : (
                      <Upload className="w-5 h-5" />
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#171717]">
                      {uploadingMedia
                        ? 'Uploading to Supabase Storage...'
                        : 'Drop photographs here or browse files'}
                    </p>
                    <p className="text-[11px] text-[#77736D] mt-0.5">
                      JPG, PNG, WebP, or AVIF · Up to 10 photos · First photo becomes the storefront cover
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={uploadingMedia}
                    onClick={() => fileInputRef.current?.click()}
                    className="lux-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[4px] text-xs font-medium cursor-pointer disabled:opacity-60"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Upload Photos
                  </button>
                  <button
                    type="button"
                    onClick={applyTypeGallery}
                    className="lux-btn-ghost inline-flex items-center gap-1.5 px-3 py-2 rounded-[4px] text-xs font-medium cursor-pointer"
                  >
                    <Images className="w-3.5 h-3.5" />
                    Auto-Fill
                  </button>
                </div>
              </div>

              {/* Paste URL Input */}
              <div className="flex flex-col gap-1.5">
                <span className={FIELD_LABEL}>
                  <Link2 className="w-3.5 h-3.5 text-[#B99A68]" aria-hidden="true" />
                  Add Image via Direct URL
                </span>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Link2 className="w-4 h-4 text-[#8E8880] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="url"
                      placeholder="https://example.com/living-room.jpg"
                      value={customGalleryUrl}
                      onChange={(e) => setCustomGalleryUrl(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addCustomGalleryUrl();
                        }
                      }}
                      className={ICON_INPUT}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={addCustomGalleryUrl}
                    className="lux-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-[4px] text-xs font-medium shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add URL
                  </button>
                </div>
              </div>

              {/* Selected Gallery Grid (Reorderable) */}
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#171717] inline-flex items-center gap-2">
                    <Images className="w-4 h-4 text-[#B99A68]" />
                    Selected Gallery ({galleryUrls.length} / 10)
                  </span>
                  <StatusTag
                    tone={
                      galleryUrls.length >= 3
                        ? LEAD_STAGE_TONE.Converted
                        : LEAD_STAGE_TONE['Site Visit']
                    }
                    label={
                      galleryUrls.length >= 3
                        ? 'Carousel Ready'
                        : `Add ${3 - galleryUrls.length} more`
                    }
                    showDot
                    compact
                  />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {galleryUrls.map((url, idx) => {
                    const isCover = imageUrl === url;
                    return (
                      <div
                        key={`${url}-${idx}`}
                        className={`rounded-[4px] overflow-hidden border transition-colors bg-[#FAF8F4] ${
                          isCover
                            ? 'border-[#B99A68] ring-1 ring-[#B99A68]/40'
                            : 'border-[#E8E3DA]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setImageUrl(url)}
                          className="relative w-full aspect-[16/10] block bg-[#EFECE6] cursor-pointer"
                          title="Set as cover image"
                        >
                          <SafeImage
                            src={url}
                            alt={`Gallery ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-[3px] bg-black/65 text-white font-mono text-[10px] tabular-nums">
                            {isCover ? 'COVER' : `#${idx + 1}`}
                          </span>
                        </button>
                        <div className="p-2 flex items-center justify-between gap-1 text-[11px]">
                          <div className="flex items-center gap-0.5">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveGalleryItem(idx, -1)}
                              title="Move left"
                              className="w-6 h-6 rounded-[3px] hover:bg-[#EFECE6] flex items-center justify-center text-[#57534E] disabled:opacity-30 cursor-pointer"
                            >
                              <ChevronLeft className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === galleryUrls.length - 1}
                              onClick={() => moveGalleryItem(idx, 1)}
                              title="Move right"
                              className="w-6 h-6 rounded-[3px] hover:bg-[#EFECE6] flex items-center justify-center text-[#57534E] disabled:opacity-30 cursor-pointer"
                            >
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setImageUrl(url)}
                              title={isCover ? 'Cover photo' : 'Set as cover'}
                              className={`w-6 h-6 rounded-[3px] flex items-center justify-center cursor-pointer ${
                                isCover
                                  ? 'text-[#B99A68] bg-[#F7F1E5]'
                                  : 'text-[#77736D] hover:text-[#171717] hover:bg-[#EFECE6]'
                              }`}
                            >
                              <Star className={`w-3.5 h-3.5 ${isCover ? 'fill-[#B99A68]' : ''}`} />
                            </button>
                            {galleryUrls.length > 1 && (
                              <button
                                type="button"
                                onClick={() => toggleGalleryImage(url)}
                                title="Remove photo"
                                className="w-6 h-6 rounded-[3px] flex items-center justify-center text-[#77736D] hover:text-[#A62626] hover:bg-[#FAECEC] cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Curated Library */}
              <div className="flex flex-col gap-2.5 pt-2 border-t border-[#EFECE6]">
                <span className={FIELD_LABEL}>
                  <Building className="w-3.5 h-3.5 text-[#B99A68]" aria-hidden="true" />
                  Curated Architectural Library (Sorted for {category})
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {matchedPresets.map((preset) => {
                    const selected = galleryUrls.includes(preset.url);
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => toggleGalleryImage(preset.url)}
                        className={`rounded-[4px] overflow-hidden border text-left transition-all cursor-pointer ${
                          selected
                            ? 'border-[#B99A68] ring-1 ring-[#B99A68]/35'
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
                            <span className="absolute top-1.5 right-1.5 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[3px] bg-[#171717] text-[#B99A68] text-[10px] font-semibold">
                              <Check className="w-2.5 h-2.5" />
                              Added
                            </span>
                          )}
                        </div>
                        <div className="p-2 bg-white">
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

          {/* STEP 6 — AMENITIES */}
          {step === 5 && (
            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-medium text-[#57534E] tabular-nums">
                  {amenities.length} of {allDisplayAmenities.length} selected
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const essentials = AMENITY_ITEMS.filter((a) => a.essential).map((a) => a.name);
                      setAmenities((prev) => Array.from(new Set([...prev, ...essentials])));
                    }}
                    className="lux-btn-ghost px-3 py-1.5 rounded-[4px] text-xs font-medium cursor-pointer"
                  >
                    Select Essentials
                  </button>
                  <button
                    type="button"
                    onClick={() => setAmenities([])}
                    className="text-xs text-[#77736D] hover:text-[#171717] underline underline-offset-2 px-2 py-1.5 cursor-pointer"
                  >
                    Clear All
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {allDisplayAmenities.map((item) => {
                  const Icon = item.icon;
                  const checked = amenities.includes(item.name);
                  return (
                    <button
                      key={item.name}
                      type="button"
                      onClick={() => toggleAmenity(item.name)}
                      className={`p-3 rounded-[4px] border flex items-center gap-3 text-left text-xs transition-colors cursor-pointer ${
                        checked
                          ? 'border-[#B99A68] bg-[#F7F1E5] text-[#171717] font-medium'
                          : 'border-[#E8E3DA] bg-[#FAF8F4] text-[#57534E] hover:border-[#B99A68]/60 hover:text-[#171717]'
                      }`}
                    >
                      <span
                        className={`w-8 h-8 rounded-[4px] flex items-center justify-center shrink-0 ${
                          checked
                            ? 'bg-[#171717] text-[#B99A68]'
                            : 'bg-white border border-[#E8E3DA] text-[#77736D]'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      <span className="flex-1 leading-snug">{item.name}</span>
                      {checked && (
                        <Check className="w-4 h-4 text-[#755928] shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="pt-3 border-t border-[#EFECE6] flex flex-col gap-1.5">
                <span className={FIELD_LABEL}>Add Custom Amenity</span>
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={60}
                    value={customAmenity}
                    onChange={(e) => setCustomAmenity(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addCustomAmenity();
                      }
                    }}
                    placeholder="e.g. Private Helipad Access, Tennis Court"
                    className={`flex-1 ${INPUT_BASE}`}
                  />
                  <button
                    type="button"
                    onClick={addCustomAmenity}
                    className="lux-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-[4px] text-xs font-medium shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 7 — SEO & PUBLISHING */}
          {step === 6 && (
            <div className="flex flex-col gap-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <span className={FIELD_LABEL}>
                    <Hash className="w-3.5 h-3.5 text-[#B99A68]" aria-hidden="true" />
                    Property ID Code
                  </span>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Hash className="w-4 h-4 text-[#8E8880] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        maxLength={40}
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        className={`${ICON_INPUT} font-mono uppercase tabular-nums`}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setCode(makePropertyCode(locality))}
                      title="Generate new ID code"
                      className="lux-btn-ghost px-3 rounded-[4px] flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <RefreshCw className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className={FIELD_LABEL}>
                    <Link2 className="w-3.5 h-3.5 text-[#B99A68]" aria-hidden="true" />
                    SEO URL Slug
                  </span>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Link2 className="w-4 h-4 text-[#8E8880] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        maxLength={140}
                        value={slug}
                        onChange={(e) => setSlug(e.target.value)}
                        placeholder="emerald-bay-3-bhk-vashi"
                        className={`${ICON_INPUT} font-mono text-xs`}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setSlug(slugify(title || `${configuration} ${locality}`))}
                      title="Sync slug from title"
                      className="lux-btn-ghost px-3 rounded-[4px] flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <RefreshCw className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Search Engine Preview */}
              <div className="p-5 rounded-[6px] border border-[#E8E3DA] bg-[#FAF8F4] flex flex-col gap-1.5">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#77736D]">
                  <Globe className="w-3.5 h-3.5 text-[#B99A68]" />
                  Search Engine Snippet Preview
                </span>
                <p className="text-[11px] font-mono text-[#1A593D] truncate mt-1">
                  aureliaestates.in › properties › {slugify(slug || title || 'listing-slug')}
                </p>
                <p className="text-base font-medium text-[#1D547A] leading-snug">
                  {title.trim() || `${configuration} in ${locality}`} ·{' '}
                  {priceNumeric > 0 ? formatPriceFromNumeric(priceNumeric, purpose) : 'Price on Request'} | Aurelia Estates
                </p>
                <p className="text-xs text-[#57534E] line-clamp-2 leading-relaxed">
                  {description.trim() ||
                    `Verified ${configuration} ${category.toLowerCase()} in ${sector}, ${locality}, ${city}. ${carpetArea} sq. ft. carpet area, ${furnishing.toLowerCase()}, ${facing}.`}
                </p>
              </div>

              {/* Featured Toggle Card */}
              <button
                type="button"
                onClick={() => setIsFeatured((prev) => !prev)}
                className={`p-4 rounded-[6px] border text-left flex items-center justify-between gap-4 transition-colors cursor-pointer ${
                  isFeatured
                    ? 'border-[#B99A68] bg-[#F7F1E5]'
                    : 'border-[#E8E3DA] bg-[#FAF8F4] hover:border-[#B99A68]/60'
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <div
                    className={`w-10 h-10 rounded-[4px] flex items-center justify-center shrink-0 ${
                      isFeatured
                        ? 'bg-[#171717] text-[#B99A68]'
                        : 'bg-white border border-[#E8E3DA] text-[#77736D]'
                    }`}
                  >
                    <Star className={`w-4 h-4 ${isFeatured ? 'fill-[#B99A68]' : ''}`} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#171717]">
                      Feature on Homepage Showcase
                    </p>
                    <p className="text-xs text-[#77736D] mt-0.5">
                      Highlight this property inside Featured Residences and signature collections.
                    </p>
                  </div>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-[4px] text-[11px] font-semibold shrink-0 ${
                    isFeatured
                      ? 'bg-[#171717] text-[#B99A68]'
                      : 'bg-white border border-[#E8E3DA] text-[#57534E]'
                  }`}
                >
                  {isFeatured ? 'Featured' : 'Standard'}
                </span>
              </button>

              {/* Compact Summary Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-[#EFECE6] text-xs">
                {[
                  { label: 'Mandate', value: `${purpose.toUpperCase()} · ${listingType}` },
                  { label: 'Location', value: `${locality}, ${city}` },
                  { label: 'Asking Value', value: priceNumeric > 0 ? formatPriceFromNumeric(priceNumeric, purpose) : '—' },
                  { label: 'Assets', value: `${galleryUrls.length} photos · ${amenities.length} amenities` },
                ].map((fact) => (
                  <div key={fact.label} className="p-3 rounded-[4px] bg-[#FAF8F4] border border-[#E8E3DA]">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#77736D]">
                      {fact.label}
                    </p>
                    <p className="font-medium text-[#171717] mt-1 truncate tabular-nums">
                      {fact.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Step Footer Navigation */}
          <div className="pt-5 border-t border-[#E8E3DA] flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="lux-btn-ghost inline-flex items-center gap-1.5 px-4 py-2 rounded-[4px] text-xs font-medium disabled:opacity-40 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Previous
            </button>

            <span className="text-xs text-[#77736D] font-mono tabular-nums hidden sm:inline">
              {completedStepsCount} of {STEPS.length} steps complete
            </span>

            {step < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
                className="lux-btn-primary inline-flex items-center gap-1.5 px-5 py-2 rounded-[4px] text-xs font-medium cursor-pointer"
              >
                Next Step
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave('Published')}
                className="lux-btn-primary inline-flex items-center gap-1.5 px-5 py-2 rounded-[4px] text-xs font-medium cursor-pointer disabled:opacity-60"
              >
                <Send className="w-3.5 h-3.5" />
                {saving ? 'Publishing...' : 'Publish Listing'}
              </button>
            )}
          </div>
        </div>

        {/* Sticky Live Storefront Preview & Publish Checklist */}
        <aside className="xl:col-span-4">
          <PropertyWizardPreview
            title={title}
            code={code}
            purpose={purpose}
            category={category}
            listingType={listingType}
            city={city}
            locality={locality}
            sector={sector}
            society={society}
            configuration={configuration}
            bedrooms={bedrooms}
            bathrooms={bathrooms}
            carpetArea={carpetArea}
            superBuiltUpArea={superBuiltUpArea}
            priceNumeric={priceNumeric}
            imageUrl={imageUrl}
            photoCount={galleryUrls.length}
            amenitiesCount={amenities.length}
            isFeatured={isFeatured}
            issues={readinessIssues}
            completedStepsCount={completedStepsCount}
            totalSteps={STEPS.length}
            onJumpToStep={setStep}
          />
        </aside>
      </div>
    </AdminLayout>
  );
};
