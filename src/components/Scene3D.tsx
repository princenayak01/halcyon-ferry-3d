import { Suspense, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { SAILINGS } from '../data/ferryData';
import type { DeckClassId, ExploreMode, SailTimeId, ViewStage } from '../types/ferry';
import { CameraRig } from './scene/CameraRig';
import { CatamaranModel } from './scene/CatamaranModel';
import { DioramaSea } from './scene/DioramaSea';
import { BloomEffects } from './scene/BloomEffects';
import { TOUR_STOPS } from './ShipNavigationHUD';

interface Scene3DProps {
  viewStage: ViewStage;
  sailingId: SailTimeId;
  deckClass: DeckClassId;
  selectedSeatIds: string[];
  focusedSeatId: string | null;
  extraTakenSeatIds: string[];
  exploreMode: ExploreMode;
  tourIndex: number;
  onSelectClass: (id: DeckClassId) => void;
  onToggleSeat: (seatId: string) => void;
  onReady: () => void;
}

export function Scene3D({
  viewStage,
  sailingId,
  deckClass,
  selectedSeatIds,
  focusedSeatId,
  extraTakenSeatIds,
  exploreMode,
  tourIndex,
  onSelectClass,
  onToggleSeat,
  onReady,
}: Scene3DProps) {
  const sailing = useMemo(
    () => SAILINGS.find((s) => s.id === sailingId) ?? SAILINGS[0],
    [sailingId]
  );

  const takenSet = useMemo(() => {
    return new Set([...sailing.takenSeatIds, ...extraTakenSeatIds]);
  }, [sailing.takenSeatIds, extraTakenSeatIds]);

  return (
    <div className="canvas-wrapper">
      <Canvas
        shadows="soft"
        dpr={[1, 2]}
        camera={{ fov: 42, near: 0.1, far: 300, position: [14.5, 4.4, 15.5] }}
        gl={{ preserveDrawingBuffer: true, antialias: true }}
        onCreated={() => {
          onReady();
        }}
      >
        <Suspense fallback={null}>
          <DioramaSea theme={sailing.theme} />
          <CatamaranModel
            viewStage={viewStage}
            deckClass={deckClass}
            sailingId={sailingId}
            theme={sailing.theme}
            takenSet={takenSet}
            selectedSeatIds={selectedSeatIds}
            focusedSeatId={focusedSeatId}
            exploreMode={exploreMode}
            tourCutawayClass={TOUR_STOPS[tourIndex]?.cutawayClass}
            onSelectClass={onSelectClass}
            onToggleSeat={onToggleSeat}
          />
          <CameraRig
            viewStage={viewStage}
            deckClass={deckClass}
            focusedSeatId={focusedSeatId}
            exploreMode={exploreMode}
            tourIndex={tourIndex}
          />
          <BloomEffects
            sailingId={sailingId}
            isDark={sailing.theme.isDark}
            lanternIntensity={sailing.theme.lanternIntensity}
          />
        </Suspense>
      </Canvas>
    </div>
  );
}
