export type AmenityIconKey =
  | 'elevator'
  | 'security'
  | 'cctv'
  | 'power'
  | 'parking'
  | 'fire'
  | 'gym'
  | 'pool'
  | 'ev'
  | 'garden'
  | 'concierge'
  | 'deck'
  | 'play'
  | 'lounge'
  | 'water'
  | 'intercom'
  | 'wifi'
  | 'default';

const EXACT_MAP: Record<string, AmenityIconKey> = {
  'lift / high-speed elevators': 'elevator',
  '24×7 security': 'security',
  '24x7 security': 'security',
  'cctv surveillance': 'cctv',
  'power backup': 'power',
  'covered stilt parking': 'parking',
  'fire safety systems': 'fire',
  'equipped clubhouse gym': 'gym',
  'infinity podium pool': 'pool',
  'ev charging bays': 'ev',
  'landscaped zen garden': 'garden',
  'concierge lobby': 'concierge',
  'private sky deck': 'deck',
  "children's play area": 'play',
  'private screening lounge': 'lounge',
  'rainwater harvesting': 'water',
  'video door intercom': 'intercom',
};

const KEYWORD_RULES: { key: AmenityIconKey; terms: string[] }[] = [
  { key: 'ev', terms: ['ev ', 'ev-', 'electric vehicle', 'charging'] },
  { key: 'intercom', terms: ['intercom', 'video door', 'door phone'] },
  { key: 'cctv', terms: ['cctv', 'surveillance', 'camera'] },
  { key: 'security', terms: ['security', 'guard', 'gated', 'biometric', 'access control'] },
  { key: 'elevator', terms: ['lift', 'elevator'] },
  { key: 'power', terms: ['power', 'backup', 'generator', 'dg '] },
  { key: 'fire', terms: ['fire', 'sprinkler', 'smoke detector'] },
  { key: 'pool', terms: ['pool', 'swim', 'jacuzzi', 'plunge'] },
  { key: 'gym', terms: ['gym', 'fitness', 'workout', 'yoga', 'pilates', 'squash', 'tennis', 'clubhouse', 'club house'] },
  { key: 'parking', terms: ['parking', 'garage', 'stilt', 'valet', 'covered bay', 'car bay'] },
  { key: 'garden', terms: ['garden', 'zen', 'landscape', 'green', 'park', 'courtyard', 'lawn', 'jogging'] },
  { key: 'concierge', terms: ['concierge', 'lobby', 'reception', 'butler', 'housekeeping'] },
  { key: 'deck', terms: ['sky deck', 'rooftop', 'terrace', 'sun deck', 'balcony', 'observatory', 'deck'] },
  { key: 'play', terms: ['play', 'children', 'kids', 'creche', 'toddler'] },
  { key: 'lounge', terms: ['screening', 'theatre', 'theater', 'cinema', 'lounge', 'banquet', 'media room', 'cafeteria'] },
  { key: 'water', terms: ['rainwater', 'water', 'harvest', 'stp', 'filtration'] },
  { key: 'wifi', terms: ['wifi', 'wi-fi', 'broadband', 'fiber', 'internet', 'smart home'] },
];

/** Maps any standard or legacy amenity label to a canonical icon key. */
export function matchAmenityIconKey(name: string): AmenityIconKey {
  const normalized = name.trim().toLowerCase();
  if (!normalized) return 'default';

  const exact = EXACT_MAP[normalized];
  if (exact) return exact;

  for (const rule of KEYWORD_RULES) {
    if (rule.terms.some((term) => normalized.includes(term))) {
      return rule.key;
    }
  }
  return 'default';
}
