import luxuryHeroMansion from './images/luxury_hero_mansion_1798133898836.jpg';
import storyInteriorLiving from './images/story_interior_living_1798133900324.jpg';
import storyTerracePool from './images/story_terrace_pool_1798133900532.jpg';
import luxuryVillaExterior from './images/luxury_villa_exterior_1798133900726.jpg';
import luxuryPenthousePanorama from './images/luxury_penthouse_panorama_1798133901661.jpg';
import luxuryContactDusk from './images/luxury_contact_dusk_1798133901588.jpg';

import aptLivingSeaView from './images/apt_living_seaview_1798256633871.jpg';
import aptMasterBedroom from './images/apt_master_bedroom_1798256637247.jpg';
import aptKitchenDining from './images/apt_kitchen_dining_1798256638183.jpg';

import penthouseSkyLounge from './images/penthouse_sky_lounge_1798256637369.jpg';
import penthouseSpaBath from './images/penthouse_spa_bath_1798256639211.jpg';

import officeExecutiveSuite from './images/office_executive_suite_1798256655920.jpg';
import officeBoardroom from './images/office_boardroom_1798256653130.jpg';
import officeReceptionLounge from './images/office_reception_lounge_1798256658891.jpg';

import studioLivingSleep from './images/studio_living_sleep_1798256655154.jpg';
import studioKitchenette from './images/studio_kitchenette_1798256654572.jpg';
import studioSharedLounge from './images/studio_shared_lounge_1798256659676.jpg';

import villaCourtyardPlot from './images/villa_courtyard_plot_1798256637606.jpg';

import type { PropertyMediaType } from '../lib/propertyMedia';

export const LUXURY_IMAGES = {
  heroMansion: luxuryHeroMansion,
  storyInterior: storyInteriorLiving,
  storyTerrace: storyTerracePool,
  villaExterior: luxuryVillaExterior,
  penthousePanorama: luxuryPenthousePanorama,
  contactDusk: luxuryContactDusk,
  aptLivingSeaView,
  aptMasterBedroom,
  aptKitchenDining,
  penthouseSkyLounge,
  penthouseSpaBath,
  officeExecutiveSuite,
  officeBoardroom,
  officeReceptionLounge,
  studioLivingSleep,
  studioKitchenette,
  studioSharedLounge,
  villaCourtyardPlot,
} as const;

export const HERO_PRESET_URLS: Record<string, string> = {
  'preset:twilight': luxuryHeroMansion,
  'preset:seaview': aptLivingSeaView,
  'preset:penthouse': penthouseSkyLounge,
  'preset:panorama': luxuryPenthousePanorama,
};

/**
 * Curated local photography sets indexed by flat / property type.
 * Every type ships with at least 3 distinct high-resolution bundled images.
 */
export const PROPERTY_TYPE_GALLERIES: Record<PropertyMediaType, string[]> = {
  apartment: [
    aptLivingSeaView,
    aptMasterBedroom,
    aptKitchenDining,
    storyInteriorLiving,
  ],
  penthouse: [
    penthouseSkyLounge,
    luxuryPenthousePanorama,
    penthouseSpaBath,
    storyTerracePool,
  ],
  commercial: [
    officeExecutiveSuite,
    officeBoardroom,
    officeReceptionLounge,
  ],
  coliving: [
    studioLivingSleep,
    studioKitchenette,
    studioSharedLounge,
  ],
  villa: [
    luxuryVillaExterior,
    luxuryHeroMansion,
    luxuryContactDusk,
    storyTerracePool,
  ],
  plot: [
    villaCourtyardPlot,
    luxuryVillaExterior,
    luxuryContactDusk,
  ],
};

export interface MediaPresetOption {
  label: string;
  type: PropertyMediaType;
  typeLabel: string;
  url: string;
}

export const PROPERTY_MEDIA_PRESETS: MediaPresetOption[] = [
  { label: 'Sea-View Living Room', type: 'apartment', typeLabel: 'Apartment', url: aptLivingSeaView },
  { label: 'Master Bedroom Suite', type: 'apartment', typeLabel: 'Apartment', url: aptMasterBedroom },
  { label: 'Travertine Kitchen & Dining', type: 'apartment', typeLabel: 'Apartment', url: aptKitchenDining },
  { label: 'Double-Height Living', type: 'apartment', typeLabel: 'Apartment', url: storyInteriorLiving },

  { label: 'Duplex Sky Lounge', type: 'penthouse', typeLabel: 'Penthouse', url: penthouseSkyLounge },
  { label: 'Twilight Panorama Deck', type: 'penthouse', typeLabel: 'Penthouse', url: luxuryPenthousePanorama },
  { label: 'Horizon Spa Bath', type: 'penthouse', typeLabel: 'Penthouse', url: penthouseSpaBath },
  { label: 'Infinity Terrace Pool', type: 'penthouse', typeLabel: 'Penthouse', url: storyTerracePool },

  { label: 'Executive Suite', type: 'commercial', typeLabel: 'Commercial', url: officeExecutiveSuite },
  { label: 'Boardroom & Conference', type: 'commercial', typeLabel: 'Commercial', url: officeBoardroom },
  { label: 'Reception & Client Lounge', type: 'commercial', typeLabel: 'Commercial', url: officeReceptionLounge },

  { label: 'Studio Sleep & Study', type: 'coliving', typeLabel: 'Co-living', url: studioLivingSleep },
  { label: 'Fluted Oak Kitchenette', type: 'coliving', typeLabel: 'Co-living', url: studioKitchenette },
  { label: 'Shared Coworking Lounge', type: 'coliving', typeLabel: 'Co-living', url: studioSharedLounge },

  { label: 'Villa Garden Exterior', type: 'villa', typeLabel: 'Villa', url: luxuryVillaExterior },
  { label: 'Pavilion Poolside Dusk', type: 'villa', typeLabel: 'Villa', url: luxuryHeroMansion },
  { label: 'Reflecting Courtyard', type: 'villa', typeLabel: 'Villa', url: luxuryContactDusk },
  { label: 'Coastal Enclave Plots', type: 'plot', typeLabel: 'Plot / Enclave', url: villaCourtyardPlot },
];
