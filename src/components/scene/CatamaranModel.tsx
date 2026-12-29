import { Suspense, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import {
  ALL_SEATS,
  DECK_CLASSES,
  getFreeSeats,
} from '../../data/ferryData';
import type {
  DeckClassId,
  ExploreMode,
  SailTimeId,
  SailingTheme,
  SeatItem,
  ViewStage,
} from '../../types/ferry';
import {
  createAwningPBR,
  createBrassPBR,
  createCabinFloorPBR,
  createDeckAOMap,
  createFabricPBR,
  createHullPaintPBR,
  createHullSignPBR,
  createMarblePBR,
  createStainlessPBR,
  createTeakPBR,
  type PBRTextureSet,
} from './proceduralTextures';
import {
  createCatenaryCableGeometry,
  createClocheGeometry,
  createDeckPlatformGeometry,
  createHullPlanGeometry,
  createScallopedValanceGeometry,
  createStreamlinedBridgeGeometry,
} from './vesselGeometry';
import {
  BerryCakeDisplay,
  BistroSnackBoard,
  CabinRoomServiceTray,
  CaféPastryTray,
  CitrusDrinkGlass,
  EspressoCup,
} from './DeckFoodProps';
import {
  MainDeckAnimatedPeople,
  UpperDeckAnimatedPeople,
} from './DeckPeopleAnimated';
import { HotelSuiteRoom } from './HotelCabinSuite';
import {
  GlassDeckRailings,
  LuxuryDeckPlanter,
  MainSaloonBar,
  SunDeckPool,
} from './LuxuryDeckFeatures';
import { RealisticHuman } from './RealisticHuman';

interface CatamaranModelProps {
  viewStage: ViewStage;
  deckClass: DeckClassId;
  sailingId: SailTimeId;
  theme: SailingTheme;
  takenSet: Set<string>;
  selectedSeatIds: string[];
  focusedSeatId: string | null;
  exploreMode?: ExploreMode;
  tourCutawayClass?: 'CABIN' | 'MAIN';
  onSelectClass: (id: DeckClassId) => void;
  onToggleSeat: (seatId: string) => void;
}

const YOUR_ACCENT = '#C9EC2B';
const HOVER_ACCENT = '#F5B841';

interface SeatMeshProps {
  seat: SeatItem;
  status: 'free' | 'taken' | 'yours';
  isCutaway: boolean;
  isInside: boolean;
  isFocused: boolean;
  lanternIntensity: number;
  fabricPBR: Omit<PBRTextureSet, 'map'>;
  brassPBR: PBRTextureSet;
  onToggleSeat: (id: string) => void;
}

const WARDROBE_TOPS = ['#1E3A5F', '#C86D51', '#2B7A78', '#F4ECDC', '#6B4E71', '#D9A03C'];
const WARDROBE_BOTTOMS = ['#EAE2D3', '#23303D', '#3D4C59', '#D6C8B0'];

function DioramaPassenger({ kind, seed }: { kind: SeatItem['kind']; seed: number }) {
  const variant = seed % 2 === 0 ? 'rpm' : 'michelle';
  const topColor = WARDROBE_TOPS[seed % WARDROBE_TOPS.length];
  const bottomColor = WARDROBE_BOTTOMS[seed % WARDROBE_BOTTOMS.length];
  const showHat = kind === 'lounger' && seed % 3 === 0;

  if (kind === 'cabin') {
    return (
      <Suspense fallback={null}>
        <group position={[-0.08, 0.36, 0]} rotation={[0, Math.PI * 0.5, 0]}>
          <RealisticHuman
            variant={variant}
            pose="recline"
            phase={seed * 0.37}
            style={{ topColor, bottomColor, scale: 0.88 }}
          />
        </group>
      </Suspense>
    );
  }

  if (kind === 'lounger') {
    return (
      <Suspense fallback={null}>
        <group position={[0, 0.24, 0.06]}>
          <RealisticHuman
            variant={variant}
            pose="recline"
            phase={seed * 0.41}
            style={{ topColor, bottomColor, showHat, scale: 0.9 }}
          />
        </group>
      </Suspense>
    );
  }

  return (
    <Suspense fallback={null}>
      <group position={[0, 0.28, 0.06]}>
        <RealisticHuman
          variant={variant}
          pose="sit"
          withGlass={kind === 'bistro' && seed % 2 === 0}
          phase={seed * 0.29}
          style={{ topColor, bottomColor, scale: 0.9 }}
        />
      </group>
    </Suspense>
  );
}

function SeatMesh({
  seat,
  status,
  isCutaway,
  isInside,
  isFocused,
  lanternIntensity,
  fabricPBR,
  brassPBR,
  onToggleSeat,
}: SeatMeshProps) {
  const [hovered, setHovered] = useState(false);

  const seatSeed = useMemo(() => {
    let acc = 0;
    for (let i = 0; i < seat.id.length; i++) acc += seat.id.charCodeAt(i);
    return acc;
  }, [seat.id]);

  const cushionColor =
    status === 'yours'
      ? YOUR_ACCENT
      : status === 'taken'
        ? '#B7AE9E'
        : hovered
          ? HOVER_ACCENT
          : '#F7EFE0';

  const interactive = (isCutaway || isInside) && status !== 'taken';
  const emissiveColor =
    status === 'yours' ? '#7B9B10' : hovered && interactive ? '#9B6510' : '#000000';
  const emissiveInt = status === 'yours' ? 0.35 : hovered && interactive ? 0.22 : 0;

  return (
    <group
      position={seat.position}
      rotation={[0, seat.rotationY, 0]}
      scale={hovered && interactive ? 1.07 : 1}
      onClick={(e) => {
        if (!interactive) return;
        e.stopPropagation();
        onToggleSeat(seat.id);
      }}
      onPointerOver={(e) => {
        if (!interactive) return;
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {seat.kind === 'lounger' && (
        <group>
          {/* Slatted teak frame + legs */}
          {[-0.46, 0.46].map((lz, li) => (
            <mesh key={li} position={[0, 0.06, lz]} castShadow>
              <boxGeometry args={[0.62, 0.12, 0.07]} />
              <meshStandardMaterial color="#7B4E2D" roughness={0.78} />
            </mesh>
          ))}
          {[-0.25, -0.08, 0.08, 0.25].map((sx, si) => (
            <mesh key={si} position={[sx, 0.14, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.13, 0.05, 1.28]} />
              <meshStandardMaterial color="#96613A" roughness={0.74} />
            </mesh>
          ))}
          {/* Side armrests */}
          {[-0.33, 0.33].map((ax, ai) => (
            <mesh key={ai} position={[ax, 0.24, -0.15]}>
              <boxGeometry args={[0.05, 0.04, 0.72]} />
              <meshStandardMaterial color="#7B4E2D" roughness={0.74} />
            </mesh>
          ))}
          {/* Tufted cushion */}
          <mesh position={[0, 0.2, 0.06]} castShadow>
            <boxGeometry args={[0.56, 0.07, 1.12]} />
            <meshStandardMaterial
              color={cushionColor}
              normalMap={fabricPBR.normalMap}
              roughnessMap={fabricPBR.roughnessMap}
              emissive={emissiveColor}
              emissiveIntensity={emissiveInt}
              roughness={0.9}
            />
          </mesh>
          {/* Reclined backrest + brass strut */}
          <mesh position={[0, 0.36, -0.44]} rotation={[-0.48, 0, 0]} castShadow>
            <boxGeometry args={[0.56, 0.44, 0.08]} />
            <meshStandardMaterial
              color={cushionColor}
              normalMap={fabricPBR.normalMap}
              roughnessMap={fabricPBR.roughnessMap}
              emissive={emissiveColor}
              emissiveIntensity={emissiveInt}
              roughness={0.9}
            />
          </mesh>
          {/* Rolled head bolster pillow */}
          <mesh position={[0, 0.5, -0.48]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.065, 0.065, 0.46, 12]} />
            <meshStandardMaterial color="#D95D39" roughness={0.85} />
          </mesh>
          {/* Folded towel at foot */}
          {status !== 'taken' && (
            <mesh position={[0, 0.255, 0.42]}>
              <boxGeometry args={[0.42, 0.04, 0.22]} />
              <meshStandardMaterial color="#2B7A78" roughness={0.9} />
            </mesh>
          )}
        </group>
      )}

      {seat.kind === 'armchair' && (
        <group>
          {/* Brass swivel base & column */}
          <mesh position={[0, 0.03, 0]}>
            <cylinderGeometry args={[0.26, 0.3, 0.05, 16]} />
            <meshStandardMaterial
              map={brassPBR.map}
              normalMap={brassPBR.normalMap}
              roughnessMap={brassPBR.roughnessMap}
              metalness={0.88}
              roughness={0.32}
            />
          </mesh>
          <mesh position={[0, 0.12, 0]}>
            <cylinderGeometry args={[0.055, 0.065, 0.16, 12]} />
            <meshStandardMaterial
              map={brassPBR.map}
              normalMap={brassPBR.normalMap}
              roughnessMap={brassPBR.roughnessMap}
              metalness={0.88}
              roughness={0.32}
            />
          </mesh>
          {/* Walnut seat shell */}
          <mesh position={[0, 0.21, 0]} castShadow>
            <cylinderGeometry args={[0.33, 0.3, 0.08, 16]} />
            <meshStandardMaterial color="#6F4428" roughness={0.65} />
          </mesh>
          {/* Plush seat cushion */}
          <mesh position={[0, 0.27, 0.02]} castShadow>
            <cylinderGeometry args={[0.29, 0.29, 0.09, 16]} />
            <meshStandardMaterial
              color={cushionColor}
              normalMap={fabricPBR.normalMap}
              roughnessMap={fabricPBR.roughnessMap}
              emissive={emissiveColor}
              emissiveIntensity={emissiveInt}
              roughness={0.9}
            />
          </mesh>
          {/* Curved wrap-around lounge backrest */}
          <mesh position={[0, 0.48, -0.02]} rotation={[0, Math.PI * 0.72, 0]} castShadow>
            <cylinderGeometry args={[0.33, 0.31, 0.42, 16, 1, true, 0, Math.PI * 1.15]} />
            <meshStandardMaterial
              color={cushionColor}
              normalMap={fabricPBR.normalMap}
              roughnessMap={fabricPBR.roughnessMap}
              emissive={emissiveColor}
              emissiveIntensity={emissiveInt}
              roughness={0.9}
              side={THREE.DoubleSide}
            />
          </mesh>
          {/* Walnut trim rim */}
          <mesh position={[0, 0.48, -0.02]} rotation={[0, Math.PI * 0.72, 0]}>
            <cylinderGeometry args={[0.345, 0.325, 0.4, 16, 1, true, 0, Math.PI * 1.15]} />
            <meshStandardMaterial color="#6F4428" roughness={0.65} side={THREE.BackSide} />
          </mesh>
        </group>
      )}

      {seat.kind === 'booth' && (
        <group>
          {/* Wood plinth */}
          <mesh position={[0, 0.12, 0]} castShadow>
            <boxGeometry args={[0.76, 0.24, 0.62]} />
            <meshStandardMaterial color="#7B4C2E" roughness={0.72} />
          </mesh>
          {/* Curved wooden end-cap armrest */}
          {[-0.37, 0.37].map((ax, ai) => (
            <mesh key={ai} position={[ax, 0.34, 0]}>
              <boxGeometry args={[0.05, 0.22, 0.6]} />
              <meshStandardMaterial color="#6A3F24" roughness={0.68} />
            </mesh>
          ))}
          {/* Plush bench cushion */}
          <mesh position={[0, 0.28, 0.02]} castShadow>
            <boxGeometry args={[0.68, 0.11, 0.56]} />
            <meshStandardMaterial
              color={cushionColor}
              normalMap={fabricPBR.normalMap}
              roughnessMap={fabricPBR.roughnessMap}
              emissive={emissiveColor}
              emissiveIntensity={emissiveInt}
              roughness={0.9}
            />
          </mesh>
          {/* High tufted backrest with wooden cap rail */}
          <mesh position={[0, 0.54, -0.23]} castShadow>
            <boxGeometry args={[0.72, 0.48, 0.12]} />
            <meshStandardMaterial
              color={cushionColor}
              normalMap={fabricPBR.normalMap}
              roughnessMap={fabricPBR.roughnessMap}
              emissive={emissiveColor}
              emissiveIntensity={emissiveInt}
              roughness={0.9}
            />
          </mesh>
          <mesh position={[0, 0.79, -0.23]}>
            <boxGeometry args={[0.76, 0.05, 0.14]} />
            <meshStandardMaterial color="#6A3F24" roughness={0.65} />
          </mesh>
        </group>
      )}

      {seat.kind === 'bistro' && (
        <group>
          {/* Four splayed wrought-iron legs */}
          {[
            [-0.16, -0.16],
            [0.16, -0.16],
            [-0.16, 0.16],
            [0.16, 0.16],
          ].map(([lx, lz], li) => (
            <mesh key={li} position={[lx, 0.15, lz]}>
              <cylinderGeometry args={[0.02, 0.015, 0.3, 6]} />
              <meshStandardMaterial color="#1D3549" roughness={0.55} />
            </mesh>
          ))}
          {/* Brass seat rim */}
          <mesh position={[0, 0.29, 0]}>
            <cylinderGeometry args={[0.28, 0.28, 0.04, 16]} />
            <meshStandardMaterial color="#C89E4C" metalness={0.55} roughness={0.35} />
          </mesh>
          {/* Cushion */}
          <mesh position={[0, 0.32, 0]} castShadow>
            <cylinderGeometry args={[0.25, 0.25, 0.06, 16]} />
            <meshStandardMaterial
              color={cushionColor}
              emissive={emissiveColor}
              emissiveIntensity={emissiveInt}
              roughness={0.82}
            />
          </mesh>
          {/* Curved hoop backrest */}
          <mesh position={[0, 0.52, -0.22]} rotation={[0.1, 0, 0]}>
            <torusGeometry args={[0.18, 0.022, 8, 16, Math.PI]} />
            <meshStandardMaterial color="#1D3549" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.5, -0.22]} castShadow>
            <boxGeometry args={[0.38, 0.18, 0.05]} />
            <meshStandardMaterial
              color={cushionColor}
              emissive={emissiveColor}
              emissiveIntensity={emissiveInt}
              roughness={0.82}
            />
          </mesh>
        </group>
      )}

      {seat.kind === 'cabin' && (
        <group>
          {/* Mahogany boutique hotel bed frame + tufted headboard */}
          <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.44, 0.22, 0.86]} />
            <meshStandardMaterial color="#7C4D30" roughness={0.72} />
          </mesh>
          {/* Tufted upholstered hotel headboard */}
          <mesh position={[-0.71, 0.54, 0]} castShadow>
            <boxGeometry args={[0.09, 0.68, 0.9]} />
            <meshStandardMaterial color="#6A3E24" roughness={0.7} />
          </mesh>
          <mesh position={[-0.66, 0.56, 0]}>
            <boxGeometry args={[0.05, 0.54, 0.78]} />
            <meshStandardMaterial
              color="#E8DEC9"
              normalMap={fabricPBR.normalMap}
              roughnessMap={fabricPBR.roughnessMap}
              roughness={0.88}
            />
          </mesh>
          {/* Brass headboard reading sconce */}
          <mesh position={[-0.62, 0.74, 0]}>
            <sphereGeometry args={[0.048, 8, 8]} />
            <meshStandardMaterial
              color="#FFE5A0"
              emissive="#FFB245"
              emissiveIntensity={1.1 + lanternIntensity * 1.4}
              toneMapped={false}
            />
          </mesh>
          {[
            [-0.68, -0.4],
            [0.68, -0.4],
            [-0.68, 0.4],
            [0.68, 0.4],
          ].map(([px, pz], pi) => (
            <mesh key={pi} position={[px, 0.28, pz]}>
              <cylinderGeometry args={[0.04, 0.04, 0.44, 8]} />
              <meshStandardMaterial color="#5E371F" roughness={0.7} />
            </mesh>
          ))}
          {/* Plush Hotel Mattress */}
          <mesh position={[0, 0.28, 0]} castShadow>
            <boxGeometry args={[1.34, 0.11, 0.78]} />
            <meshStandardMaterial
              color={cushionColor}
              normalMap={fabricPBR.normalMap}
              roughnessMap={fabricPBR.roughnessMap}
              emissive={emissiveColor}
              emissiveIntensity={emissiveInt}
              roughness={0.92}
            />
          </mesh>
          {/* Crisp folded hotel runner throw & double stacked pillows */}
          <mesh position={[0.38, 0.35, 0]}>
            <boxGeometry args={[0.44, 0.036, 0.76]} />
            <meshStandardMaterial color="#D95D39" roughness={0.9} />
          </mesh>
          <mesh position={[-0.48, 0.355, -0.17]}>
            <boxGeometry args={[0.25, 0.075, 0.3]} />
            <meshStandardMaterial color="#FAF3E6" roughness={0.9} />
          </mesh>
          <mesh position={[-0.48, 0.355, 0.17]}>
            <boxGeometry args={[0.25, 0.075, 0.3]} />
            <meshStandardMaterial color="#FAF3E6" roughness={0.9} />
          </mesh>
          {/* Brass bedside lamp */}
          <group position={[0.58, 0.38, -0.28]}>
            <mesh position={[0, 0, 0]}>
              <cylinderGeometry args={[0.05, 0.07, 0.14, 10]} />
              <meshStandardMaterial color="#C89E4C" metalness={0.6} roughness={0.35} />
            </mesh>
            <mesh position={[0, 0.1, 0]}>
              <cylinderGeometry args={[0.07, 0.11, 0.12, 12]} />
              <meshStandardMaterial
                color="#FFE5A0"
                emissive="#FFB245"
                emissiveIntensity={1.15 + lanternIntensity * 1.4}
                toneMapped={false}
              />
            </mesh>
          </group>
          {/* Water bottle & room-service breakfast tray */}
          <mesh position={[0.45, 0.39, 0.24]}>
            <cylinderGeometry args={[0.04, 0.045, 0.18, 10]} />
            <meshStandardMaterial color="#3B9B96" roughness={0.28} />
          </mesh>
          <CabinRoomServiceTray position={[-0.02, 0.335, 0.06]} rotationY={0.18} />
        </group>
      )}

      {/* Diorama passenger when taken */}
      {status === 'taken' && <DioramaPassenger kind={seat.kind} seed={seatSeed} />}

      {/* Inside view: compact floating pill on nearby free or chosen seats */}
      {isInside && status !== 'taken' && !isFocused && (
        <Html position={[0, 0.92, 0]} center distanceFactor={10} zIndexRange={[10, 0]}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleSeat(seat.id);
            }}
            className={`seat-3d-pill ${status === 'yours' ? 'yours' : ''}`}
          >
            {seat.code}
          </button>
        </Html>
      )}
    </group>
  );
}

