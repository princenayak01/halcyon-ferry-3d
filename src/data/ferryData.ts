import type { DeckClassId, DeckClassMeta, SailingOption, SeatItem } from '../types/ferry';

export const ROUTE_INFO = {
  brand: 'HALCYON',
  subtitle: 'See your deck before you sail.',
  vessel: 'MV Halcyon',
  origin: 'Port Aurelia',
  destination: 'Isle of Maris',
  crossingSummary: 'Across the Azure Sound past Beacon Point Lighthouse.',
  defaultDate: 'Saturday 2 January',
  harborFeePerPax: 4,
  marineLevyPerPax: 3,
};

export const DECK_CLASSES: DeckClassMeta[] = [
  {
    id: 'SUN',
    name: 'Sun Deck',
    shortName: 'SUN',
    deckLevel: 'upper',
    tagline: 'Open-air teak loungers under striped canvas',
    fare: 34,
    zoneCenter: [-3.4, 3.3, 0],
    cameraOffset: [-4.0, 12.5, 11.5],
    badgePosition: [-3.4, 5.8, 0],
    isStepFree: false,
  },
  {
    id: 'SKY',
    name: 'Sky Bow',
    shortName: 'SKY',
    deckLevel: 'main',
    tagline: 'Panoramic forward conservatory armchairs',
    fare: 42,
    zoneCenter: [6.4, 1.35, 0],
    cameraOffset: [8.8, 10.8, 9.2],
    badgePosition: [6.4, 4.9, 0],
    isStepFree: true,
  },
  {
    id: 'MAIN',
    name: 'Main Saloon',
    shortName: 'MAIN',
    deckLevel: 'main',
    tagline: 'Step-free upholstered booths & arched sea windows',
    fare: 28,
    zoneCenter: [0.1, 1.35, 0],
    cameraOffset: [0.2, 11.8, 11.2],
    badgePosition: [0.1, 5.2, 0],
    isStepFree: true,
  },
  {
    id: 'CABIN',
    name: 'Sea Cabins',
    shortName: 'CABIN',
    deckLevel: 'upper',
    tagline: 'Wood-paneled staterooms with brass portholes',
    fare: 68,
    zoneCenter: [3.6, 3.3, 0],
    cameraOffset: [3.8, 12.2, 10.2],
    badgePosition: [3.6, 5.8, 0],
    isStepFree: false,
  },
  {
    id: 'CAFE',
    name: 'Aft Bistro',
    shortName: 'CAFE',
    deckLevel: 'main',
    tagline: 'Covered stern café tables overlooking the wake',
    fare: 31,
    zoneCenter: [-6.6, 1.35, 0],
    cameraOffset: [-8.2, 10.6, 9.6],
    badgePosition: [-6.6, 4.9, 0],
    isStepFree: true,
  },
];

export const DECK_CLASS_MAP: Record<DeckClassId, DeckClassMeta> = Object.fromEntries(
  DECK_CLASSES.map((d) => [d.id, d])
) as Record<DeckClassId, DeckClassMeta>;

