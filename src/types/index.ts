export type PropertyPurpose = 'buy' | 'rent' | 'pg' | 'commercial';
export type ListingStatus =
  | 'Published'
  | 'Draft'
  | 'Under Negotiation'
  | 'Sold'
  | 'Rented'
  | 'Archived';
export type FurnishingType = 'Semi-Furnished' | 'Fully Furnished' | 'Unfurnished';
export type LeadStage =
  | 'New'
  | 'Contacted'
  | 'Qualified'
  | 'Site Visit'
  | 'Negotiation'
  | 'Converted'
  | 'Lost';
export type EnquiryStatus = 'New' | 'Contacted' | 'Visit Scheduled' | 'Converted' | 'Closed';
export type EnquirySource = 'Website' | 'WhatsApp' | 'Owner' | 'Phone' | 'Referral' | 'Instagram';
export type VisitStatus = 'Confirmed' | 'Pending' | 'Completed' | 'Cancelled';
export type AgentRole = 'Principal Broker' | 'Senior Advisor' | 'Leasing Specialist';
export type AdminAccessRole = 'Principal Broker' | 'Admin';
export type AdminInviteStatus = 'Pending' | 'Accepted' | 'Revoked';
export type TestimonialStatus = 'Published' | 'Draft' | 'Hidden';

export interface PropertyRecord {
  id: string;
  code: string;
  title: string;
  slug: string;
  purpose: PropertyPurpose;
  category: string;
  listingType: 'Resale' | 'New Project';
  locality: string;
  sector: string;
  city: string;
  society: string;
  address: string;
  configuration: string;
  bedrooms: number;
  bathrooms: number;
  carpetArea: number;
  superBuiltUpArea: number;
  priceDisplay: string;
  priceNumeric: number;
  maintenanceMonthly: string;
  pricePerSqFt: string;
  floorInfo: string;
  facing: string;
  furnishing: FurnishingType;
  ownership: string;
  propertyAge: string;
  possession: string;
  parking: string;
  reraId: string;
  ocStatus: string;
  status: ListingStatus;
  isFeatured: boolean;
  isVerified: boolean;
  imageUrl: string;
  galleryUrls: string[];
  description: string;
  amenities: string[];
  views: number;
  enquiriesCount: number;
  visitsCount: number;
  updatedLabel?: string;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface EnquiryRecord {
  id: string;
  name: string;
  phone: string;
  email?: string;
  propertyId?: string;
  propertyTitle: string;
  propertyCode?: string;
  locality: string;
  budget?: string;
  purpose: string;
  source: EnquirySource;
  message?: string;
  status: EnquiryStatus;
  receivedLabel?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LeadRecord {
  id: string;
  name: string;
  phone: string;
  email?: string;
  purpose: 'Buy' | 'Rent' | 'PG' | 'Commercial';
  configuration: string;
  locality: string;
  budget: string;
  source: string;
  agentName: string;
  stage: LeadStage;
  highlightTag?: string;
  nextFollowUp?: string;
  notes?: string;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SiteVisitRecord {
  id: string;
  prospectName: string;
  prospectPhone?: string;
  propertyId?: string;
  propertyTitle: string;
  propertyCode?: string;
  locality: string;
  dateLabel: string;
  timeSlot: string;
  tourType: 'In-Person Tour' | 'Video Walkthrough';
  agentName: string;
  status: VisitStatus;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AgentRecord {
  id: string;
  name: string;
  initials: string;
  phone: string;
  email: string;
  role: AgentRole;
  reraId: string;
  territories: string;
  activeLeads: number;
  dealsCount: number;
  volumeLabel: string;
  avgSlaMinutes: number;
  routingActive: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AdminUserRecord {
  uid: string;
  email: string;
  role: AdminAccessRole;
  addedBy: string;
  createdAt?: unknown;
}

export interface AdminInviteRecord {
  email: string;
  name: string;
  role: AgentRole;
  accessRole: AdminAccessRole;
  inviteCode: string;
  agentId?: string;
  status: AdminInviteStatus;
  invitedBy: string;
  acceptedBy?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TestimonialRecord {
  id: string;
  quote: string;
  authorName: string;
  authorInitials: string;
  role: string;
  localityTag: string;
  status: TestimonialStatus;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SiteSettings {
  companyName: string;
  tagline: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  surfaceColor: string;
  textColor: string;
  phone: string;
  whatsapp: string;
  email: string;
  officeAddress: string;
  serviceLocalities: string;
  mahareraId: string;
  domain: string;
  instagramUrl: string;
  linkedinUrl: string;
  heroHeadline: string;
  heroSubtitle: string;
  heroCtaText: string;
  heroBackgroundUrl: string;
  metaTitle: string;
  metaDescription: string;
  sectionsEnabled: {
    categories: boolean;
    featured: boolean;
    localities: boolean;
    listProperty: boolean;
    testimonials: boolean;
  };
  routingRules: {
    territoryAutoAssign: boolean;
    slaEscalation: boolean;
    whatsappAlert: boolean;
  };
  updatedBy?: string;
  updatedAt?: unknown;
}