export function CatamaranModel({
  viewStage,
  deckClass,
  sailingId,
  theme,
  takenSet,
  selectedSeatIds,
  focusedSeatId,
  exploreMode = 'off',
  tourCutawayClass,
  onSelectClass,
  onToggleSeat,
}: CatamaranModelProps) {
  const vesselRef = useRef<THREE.Group>(null);
  const upperDeckRef = useRef<THREE.Group>(null);
  const sunAwningRef = useRef<THREE.Group>(null);
  const cabinRoofRef = useRef<THREE.Group>(null);
  const portWallRef = useRef<THREE.Group>(null);
  const starWallRef = useRef<THREE.Group>(null);
  const radarRef = useRef<THREE.Group>(null);
  const pennantRef = useRef<THREE.Mesh>(null);
  const propLeftRef = useRef<THREE.Group>(null);
  const propRightRef = useRef<THREE.Group>(null);

  const teakPBR = useMemo(() => createTeakPBR(), []);
  const awningPBR = useMemo(() => createAwningPBR(), []);
  const hullPaintPBR = useMemo(() => createHullPaintPBR('#F4ECDC'), []);
  const hullSignPBR = useMemo(() => createHullSignPBR('MV HALCYON'), []);
  const cabinFloorPBR = useMemo(() => createCabinFloorPBR(), []);
  const brassPBR = useMemo(() => createBrassPBR(), []);
  const fabricPBR = useMemo(() => createFabricPBR(), []);
  const marblePBR = useMemo(() => createMarblePBR(), []);
  const stainlessPBR = useMemo(() => createStainlessPBR(), []);
  const deckAOMap = useMemo(() => createDeckAOMap(), []);

  const mainRailingStanchions = useMemo<[number, number, number][]>(() => {
    const pts: [number, number, number][] = [];
    for (let x = -8.9; x <= -3.9; x += 1.25) {
      pts.push([x, 1.44, -3.45], [x, 1.44, 3.45]);
    }
    for (let z = -2.3; z <= 2.3; z += 1.15) {
      pts.push([-9.0, 1.44, z]);
    }
    return pts;
  }, []);

  const mainRailingPanels = useMemo(
    () => [
      { pos: [-6.4, 1.44, -3.45] as [number, number, number], args: [5.2, 0.5, 0.03] as [number, number, number] },
      { pos: [-6.4, 1.44, 3.45] as [number, number, number], args: [5.2, 0.5, 0.03] as [number, number, number] },
      { pos: [-9.0, 1.44, 0] as [number, number, number], args: [6.9, 0.5, 0.03] as [number, number, number], rotY: Math.PI / 2 },
    ],
    []
  );

  const upperRailingStanchions = useMemo<[number, number, number][]>(() => {
    const pts: [number, number, number][] = [];
    for (let x = -7.8; x <= 0.4; x += 1.35) {
      pts.push([x, 3.52, -3.42], [x, 3.52, 3.42]);
    }
    return pts;
  }, []);

  const upperRailingPanels = useMemo(
    () => [
      { pos: [-3.7, 3.52, -3.42] as [number, number, number], args: [8.4, 0.5, 0.03] as [number, number, number] },
      { pos: [-3.7, 3.52, 3.42] as [number, number, number], args: [8.4, 0.5, 0.03] as [number, number, number] },
    ],
    []
  );

  // Memoized sculpted procedural geometries
  const hullGeo = useMemo(() => createHullPlanGeometry(19.0, 1.72, 1.08), []);
  const hullBootGeo = useMemo(() => createHullPlanGeometry(19.2, 1.8, 0.3), []);
  const hullRailGeo = useMemo(() => createHullPlanGeometry(19.1, 1.84, 0.12), []);
  const mainDeckGeo = useMemo(() => createDeckPlatformGeometry(18.2, 7.3, 0.28), []);
  const bridgeGeo = useMemo(() => createStreamlinedBridgeGeometry(5.3), []);
  const valanceGeo = useMemo(() => createScallopedValanceGeometry(7.4, 11), []);
  const clocheGeo = useMemo(() => createClocheGeometry(), []);
  const cablePortGeo = useMemo(
    () => createCatenaryCableGeometry([-6.8, 5.05, -2.5], [0.2, 5.05, -2.5], 0.22),
    []
  );
  const cableStarGeo = useMemo(
    () => createCatenaryCableGeometry([-6.8, 5.05, 2.5], [0.2, 5.05, 2.5], 0.22),
    []
  );

  const isCutaway = exploreMode === 'off' && (viewStage === 'open' || viewStage === 'form');
  const isInside = exploreMode === 'off' && viewStage === 'inside';
  const inspectingMainDeck =
    (isCutaway && (deckClass === 'SKY' || deckClass === 'MAIN' || deckClass === 'CAFE')) ||
    (exploreMode === 'tour' && tourCutawayClass === 'MAIN');
  const inspectingSunDeck = isCutaway && deckClass === 'SUN';
  const inspectingCabins =
    (isCutaway && deckClass === 'CABIN') ||
    (exploreMode === 'tour' && tourCutawayClass === 'CABIN');

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const rate = Math.min(1, delta * 4.5);

    if (vesselRef.current) {
      const motionScale = isCutaway ? 0.08 : isInside ? 0.35 : 1;
      const targetY = Math.sin(t * 1.45) * 0.07 * motionScale;
      const targetRoll = Math.sin(t * 1.15) * 0.012 * motionScale;
      const targetPitch = Math.cos(t * 1.35) * 0.008 * motionScale;

      vesselRef.current.position.y = THREE.MathUtils.lerp(
        vesselRef.current.position.y,
        targetY,
        rate
      );
      vesselRef.current.rotation.x = THREE.MathUtils.lerp(
        vesselRef.current.rotation.x,
        targetRoll,
        rate
      );
      vesselRef.current.rotation.z = THREE.MathUtils.lerp(
        vesselRef.current.rotation.z,
        targetPitch,
        rate
      );
    }

    if (radarRef.current) {
      radarRef.current.rotation.y = t * 2.2;
    }

    if (pennantRef.current) {
      pennantRef.current.rotation.y = Math.sin(t * 6.5) * 0.16;
    }

    if (propLeftRef.current && propRightRef.current) {
      propLeftRef.current.rotation.x = t * 14;
      propRightRef.current.rotation.x = -t * 14;
    }

    if (upperDeckRef.current) {
      const targetLift = inspectingMainDeck ? 6.8 : 0;
      upperDeckRef.current.position.y = THREE.MathUtils.lerp(
        upperDeckRef.current.position.y,
        targetLift,
        rate
      );
      upperDeckRef.current.visible = upperDeckRef.current.position.y < 6.2;
    }

    if (sunAwningRef.current) {
      const targetY = inspectingSunDeck ? 4.2 : 0;
      const targetTilt = inspectingSunDeck ? 0.25 : 0;
      sunAwningRef.current.position.y = THREE.MathUtils.lerp(
        sunAwningRef.current.position.y,
        targetY,
        rate
      );
      sunAwningRef.current.rotation.x = THREE.MathUtils.lerp(
        sunAwningRef.current.rotation.x,
        targetTilt,
        rate
      );
      sunAwningRef.current.visible = sunAwningRef.current.position.y < 3.7;
    }

    if (cabinRoofRef.current) {
      const targetY = inspectingCabins ? 4.0 : 0;
      cabinRoofRef.current.position.y = THREE.MathUtils.lerp(
        cabinRoofRef.current.position.y,
        targetY,
        rate
      );
      cabinRoofRef.current.visible = cabinRoofRef.current.position.y < 3.5;
    }

    const foldOpen =
      (isCutaway && deckClass === 'MAIN') ||
      (exploreMode === 'tour' && tourCutawayClass === 'MAIN');
    if (portWallRef.current && starWallRef.current) {
      const targetRot = foldOpen ? 1.35 : 0;
      portWallRef.current.rotation.x = THREE.MathUtils.lerp(
        portWallRef.current.rotation.x,
        -targetRot,
        rate
      );
      starWallRef.current.rotation.x = THREE.MathUtils.lerp(
        starWallRef.current.rotation.x,
        targetRot,
        rate
      );
    }
  });

  const selectedSet = useMemo(() => new Set(selectedSeatIds), [selectedSeatIds]);

  const deckAvailability = useMemo(() => {
    return DECK_CLASSES.map((dc) => ({
      meta: dc,
      freeCount: getFreeSeats(dc.id, sailingId).length,
    }));
  }, [sailingId]);

  const lanternGlow = theme.lanternIntensity;

  return (
    <group ref={vesselRef}>
      {/* ==================== SCULPTED TWIN CATAMARAN HULLS ==================== */}
      {[-2.65, 2.65].map((zOffset, idx) => (
        <group key={idx} position={[0, 0.36, zOffset]}>
          {/* Tapered curved naval hull */}
          <mesh geometry={hullGeo} castShadow receiveShadow>
            <meshPhysicalMaterial
              map={hullPaintPBR.map}
              normalMap={hullPaintPBR.normalMap}
              roughnessMap={hullPaintPBR.roughnessMap}
              roughness={0.48}
              clearcoat={0.35}
              clearcoatRoughness={0.35}
            />
          </mesh>
          {/* Terracotta waterline boot stripe */}
          <mesh geometry={hullBootGeo} position={[0, -0.32, 0]}>
            <meshPhysicalMaterial
              color="#D95D39"
              normalMap={hullPaintPBR.normalMap}
              roughnessMap={hullPaintPBR.roughnessMap}
              roughness={0.45}
              clearcoat={0.28}
            />
          </mesh>
          {/* Navy rub rail */}
          <mesh geometry={hullRailGeo} position={[0, 0.45, 0]}>
            <meshStandardMaterial
              color="#1D3549"
              normalMap={hullPaintPBR.normalMap}
              roughness={0.5}
            />
          </mesh>
          {/* Recessed brass hull portholes */}
          {[-4.5, -1.8, 4.6].map((hx, hi) => (
            <group key={hi} position={[hx, 0.14, zOffset > 0 ? 0.9 : -0.9]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.17, 0.17, 0.08, 14]} />
                <meshStandardMaterial
                  map={brassPBR.map}
                  normalMap={brassPBR.normalMap}
                  roughnessMap={brassPBR.roughnessMap}
                  metalness={0.88}
                  roughness={0.3}
                />
              </mesh>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.11, 0.11, 0.1, 14]} />
                <meshStandardMaterial
                  color={theme.isDark ? '#FFE29C' : '#355A72'}
                  emissive={theme.isDark ? '#FFB84D' : '#000000'}
                  emissiveIntensity={lanternGlow * 1.15}
                  toneMapped={false}
                />
              </mesh>
            </group>
          ))}
          {/* Painted Hull Nameplate Sign */}
          <mesh
            position={[1.3, 0.12, zOffset > 0 ? 0.98 : -0.98]}
            rotation={[0, zOffset > 0 ? 0 : Math.PI, 0]}
          >
            <planeGeometry args={[5.2, 0.68]} />
            <meshStandardMaterial
              map={hullSignPBR.map}
              normalMap={hullSignPBR.normalMap}
              roughnessMap={hullSignPBR.roughnessMap}
              roughness={0.62}
            />
          </mesh>

          {/* Stern rudder blade & spinning 3-blade brass propeller */}
          <mesh position={[-9.35, -0.22, 0]}>
            <boxGeometry args={[0.42, 0.56, 0.08]} />
            <meshStandardMaterial color="#D95D39" roughness={0.6} />
          </mesh>
          <group
            ref={idx === 0 ? propLeftRef : propRightRef}
            position={[-9.65, -0.32, 0]}
          >
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.08, 0.08, 0.18, 10]} />
              <meshStandardMaterial
                map={brassPBR.map}
                normalMap={brassPBR.normalMap}
                roughnessMap={brassPBR.roughnessMap}
                metalness={0.9}
                roughness={0.26}
              />
            </mesh>
            {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((ang, bi) => (
              <mesh key={bi} rotation={[ang, 0, 0]} position={[0, 0, 0]}>
                <boxGeometry args={[0.04, 0.34, 0.12]} />
                <meshStandardMaterial
                  map={brassPBR.map}
                  normalMap={brassPBR.normalMap}
                  roughnessMap={brassPBR.roughnessMap}
                  metalness={0.9}
                  roughness={0.26}
                />
              </mesh>
            ))}
          </group>

          {/* Bow wave V-foam */}
          <mesh
            position={[9.6, -0.24, zOffset > 0 ? 0.55 : -0.55]}
            rotation={[-Math.PI / 2, 0, zOffset > 0 ? -0.38 : 0.38]}
          >
            <planeGeometry args={[2.6, 0.38]} />
            <meshBasicMaterial color={theme.foamColor} transparent opacity={0.62} />
          </mesh>
        </group>
      ))}

      {/* Tapered Cross-Bridge Structure & Foredeck Apron */}
      <mesh geometry={mainDeckGeo} position={[0.2, 0.92, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#1D3549" roughness={0.65} />
      </mesh>

      {/* ==================== MAIN DECK (y = 1.12) ==================== */}
      {/* Aft Bistro Teak Floor with AO */}
      <mesh position={[-6.4, 1.1, 0]} receiveShadow>
        <boxGeometry args={[5.4, 0.14, 7.2]} />
        <meshStandardMaterial
          map={teakPBR.map}
          normalMap={teakPBR.normalMap}
          roughnessMap={teakPBR.roughnessMap}
          aoMap={deckAOMap}
          aoMapIntensity={0.45}
          roughness={0.82}
        />
      </mesh>
      {/* Saloon & Sky Bow Tiled Floor with AO */}
      <mesh position={[2.4, 1.1, 0]} receiveShadow>
        <boxGeometry args={[12.4, 0.14, 7.0]} />
        <meshStandardMaterial
          map={cabinFloorPBR.map}
          normalMap={cabinFloorPBR.normalMap}
          roughnessMap={cabinFloorPBR.roughnessMap}
          aoMap={deckAOMap}
          aoMapIntensity={0.4}
          roughness={0.62}
        />
      </mesh>
      {/* Foredeck Teak Apron */}
      <mesh geometry={mainDeckGeo} position={[0.2, 1.07, 0]} scale={[0.98, 0.25, 0.96]} receiveShadow>
        <meshStandardMaterial
          map={teakPBR.map}
          normalMap={teakPBR.normalMap}
          roughnessMap={teakPBR.roughnessMap}
          roughness={0.82}
        />
      </mesh>

      {/* Bow Anchor Windlass, Brass Anchor & Coiled Mooring Ropes */}
      <group position={[9.4, 1.16, 0]}>
        {/* Brass windlass capstan */}
        <mesh position={[0.4, 0.22, 0]} castShadow>
          <cylinderGeometry args={[0.22, 0.28, 0.4, 14]} />
          <meshStandardMaterial color="#C89E4C" metalness={0.65} roughness={0.32} />
        </mesh>
        {/* Twin cast iron bollards & coiled hemp ropes */}
        {[-1.4, 1.4].map((bz, bi) => (
          <group key={bi} position={[-0.2, 0, bz]}>
            <mesh position={[0, 0.16, 0]}>
              <cylinderGeometry args={[0.09, 0.12, 0.32, 10]} />
              <meshStandardMaterial color="#1D3549" roughness={0.55} />
            </mesh>
            <mesh position={[0, 0.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.22, 0.045, 8, 18]} />
              <meshStandardMaterial color="#D6BE96" roughness={0.92} />
            </mesh>
          </group>
        ))}
        {/* Hanging brass anchor on starboard bow */}
        <group position={[0.6, -0.35, 2.2]} rotation={[0, 0, 0.2]}>
          <mesh>
            <cylinderGeometry args={[0.04, 0.04, 0.72, 8]} />
            <meshStandardMaterial color="#C89E4C" metalness={0.65} roughness={0.35} />
          </mesh>
          <mesh position={[0, -0.25, 0]} rotation={[0, 0, Math.PI]}>
            <torusGeometry args={[0.24, 0.04, 8, 14, Math.PI]} />
            <meshStandardMaterial color="#C89E4C" metalness={0.65} roughness={0.35} />
          </mesh>
        </group>
      </group>

      {/* Main Deck Aft & Stern Tempered Glass Railings + Stainless Stanchions + Lifebuoys */}
      <GlassDeckRailings
        positions={mainRailingStanchions}
        stainlessPBR={stainlessPBR}
        panels={mainRailingPanels}
      />
      {[-2.4, 2.4].map((lz, i) => (
        <group key={i} position={[-9.06, 1.48, lz]} rotation={[0, Math.PI / 2, 0]}>
          <mesh>
            <torusGeometry args={[0.28, 0.075, 12, 22]} />
            <meshStandardMaterial color="#E6643C" roughness={0.58} />
          </mesh>
          {[0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2].map((a, bi) => (
            <mesh key={bi} rotation={[0, 0, a]} position={[Math.cos(a) * 0.28, Math.sin(a) * 0.28, 0]}>
              <boxGeometry args={[0.14, 0.14, 0.16]} />
              <meshStandardMaterial color="#FAF4E8" roughness={0.7} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Aft Bistro Espresso Galley Counter + Berry Cake Cloche + Pastry Tray + Round Tables */}
      <group position={[-4.55, 1.18, 0]}>
        <mesh position={[0, 0.48, 0]} castShadow>
          <boxGeometry args={[0.88, 0.96, 2.35]} />
          <meshStandardMaterial color="#7C4D30" roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.98, 0]}>
          <boxGeometry args={[1.0, 0.08, 2.48]} />
          <meshStandardMaterial color="#F6EEDF" roughness={0.45} />
        </mesh>
        {/* Brass espresso boiler + steam wand + waiting espresso cups */}
        <mesh position={[0, 1.24, -0.58]}>
          <boxGeometry args={[0.42, 0.42, 0.56]} />
          <meshStandardMaterial color="#D1A64E" metalness={0.7} roughness={0.28} />
        </mesh>
        <mesh position={[-0.22, 1.18, -0.58]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.04, 0.04, 0.16, 8]} />
          <meshStandardMaterial color="#1D3549" roughness={0.5} />
        </mesh>
        <EspressoCup position={[-0.28, 1.02, -0.22]} cupColor="#FAF3E6" />
        <EspressoCup position={[-0.28, 1.02, -0.05]} cupColor="#D95D39" />

        {/* Woven Pastry Basket with croissants & donuts */}
        <CaféPastryTray position={[0.08, 1.02, 0.18]} />

        {/* Glass Pastry Cloche over sculpted Berry Cake Display */}
        <BerryCakeDisplay position={[-0.12, 1.02, 0.78]} />
        <mesh position={[-0.12, 1.07, 0.78]} geometry={clocheGeo}>
          <meshPhysicalMaterial color="#D9EFF5" transparent opacity={0.36} roughness={0.08} />
        </mesh>
      </group>
      {[
        { x: -5.4, z: -2.05 },
        { x: -7.2, z: -2.05 },
        { x: -5.4, z: 2.05 },
        { x: -7.2, z: 2.05 },
      ].map((t, i) => (
        <group key={i} position={[t.x, 1.18, t.z]}>
          <mesh position={[0, 0.34, 0]}>
            <cylinderGeometry args={[0.06, 0.2, 0.66, 12]} />
            <meshStandardMaterial color="#1D3549" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.68, 0]} castShadow>
            <cylinderGeometry args={[0.46, 0.46, 0.05, 18]} />
            <meshStandardMaterial color="#F5EDE0" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.67, 0]}>
            <cylinderGeometry args={[0.475, 0.475, 0.03, 18]} />
            <meshStandardMaterial color="#C89E4C" metalness={0.6} roughness={0.35} />
          </mesh>
          {/* Real geometric 3D bistro food & drinks */}
          <BistroSnackBoard position={[-0.08, 0.705, 0.02]} rotationY={i * 0.6} />
          <EspressoCup position={[0.18, 0.705, 0.14]} cupColor={i % 2 === 0 ? '#D95D39' : '#2B7A78'} />
          <CitrusDrinkGlass
            position={[0.16, 0.705, -0.15]}
            liquidColor={i % 2 === 0 ? '#F49D37' : '#E85D4A'}
          />
        </group>
      ))}

      {/* Main Saloon Foldable Side Window Walls (hollow frames aligned with booth bays) */}
      <group ref={portWallRef} position={[0.1, 1.18, -3.45]}>
        <mesh position={[0, 0.38, 0]} castShadow>
          <boxGeometry args={[7.8, 0.76, 0.12]} />
          <meshStandardMaterial color="#F4ECDC" roughness={0.68} />
        </mesh>
        <mesh position={[0, 1.72, 0]} castShadow>
          <boxGeometry args={[7.8, 0.24, 0.12]} />
          <meshStandardMaterial color="#F4ECDC" roughness={0.68} />
        </mesh>
        {[-3.8, -2.0, 0, 2.0, 3.8].map((px, pi) => (
          <mesh key={pi} position={[px, 1.18, 0]} castShadow>
            <boxGeometry args={[0.26, 0.88, 0.14]} />
            <meshStandardMaterial color="#9E673E" roughness={0.7} />
          </mesh>
        ))}
        {[-2.9, -1.0, 1.0, 2.9].map((wx, wi) => (
          <group key={wi} position={[wx, 1.18, 0]}>
            <mesh>
              <boxGeometry args={[1.65, 0.84, 0.04]} />
              <meshStandardMaterial
                color={theme.isDark ? '#FFE29C' : '#A9DCE8'}
                emissive={theme.isDark ? '#FFB84D' : '#000000'}
                emissiveIntensity={lanternGlow * 0.22}
                transparent
                opacity={0.22}
                roughness={0.1}
              />
            </mesh>
            {/* Brass sill trim */}
            <mesh position={[0, -0.41, 0]}>
              <boxGeometry args={[1.68, 0.05, 0.14]} />
              <meshStandardMaterial color="#C89E4C" metalness={0.55} roughness={0.35} />
            </mesh>
          </group>
        ))}
      </group>

      <group ref={starWallRef} position={[0.1, 1.18, 3.45]}>
        <mesh position={[0, 0.38, 0]} castShadow>
          <boxGeometry args={[7.8, 0.76, 0.12]} />
          <meshStandardMaterial color="#F4ECDC" roughness={0.68} />
        </mesh>
        <mesh position={[0, 1.72, 0]} castShadow>
          <boxGeometry args={[7.8, 0.24, 0.12]} />
          <meshStandardMaterial color="#F4ECDC" roughness={0.68} />
        </mesh>
        {[-3.8, -2.0, 0, 2.0, 3.8].map((px, pi) => (
          <mesh key={pi} position={[px, 1.18, 0]} castShadow>
            <boxGeometry args={[0.26, 0.88, 0.14]} />
            <meshStandardMaterial color="#9E673E" roughness={0.7} />
          </mesh>
        ))}
        {[-2.9, -1.0, 1.0, 2.9].map((wx, wi) => (
          <group key={wi} position={[wx, 1.18, 0]}>
            <mesh>
              <boxGeometry args={[1.65, 0.84, 0.04]} />
              <meshStandardMaterial
                color={theme.isDark ? '#FFE29C' : '#A9DCE8'}
                emissive={theme.isDark ? '#FFB84D' : '#000000'}
                emissiveIntensity={lanternGlow * 0.22}
                transparent
                opacity={0.22}
                roughness={0.1}
              />
            </mesh>
            <mesh position={[0, -0.41, 0]}>
              <boxGeometry args={[1.68, 0.05, 0.14]} />
              <meshStandardMaterial color="#C89E4C" metalness={0.55} roughness={0.35} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Saloon Luxury Dining Tables + Linen Mats + Wine Glasses + Brass Lamps */}
      {[-3.0, -1.0, 1.0, 3.0].map((bx, i) => (
        <group key={i}>
          {[-1.9, 1.9].map((tz, ti) => (
            <group key={ti} position={[bx, 1.56, tz]}>
              <mesh castShadow>
                <boxGeometry args={[0.46, 0.06, 0.74]} />
                <meshStandardMaterial
                  map={marblePBR.map}
                  normalMap={marblePBR.normalMap}
                  roughness={0.26}
                />
              </mesh>
              <mesh position={[0, -0.18, 0]}>
                <cylinderGeometry args={[0.04, 0.08, 0.34, 8]} />
                <meshStandardMaterial map={stainlessPBR.map} metalness={0.9} roughness={0.2} />
              </mesh>
              {/* Porcelain dinner plates & crystal wine glasses */}
              {[-0.22, 0.22].map((pz, pi) => (
                <group key={pi} position={[0, 0.036, pz]}>
                  <mesh>
                    <cylinderGeometry args={[0.095, 0.075, 0.012, 14]} />
                    <meshStandardMaterial color="#FAF7F0" roughness={0.28} />
                  </mesh>
                  <mesh position={[0.12, 0.055, 0]}>
                    <cylinderGeometry args={[0.024, 0.012, 0.07, 10]} />
                    <meshPhysicalMaterial color="#EAF7FA" transparent opacity={0.5} roughness={0.06} />
                  </mesh>
                </group>
              ))}
              {/* Small brass lamp & saloon coffee/pastry service */}
              <mesh position={[0, 0.11, 0]}>
                <cylinderGeometry args={[0.055, 0.085, 0.12, 10]} />
                <meshStandardMaterial
                  color="#FFE29A"
                  emissive="#FFB245"
                  emissiveIntensity={1.05 + lanternGlow * 1.5}
                  toneMapped={false}
                />
              </mesh>
              {i % 2 === 0 && (
                <EspressoCup position={[0, 0.032, 0.08]} cupColor="#FAF3E6" withSteam={false} />
              )}
              {i % 2 === 1 && (
                <CitrusDrinkGlass position={[0, 0.032, -0.08]} liquidColor="#F49D37" />
              )}
            </group>
          ))}
        </group>
      ))}

      {/* Forward Main Saloon 5-Star Marble Cocktail Bar */}
      <MainSaloonBar marblePBR={marblePBR} brassPBR={brassPBR} lanternIntensity={lanternGlow} />

      {/* Sky Bow Conservatory Framing, Potted Olive/Palm Planters & Panoramic Glass */}
      <LuxuryDeckPlanter position={[8.35, 1.18, -2.65]} />
      <LuxuryDeckPlanter position={[8.35, 1.18, 2.65]} />
      <group position={[6.4, 1.18, 0]}>
        {[-3.15, 3.15].map((z, i) => (
          <group key={i} position={[0, 0.92, z]}>
            <mesh>
              <boxGeometry args={[4.2, 1.8, 0.06]} />
              <meshStandardMaterial
                color={theme.isDark ? '#FFE19C' : '#9AD0DE'}
                emissive={theme.isDark ? '#FFB84D' : '#000000'}
                emissiveIntensity={lanternGlow * 0.35}
                transparent
                opacity={theme.isDark ? 0.45 : 0.24}
                roughness={0.12}
              />
            </mesh>
            {[-1.9, 0, 1.9].map((mx, mi) => (
              <mesh key={mi} position={[mx, 0, 0]}>
                <boxGeometry args={[0.09, 1.82, 0.1]} />
                <meshStandardMaterial color="#C89E4C" metalness={0.55} roughness={0.35} />
              </mesh>
            ))}
          </group>
        ))}
        <mesh position={[2.2, 0.92, 0]}>
          <boxGeometry args={[0.06, 1.8, 5.6]} />
          <meshStandardMaterial color="#9AD0DE" transparent opacity={0.22} roughness={0.12} />
        </mesh>
      </group>

      {/* Main Deck Interior Warm Lanterns */}
      {[-2.2, 1.2, 5.8].map((lx, i) => (
        <pointLight
          key={i}
          position={[lx, 2.75, 0]}
          color="#FFCB77"
          intensity={lanternGlow * 1.4}
          distance={7}
        />
      ))}

      {/* Main Deck Animated Crew & Strolling Passengers */}
      <MainDeckAnimatedPeople />

      {/* Main Deck Seats (SKY, MAIN, CAFE) */}
      {ALL_SEATS.filter((s) => s.deckLevel === 'main').map((seat) => {
        const status = selectedSet.has(seat.id)
          ? 'yours'
          : takenSet.has(seat.id)
            ? 'taken'
            : 'free';
        return (
          <SeatMesh
            key={seat.id}
            seat={seat}
            status={status}
            isCutaway={isCutaway && seat.deckClass === deckClass}
            isInside={isInside && seat.deckClass === deckClass}
            isFocused={focusedSeatId === seat.id}
            lanternIntensity={lanternGlow}
            fabricPBR={fabricPBR}
            brassPBR={brassPBR}
            onToggleSeat={onToggleSeat}
          />
        );
      })}

      {/* ==================== UPPER DECK ASSEMBLY ==================== */}
      <group ref={upperDeckRef}>
        {/* Upper Deck Floor Platform with AO */}
        <mesh position={[-0.2, 3.16, 0]} castShadow receiveShadow>
          <boxGeometry args={[17.0, 0.16, 7.0]} />
          <meshStandardMaterial
            map={teakPBR.map}
            normalMap={teakPBR.normalMap}
            roughnessMap={teakPBR.roughnessMap}
            aoMap={deckAOMap}
            aoMapIntensity={0.45}
            roughness={0.82}
          />
        </mesh>

        {/* Sun Deck Heated Mosaic Plunge Pool / Spa & Corner Planters */}
        <SunDeckPool
          marblePBR={marblePBR}
          stainlessPBR={stainlessPBR}
          lanternIntensity={lanternGlow}
        />
        <LuxuryDeckPlanter position={[-7.65, 3.24, -2.75]} />
        <LuxuryDeckPlanter position={[-7.65, 3.24, 2.75]} />

        {/* Exterior Aft Companionway Staircase with Stainless Handrails */}
        <group position={[-8.6, 2.15, 0]}>
          {[0, 1, 2, 3, 4, 5].map((step) => (
            <mesh key={step} position={[step * 0.22 - 0.55, step * 0.32 - 0.85, 0]} castShadow>
              <boxGeometry args={[0.24, 0.08, 1.05]} />
              <meshStandardMaterial color="#9E673E" roughness={0.75} />
            </mesh>
          ))}
          {[-0.54, 0.54].map((hz, hi) => (
            <mesh key={hi} position={[0.04, 0.2, hz]} rotation={[0, 0, 0.92]}>
              <cylinderGeometry args={[0.03, 0.03, 2.05, 8]} />
              <meshStandardMaterial map={stainlessPBR.map} metalness={0.92} roughness={0.2} />
            </mesh>
          ))}
        </group>

        {/* Upper Sun Deck Tempered Glass Railings & Stainless Stanchions */}
        <GlassDeckRailings
          positions={upperRailingStanchions}
          stainlessPBR={stainlessPBR}
          panels={upperRailingPanels}
        />

        {/* Striped Canvas Awning with Scalloped Valance & Catenary Festoon Lights */}
        <group ref={sunAwningRef}>
          {[-6.5, -2.5, 0.1].map((px, i) => (
            <group key={i}>
              <mesh position={[px, 4.18, -3.15]}>
                <cylinderGeometry args={[0.045, 0.045, 2.0, 10]} />
                <meshStandardMaterial color="#C89E4C" metalness={0.6} roughness={0.35} />
              </mesh>
              <mesh position={[px, 4.18, 3.15]}>
                <cylinderGeometry args={[0.045, 0.045, 2.0, 10]} />
                <meshStandardMaterial color="#C89E4C" metalness={0.6} roughness={0.35} />
              </mesh>
            </group>
          ))}
          <mesh position={[-3.3, 5.2, 0]} castShadow>
            <boxGeometry args={[7.4, 0.08, 6.6]} />
            <meshStandardMaterial
              map={awningPBR.map}
              normalMap={awningPBR.normalMap}
              roughnessMap={awningPBR.roughnessMap}
              roughness={0.94}
            />
          </mesh>
          {/* Scalloped vintage fringe valance on both eaves */}
          <mesh geometry={valanceGeo} position={[-3.3, 4.96, -3.3]}>
            <meshStandardMaterial color="#D95D39" roughness={0.88} />
          </mesh>
          <mesh geometry={valanceGeo} position={[-3.3, 4.96, 3.3]}>
            <meshStandardMaterial color="#D95D39" roughness={0.88} />
          </mesh>
          {/* Catenary string-light cables + filament bulbs */}
          <mesh geometry={cablePortGeo}>
            <meshStandardMaterial color="#1D3549" roughness={0.8} />
          </mesh>
          <mesh geometry={cableStarGeo}>
            <meshStandardMaterial color="#1D3549" roughness={0.8} />
          </mesh>
          {[-5.6, -4.4, -3.2, -2.0, -0.8].map((bx, i) => (
            <group key={i}>
              <mesh position={[bx, 4.92, -2.5]}>
                <sphereGeometry args={[0.08, 10, 10]} />
                <meshStandardMaterial
                  color="#FFE599"
                  emissive="#FFB74D"
                  emissiveIntensity={0.8 + lanternGlow * 1.85}
                  toneMapped={false}
                />
              </mesh>
              <mesh position={[bx, 4.92, 2.5]}>
                <sphereGeometry args={[0.08, 10, 10]} />
                <meshStandardMaterial
                  color="#FFE599"
                  emissive="#FFB74D"
                  emissiveIntensity={0.8 + lanternGlow * 1.85}
                  toneMapped={false}
                />
              </mesh>
            </group>
          ))}
        </group>

        {/* Sea-View Cabins Wood-Paneled Walls & Corridor (hollow windows for sea view) */}
        <group position={[3.8, 3.24, 0]}>
          {[-3.25, 3.25].map((z, sideIdx) => (
            <group key={sideIdx} position={[0, 0, z]}>
              <mesh position={[0, 0.38, 0]} castShadow>
                <boxGeometry args={[6.1, 0.76, 0.14]} />
                <meshStandardMaterial color="#F4ECDC" roughness={0.68} />
              </mesh>
              <mesh position={[0, 1.72, 0]} castShadow>
                <boxGeometry args={[6.1, 0.24, 0.14]} />
                <meshStandardMaterial color="#F4ECDC" roughness={0.68} />
              </mesh>
              {[-2.95, -1.0, 1.0, 2.95].map((px, pIdx) => (
                <mesh key={pIdx} position={[px, 1.18, 0]} castShadow>
                  <boxGeometry args={[0.28, 0.88, 0.15]} />
                  <meshStandardMaterial color="#9E673E" roughness={0.72} />
                </mesh>
              ))}
              {[-2.0, 0, 2.0].map((px, pIdx) => (
                <group key={pIdx} position={[px, 1.18, 0]}>
                  <mesh>
                    <boxGeometry args={[1.65, 0.82, 0.04]} />
                    <meshStandardMaterial
                      color={theme.isDark ? '#FFE29C' : '#A9DCE8'}
                      emissive={theme.isDark ? '#FFB84D' : '#000000'}
                      emissiveIntensity={lanternGlow * 0.22}
                      transparent
                      opacity={0.22}
                    />
                  </mesh>
                  <mesh position={[0, -0.41, z > 0 ? 0.05 : -0.05]}>
                    <boxGeometry args={[1.68, 0.06, 0.08]} />
                    <meshStandardMaterial color="#C89E4C" metalness={0.6} roughness={0.35} />
                  </mesh>
                </group>
              ))}
            </group>
          ))}

          {/* Hotel corridor runner carpet */}
          <mesh position={[0, 0.014, 0]} receiveShadow>
            <boxGeometry args={[5.9, 0.018, 1.16]} />
            <meshStandardMaterial
              color="#1D3549"
              normalMap={fabricPBR.normalMap}
              roughness={0.94}
            />
          </mesh>
          <mesh position={[0, 0.024, 0]} receiveShadow>
            <boxGeometry args={[5.7, 0.008, 0.88]} />
            <meshStandardMaterial
              color="#D95D39"
              normalMap={fabricPBR.normalMap}
              roughness={0.92}
            />
          </mesh>

          {/* Interior wood partitions separating the 6 cabins */}
          {[-2.95, -1.0, 1.0, 2.95].map((px, i) => (
            <group key={i}>
              <mesh position={[px, 0.88, -2.05]} castShadow>
                <boxGeometry args={[0.1, 1.72, 2.3]} />
                <meshStandardMaterial color="#9E673E" roughness={0.75} />
              </mesh>
              <mesh position={[px, 0.88, 2.05]} castShadow>
                <boxGeometry args={[0.1, 1.72, 2.3]} />
                <meshStandardMaterial color="#9E673E" roughness={0.75} />
              </mesh>
            </group>
          ))}
        </group>

        {/* 5-Star VIP Maritime Hotel Suites for All 6 Staterooms */}
        {[1.8, 3.8, 5.8].map((cx) => (
          <group key={cx}>
            <HotelSuiteRoom
              centerX={cx}
              side="port"
              lanternIntensity={lanternGlow}
              fabricNormalMap={fabricPBR.normalMap}
              marblePBR={marblePBR}
              stainlessPBR={stainlessPBR}
              teakPBR={teakPBR}
            />
            <HotelSuiteRoom
              centerX={cx}
              side="starboard"
              lanternIntensity={lanternGlow}
              fabricNormalMap={fabricPBR.normalMap}
              marblePBR={marblePBR}
              stainlessPBR={stainlessPBR}
              teakPBR={teakPBR}
            />
          </group>
        ))}

        {/* Cabin Roof, Rescue Liferaft Canisters & Streamlined Captain's Wheelhouse */}
        <group ref={cabinRoofRef}>
          <mesh position={[3.8, 5.15, 0]} castShadow>
            <boxGeometry args={[6.3, 0.16, 6.7]} />
            <meshStandardMaterial color="#F4ECDC" roughness={0.7} />
          </mesh>

          {/* Twin white rescue liferaft canisters on roof cradles */}
          {[-2.8, 2.8].map((rz, ri) => (
            <group key={ri} position={[1.8, 5.45, rz]}>
              <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
                <capsuleGeometry args={[0.24, 0.65, 6, 12]} />
                <meshStandardMaterial color="#FAF4E8" roughness={0.5} />
              </mesh>
              <mesh>
                <boxGeometry args={[0.55, 0.52, 0.06]} />
                <meshStandardMaterial color="#D95D39" roughness={0.65} />
              </mesh>
            </group>
          ))}

          {/* Streamlined Raked Captain's Wheelhouse */}
          <group position={[7.7, 3.24, 0]}>
            <mesh geometry={bridgeGeo} castShadow>
              <meshPhysicalMaterial
                map={hullPaintPBR.map}
                normalMap={hullPaintPBR.normalMap}
                roughnessMap={hullPaintPBR.roughnessMap}
                roughness={0.48}
                clearcoat={0.28}
              />
            </mesh>
            {/* Terracotta visor roof cap */}
            <mesh position={[0.04, 2.08, 0]} castShadow>
              <boxGeometry args={[2.55, 0.14, 5.65]} />
              <meshStandardMaterial color="#D95D39" roughness={0.62} />
            </mesh>
            {/* Raked panoramic windshield */}
            <mesh position={[1.08, 1.15, 0]} rotation={[0, 0, 0.22]}>
              <boxGeometry args={[0.08, 0.85, 4.7]} />
              <meshStandardMaterial color="#1D3549" roughness={0.18} metalness={0.35} />
            </mesh>
            {/* Dual brass air horns */}
            {[-1.2, 1.2].map((hz, hi) => (
              <mesh key={hi} position={[0.45, 2.26, hz]} rotation={[0, 0, Math.PI / 2]}>
                <coneGeometry args={[0.1, 0.36, 10]} />
                <meshStandardMaterial color="#C89E4C" metalness={0.75} roughness={0.28} />
              </mesh>
            ))}
            {/* Mast, spinning radar scanner & fluttering signal pennant */}
            <mesh position={[-0.2, 3.1, 0]}>
              <cylinderGeometry args={[0.06, 0.1, 2.3, 10]} />
              <meshStandardMaterial color="#F4ECDC" roughness={0.55} />
            </mesh>
            <group ref={radarRef} position={[-0.2, 3.55, 0]}>
              <mesh>
                <boxGeometry args={[0.14, 0.1, 1.35]} />
                <meshStandardMaterial color="#FAF4E8" roughness={0.45} />
              </mesh>
            </group>
            <mesh ref={pennantRef} position={[-0.55, 3.9, 0]}>
              <boxGeometry args={[0.7, 0.34, 0.04]} />
              <meshStandardMaterial color="#D95D39" roughness={0.8} />
            </mesh>
            <mesh position={[-0.2, 4.28, 0]}>
              <sphereGeometry args={[0.14, 12, 12]} />
              <meshStandardMaterial
                color="#FFE599"
                emissive="#FFB74D"
                emissiveIntensity={1.9 + lanternGlow * 1.8}
                toneMapped={false}
              />
            </mesh>
          </group>
        </group>

        {/* Bow navigation lights */}
        <mesh position={[8.6, 3.55, -3.2]}>
          <sphereGeometry args={[0.13, 10, 10]} />
          <meshStandardMaterial
            color="#E64A33"
            emissive="#FF5538"
            emissiveIntensity={2.1 + lanternGlow * 1.4}
            toneMapped={false}
          />
        </mesh>
        <mesh position={[8.6, 3.55, 3.2]}>
          <sphereGeometry args={[0.13, 10, 10]} />
          <meshStandardMaterial
            color="#37B56C"
            emissive="#3EE07E"
            emissiveIntensity={2.1 + lanternGlow * 1.4}
            toneMapped={false}
          />
        </mesh>

        {/* Upper Deck Animated Strollers & Cabin Steward */}
        <UpperDeckAnimatedPeople />

        {/* Upper Deck Seats (SUN, CABIN) */}
        {ALL_SEATS.filter((s) => s.deckLevel === 'upper').map((seat) => {
          const status = selectedSet.has(seat.id)
            ? 'yours'
            : takenSet.has(seat.id)
              ? 'taken'
              : 'free';
          return (
            <SeatMesh
              key={seat.id}
              seat={seat}
              status={status}
              isCutaway={isCutaway && seat.deckClass === deckClass}
              isInside={isInside && seat.deckClass === deckClass}
              isFocused={focusedSeatId === seat.id}
              lanternIntensity={lanternGlow}
              fabricPBR={fabricPBR}
              brassPBR={brassPBR}
              onToggleSeat={onToggleSeat}
            />
          );
        })}
      </group>

      {/* ==================== FLOATING 3D ZONE BADGES IN 'DECKS' STAGE ==================== */}
      {viewStage === 'decks' &&
        deckAvailability.map(({ meta, freeCount }) => {
          const active = meta.id === deckClass;
          return (
            <Html
              key={meta.id}
              position={meta.badgePosition}
              center
              zIndexRange={[20, 0]}
            >
              <button
                type="button"
                onClick={() => onSelectClass(meta.id)}
                className={`deck-3d-badge ${active ? 'active' : ''}`}
              >
                <span className="deck-3d-code">{meta.shortName}</span>
                <span className="deck-3d-free">
                  {freeCount > 0 ? `${freeCount} free` : 'Waitlist'}
                </span>
              </button>
            </Html>
          );
        })}
    </group>
  );
}