function buildSeats(): SeatItem[] {
  const seats: SeatItem[] = [];

  // 1. SUN DECK (Upper Deck, y = 3.22, x = -6.8 .. -0.4)
  // Port Rail loungers (z = -2.45), Center double bench (z = 0), Starboard Rail loungers (z = +2.45)
  const sunXs = [-6.2, -4.4, -2.6, -0.8];
  sunXs.forEach((x, idx) => {
    const n = idx + 1;
    seats.push({
      id: `SUN-P${n}`,
      code: `U${n}`,
      label: `Port Lounger U${n}`,
      deckClass: 'SUN',
      deckLevel: 'upper',
      rowGroup: 'Port Rail',
      kind: 'lounger',
      position: [x, 3.24, -2.45],
      rotationY: Math.PI * 0.42,
      eyeOffset: [0.05, 0.92, -0.05],
      lookOffset: [2.2, 0.72, -3.5],
      isWindowOrRail: true,
      isStepFree: false,
    });
    seats.push({
      id: `SUN-S${n}`,
      code: `U${n + 4}`,
      label: `Starboard Lounger U${n + 4}`,
      deckClass: 'SUN',
      deckLevel: 'upper',
      rowGroup: 'Starboard Rail',
      kind: 'lounger',
      position: [x, 3.24, 2.45],
      rotationY: Math.PI * 0.58,
      eyeOffset: [0.05, 0.92, 0.05],
      lookOffset: [2.2, 0.72, 3.5],
      isWindowOrRail: true,
      isStepFree: false,
    });
  });
  [-5.3, -3.5, -1.7].forEach((x, idx) => {
    const codeNum = idx + 9;
    seats.push({
      id: `SUN-C${idx + 1}`,
      code: `U${codeNum}`,
      label: `Awning Bench U${codeNum}`,
      deckClass: 'SUN',
      deckLevel: 'upper',
      rowGroup: 'Center Teak',
      kind: 'lounger',
      position: [x, 3.24, 0],
      rotationY: Math.PI * 0.5,
      eyeOffset: [0.1, 0.95, 0],
      lookOffset: [4.5, 0.85, 0.8],
      isWindowOrRail: false,
      isStepFree: false,
    });
  });

  // 2. SEA CABINS (Upper Deck forward, y = 3.22, x = 1.4 .. 5.8)
  const cabinXs = [1.8, 3.8, 5.8];
  cabinXs.forEach((x, idx) => {
    const pNum = idx * 2 + 1;
    const sNum = idx * 2 + 2;
    seats.push({
      id: `CABIN-P${idx + 1}`,
      code: `C${pNum}`,
      label: `Port Cabin C${pNum}`,
      deckClass: 'CABIN',
      deckLevel: 'upper',
      rowGroup: 'Port Staterooms',
      kind: 'cabin',
      position: [x, 3.24, -2.05],
      rotationY: Math.PI,
      eyeOffset: [0.15, 0.96, 0.2],
      lookOffset: [1.1, 0.88, -3.2],
      isWindowOrRail: true,
      isStepFree: false,
    });
    seats.push({
      id: `CABIN-S${idx + 1}`,
      code: `C${sNum}`,
      label: `Starboard Cabin C${sNum}`,
      deckClass: 'CABIN',
      deckLevel: 'upper',
      rowGroup: 'Starboard Staterooms',
      kind: 'cabin',
      position: [x, 3.24, 2.05],
      rotationY: 0,
      eyeOffset: [0.15, 0.96, -0.2],
      lookOffset: [1.1, 0.88, 3.2],
      isWindowOrRail: true,
      isStepFree: false,
    });
  });

  // 3. SKY BOW LOUNGE (Main Deck forward conservatory, y = 1.15, x = 4.8 .. 8.2)
  const skyRows = [
    { x: 5.0, row: 'Row 1' },
    { x: 6.4, row: 'Row 2' },
    { x: 7.8, row: 'Bow Front' },
  ];
  skyRows.forEach((r, rIdx) => {
    const zs = [-2.2, -0.85, 0.85, 2.2];
    zs.forEach((z, cIdx) => {
      const num = rIdx * 4 + cIdx + 1;
      const isWin = cIdx === 0 || cIdx === 3 || rIdx === 2;
      seats.push({
        id: `SKY-${num}`,
        code: `B${num}`,
        label: `Sky Bow B${num}`,
        deckClass: 'SKY',
        deckLevel: 'main',
        rowGroup: r.row,
        kind: 'armchair',
        position: [r.x, 1.18, z],
        rotationY: Math.PI * 0.5,
        eyeOffset: [0.05, 0.92, 0],
        lookOffset: [4.5, 0.82, z * 0.45],
        isWindowOrRail: isWin,
        isStepFree: true,
      });
    });
  });

  // 4. MAIN SALOON (Main Deck mid-ship, y = 1.15, x = -3.4 .. 3.4)
  const mainXs = [-3.0, -1.0, 1.0, 3.0];
  mainXs.forEach((x, idx) => {
    const base = idx * 4;
    seats.push(
      {
        id: `MAIN-${base + 1}`,
        code: `M${base + 1}`,
        label: `Port Window M${base + 1}`,
        deckClass: 'MAIN',
        deckLevel: 'main',
        rowGroup: 'Port Window',
        kind: 'booth',
        position: [x, 1.18, -2.55],
        rotationY: Math.PI * 0.5,
        eyeOffset: [0.05, 0.92, 0.05],
        lookOffset: [1.5, 0.85, -3.5],
        isWindowOrRail: true,
        isStepFree: true,
      },
      {
        id: `MAIN-${base + 2}`,
        code: `M${base + 2}`,
        label: `Port Aisle M${base + 2}`,
        deckClass: 'MAIN',
        deckLevel: 'main',
        rowGroup: 'Port Aisle',
        kind: 'booth',
        position: [x, 1.18, -1.25],
        rotationY: Math.PI * 0.5,
        eyeOffset: [0.05, 0.92, 0],
        lookOffset: [2.8, 0.86, -2.6],
        isWindowOrRail: false,
        isStepFree: true,
      },
      {
        id: `MAIN-${base + 3}`,
        code: `M${base + 3}`,
        label: `Starboard Aisle M${base + 3}`,
        deckClass: 'MAIN',
        deckLevel: 'main',
        rowGroup: 'Starboard Aisle',
        kind: 'booth',
        position: [x, 1.18, 1.25],
        rotationY: Math.PI * 0.5,
        eyeOffset: [0.05, 0.92, 0],
        lookOffset: [2.8, 0.86, 2.6],
        isWindowOrRail: false,
        isStepFree: true,
      },
      {
        id: `MAIN-${base + 4}`,
        code: `M${base + 4}`,
        label: `Starboard Window M${base + 4}`,
        deckClass: 'MAIN',
        deckLevel: 'main',
        rowGroup: 'Starboard Window',
        kind: 'booth',
        position: [x, 1.18, 2.55],
        rotationY: Math.PI * 0.5,
        eyeOffset: [0.05, 0.92, -0.05],
        lookOffset: [1.5, 0.85, 3.5],
        isWindowOrRail: true,
        isStepFree: true,
      }
    );
  });

  // 5. AFT BISTRO DECK (Main Deck stern, y = 1.15, x = -8.0 .. -4.8)
  const cafeTables = [
    { x: -5.4, z: -2.05, codeA: 'A1', codeB: 'A2', group: 'Port Stern' },
    { x: -7.2, z: -2.05, codeA: 'A3', codeB: 'A4', group: 'Port Stern' },
    { x: -5.4, z: 2.05, codeA: 'A5', codeB: 'A6', group: 'Starboard Stern' },
    { x: -7.2, z: 2.05, codeA: 'A7', codeB: 'A8', group: 'Starboard Stern' },
  ];
  cafeTables.forEach((t, idx) => {
    seats.push({
      id: `CAFE-${idx * 2 + 1}`,
      code: t.codeA,
      label: `Bistro Rail ${t.codeA}`,
      deckClass: 'CAFE',
      deckLevel: 'main',
      rowGroup: t.group,
      kind: 'bistro',
      position: [t.x + 0.52, 1.18, t.z],
      rotationY: -Math.PI * 0.5,
      eyeOffset: [-0.05, 0.92, 0],
      lookOffset: [-4.0, 0.82, t.z * 0.7],
      isWindowOrRail: true,
      isStepFree: true,
    });
    seats.push({
      id: `CAFE-${idx * 2 + 2}`,
      code: t.codeB,
      label: `Bistro Wake ${t.codeB}`,
      deckClass: 'CAFE',
      deckLevel: 'main',
      rowGroup: t.group,
      kind: 'bistro',
      position: [t.x - 0.52, 1.18, t.z],
      rotationY: Math.PI * 0.5,
      eyeOffset: [0.05, 0.92, 0],
      lookOffset: [-4.8, 0.82, t.z * 1.2],
      isWindowOrRail: true,
      isStepFree: true,
    });
  });

  return seats;
}

