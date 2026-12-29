export type SailTimeId = 'morning' | 'midday' | 'sunset' | 'night';

export type DeckClassId = 'SUN' | 'SKY' | 'MAIN' | 'CABIN' | 'CAFE';

export type ViewStage = 'sea' | 'decks' | 'open' | 'inside' | 'form' | 'ticket';

export type ExploreMode = 'off' | 'tour';

export type SeatKind = 'lounger' | 'armchair' | 'booth' | 'cabin' | 'bistro';

export interface SeatItem {
  id: string;
  code: string;
  label: string;
  deckClass: DeckClassId;
  deckLevel: 'main' | 'upper';
  rowGroup: string;
  kind: SeatKind;
  position: [number, number, number];
  rotationY: number;
  eyeOffset: [number, number, number];
  lookOffset: [number, number, number];
  isWindowOrRail: boolean;
  isStepFree: boolean;
}

export interface DeckClassMeta {
  id: DeckClassId;
  name: string;
  shortName: string;
  deckLevel: 'main' | 'upper';
  tagline: string;
  fare: number;
  zoneCenter: [number, number, number];
  cameraOffset: [number, number, number];
  badgePosition: [number, number, number];
  isStepFree: boolean;
}

export interface SailingTheme {
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  seaDeep: string;
  seaShallow: string;
  foamColor: string;
  sunColor: string;
  sunIntensity: number;
  sunPosition: [number, number, number];
  ambientColor: string;
  ambientIntensity: number;
  hemiSky: string;
  hemiGround: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  cloudColor: string;
  lanternIntensity: number;
  isDark: boolean;
}

export interface SailingOption {
  id: SailTimeId;
  code: string;
  name: string;
  departTime: string;
  arriveTime: string;
  midCrossingTime: string;
  weatherNote: string;
  theme: SailingTheme;
  takenSeatIds: string[];
}

export interface PassengerEntry {
  seatId: string;
  name: string;
  age: string;
  preference: 'standard' | 'step-free';
}

export interface IssuedTicket {
  pnr: string;
  issuedAt: string;
  sailingId: SailTimeId;
  deckClass: DeckClassId;
  seatIds: string[];
  passengers: PassengerEntry[];
  mobile: string;
  totalFare: number;
  dateLabel: string;
}
