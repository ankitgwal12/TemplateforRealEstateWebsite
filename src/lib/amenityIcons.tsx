import type React from 'react';
import {
  ArrowUpDown,
  Baby,
  Bell,
  Car,
  CheckCircle2,
  Droplets,
  Dumbbell,
  Flame,
  PhoneCall,
  PlugZap,
  ShieldCheck,
  Sun,
  Trees,
  Tv,
  Video,
  Waves,
  Wifi,
  Zap,
} from 'lucide-react';
import { matchAmenityIconKey, type AmenityIconKey } from './amenityMatcher';

export type LucideIconComponent = React.ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>;

export const AMENITY_ICON_BY_KEY: Record<AmenityIconKey, LucideIconComponent> = {
  elevator: ArrowUpDown,
  security: ShieldCheck,
  cctv: Video,
  power: Zap,
  parking: Car,
  fire: Flame,
  gym: Dumbbell,
  pool: Waves,
  ev: PlugZap,
  garden: Trees,
  concierge: Bell,
  deck: Sun,
  play: Baby,
  lounge: Tv,
  water: Droplets,
  intercom: PhoneCall,
  wifi: Wifi,
  default: CheckCircle2,
};

export interface StandardAmenityItem {
  name: string;
  icon: LucideIconComponent;
  essential?: boolean;
}

/** Single source of truth for the 16 curated society & lifestyle amenities. */
export const AMENITY_ITEMS: StandardAmenityItem[] = [
  { name: 'Lift / High-Speed Elevators', icon: ArrowUpDown, essential: true },
  { name: '24×7 Security', icon: ShieldCheck, essential: true },
  { name: 'CCTV Surveillance', icon: Video, essential: true },
  { name: 'Power Backup', icon: Zap, essential: true },
  { name: 'Covered Stilt Parking', icon: Car, essential: true },
  { name: 'Fire Safety Systems', icon: Flame, essential: true },
  { name: 'Equipped Clubhouse Gym', icon: Dumbbell },
  { name: 'Infinity Podium Pool', icon: Waves },
  { name: 'EV Charging Bays', icon: PlugZap },
  { name: 'Landscaped Zen Garden', icon: Trees },
  { name: 'Concierge Lobby', icon: Bell },
  { name: 'Private Sky Deck', icon: Sun },
  { name: "Children's Play Area", icon: Baby },
  { name: 'Private Screening Lounge', icon: Tv },
  { name: 'Rainwater Harvesting', icon: Droplets },
  { name: 'Video Door Intercom', icon: PhoneCall },
];

/** Returns a thin-stroke Lucide icon matching any standard, legacy, or custom amenity name. */
export function resolveAmenityIcon(name: string): LucideIconComponent {
  return AMENITY_ICON_BY_KEY[matchAmenityIconKey(name)];
}