export const ALL_SEATS: SeatItem[] = buildSeats();

export const SAILINGS: SailingOption[] = [
  {
    id: 'morning',
    code: 'HL 201',
    name: 'Morning Breeze',
    departTime: '07:30',
    arriveTime: '09:15',
    midCrossingTime: '08:15',
    weatherNote: 'Crisp seafoam light & gentle swell',
    theme: {
      skyTop: '#538FB5',
      skyMid: '#AACEDB',
      skyHorizon: '#F4E8D5',
      seaDeep: '#165866',
      seaShallow: '#2D8591',
      foamColor: '#F7F3EA',
      sunColor: '#FFF1D4',
      sunIntensity: 2.35,
      sunPosition: [28, 22, -16],
      ambientColor: '#EDE6D8',
      ambientIntensity: 0.92,
      hemiSky: '#BEDEE8',
      hemiGround: '#2F555C',
      fogColor: '#DFD8CB',
      fogNear: 52,
      fogFar: 170,
      cloudColor: '#FBF7EE',
      lanternIntensity: 0.15,
      isDark: false,
    },
    takenSeatIds: [
      'SUN-P1',
      'SUN-S2',
      'SUN-C1',
      'SKY-2',
      'SKY-5',
      'SKY-12',
      'MAIN-1',
      'MAIN-4',
      'MAIN-7',
      'MAIN-10',
      'MAIN-13',
      'CABIN-P1',
      'CABIN-S2',
      'CAFE-2',
      'CAFE-5',
    ],
  },
  {
    id: 'midday',
    code: 'HL 204',
    name: 'High Sun',
    departTime: '13:15',
    arriveTime: '15:00',
    midCrossingTime: '14:00',
    weatherNote: 'Bright postcard skies & cobalt tide',
    theme: {
      skyTop: '#3372A8',
      skyMid: '#86BBD6',
      skyHorizon: '#EFE2CB',
      seaDeep: '#124D6B',
      seaShallow: '#257B94',
      foamColor: '#FAF8F2',
      sunColor: '#FFF6E0',
      sunIntensity: 2.6,
      sunPosition: [14, 38, 12],
      ambientColor: '#F2ECE0',
      ambientIntensity: 1.0,
      hemiSky: '#98CEE6',
      hemiGround: '#1F4B5C',
      fogColor: '#D6D4CC',
      fogNear: 58,
      fogFar: 185,
      cloudColor: '#FCFAF5',
      lanternIntensity: 0.05,
      isDark: false,
    },
    takenSeatIds: [
      'SUN-P1',
      'SUN-P2',
      'SUN-P3',
      'SUN-S1',
      'SUN-S3',
      'SUN-C2',
      'SKY-1',
      'SKY-4',
      'SKY-7',
      'SKY-9',
      'SKY-10',
      'MAIN-2',
      'MAIN-5',
      'MAIN-8',
      'MAIN-11',
      'MAIN-15',
      'CABIN-P1',
      'CABIN-P2',
      'CABIN-S1',
      'CABIN-S3',
      'CAFE-1',
      'CAFE-3',
      'CAFE-6',
    ],
  },
  {
    id: 'sunset',
    code: 'HL 207',
    name: 'Golden Crossing',
    departTime: '17:45',
    arriveTime: '19:30',
    midCrossingTime: '18:35',
    weatherNote: 'Apricot horizon & lit deck lanterns',
    theme: {
      skyTop: '#36466B',
      skyMid: '#B96A5A',
      skyHorizon: '#F0B678',
      seaDeep: '#17364E',
      seaShallow: '#2F586B',
      foamColor: '#F4D4B0',
      sunColor: '#FFA860',
      sunIntensity: 2.4,
      sunPosition: [-32, 9, -20],
      ambientColor: '#EBB48E',
      ambientIntensity: 0.84,
      hemiSky: '#E69A72',
      hemiGround: '#223647',
      fogColor: '#D99E77',
      fogNear: 46,
      fogFar: 165,
      cloudColor: '#F5C49E',
      lanternIntensity: 1.5,
      isDark: false,
    },
    takenSeatIds: [
      'SUN-P1',
      'SUN-P2',
      'SUN-P3',
      'SUN-P4',
      'SUN-S1',
      'SUN-S2',
      'SUN-S3',
      'SUN-S4',
      'SUN-C1',
      'SUN-C2',
      'SUN-C3',
      'SKY-1',
      'SKY-3',
      'SKY-4',
      'SKY-6',
      'SKY-8',
      'SKY-11',
      'MAIN-1',
      'MAIN-3',
      'MAIN-6',
      'MAIN-9',
      'MAIN-12',
      'MAIN-16',
      'CABIN-P1',
      'CABIN-S1',
      'CABIN-S2',
      'CAFE-1',
      'CAFE-4',
      'CAFE-7',
    ],
  },
  {
    id: 'night',
    code: 'HL 210',
    name: 'Lantern Night',
    departTime: '21:00',
    arriveTime: '22:45',
    midCrossingTime: '21:50',
    weatherNote: 'Moonlit wake & warm saloon glow',
    theme: {
      skyTop: '#0B1526',
      skyMid: '#172B47',
      skyHorizon: '#2E4B6B',
      seaDeep: '#09182B',
      seaShallow: '#132E47',
      foamColor: '#8FB8D0',
      sunColor: '#B8D4F2',
      sunIntensity: 1.15,
      sunPosition: [22, 24, -26],
      ambientColor: '#5D7699',
      ambientIntensity: 0.7,
      hemiSky: '#324E78',
      hemiGround: '#0D1C30',
      fogColor: '#192E4A',
      fogNear: 48,
      fogFar: 165,
      cloudColor: '#2A415E',
      lanternIntensity: 2.6,
      isDark: true,
    },
    takenSeatIds: [
      'SUN-P2',
      'SUN-S4',
      'SKY-2',
      'SKY-9',
      'MAIN-2',
      'MAIN-3',
      'MAIN-7',
      'MAIN-14',
      'CABIN-P1',
      'CABIN-P2',
      'CABIN-P3',
      'CABIN-S1',
      'CABIN-S2',
      'CAFE-2',
      'CAFE-8',
    ],
  },
];

export function getSeatsByClass(deckClass: DeckClassId): SeatItem[] {
  return ALL_SEATS.filter((s) => s.deckClass === deckClass);
}

export function getFreeSeats(deckClass: DeckClassId, sailingId: SailingOption['id']): SeatItem[] {
  const sailing = SAILINGS.find((s) => s.id === sailingId) ?? SAILINGS[0];
  const taken = new Set(sailing.takenSeatIds);
  return getSeatsByClass(deckClass).filter((s) => !taken.has(s.id));
}

export function suggestSeats(
  deckClass: DeckClassId,
  sailingId: SailingOption['id'],
  count: number
): string[] {
  const free = getFreeSeats(deckClass, sailingId);
  if (free.length === 0) return [];
  // Prefer window/rail seats first
  const ordered = [
    ...free.filter((s) => s.isWindowOrRail),
    ...free.filter((s) => !s.isWindowOrRail),
  ];
  return ordered.slice(0, count).map((s) => s.id);
}
