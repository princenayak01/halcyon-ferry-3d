import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { ALL_SEATS, DECK_CLASS_MAP } from '../../data/ferryData';
import type { DeckClassId, ExploreMode, ViewStage } from '../../types/ferry';
import { TOUR_STOPS } from '../ShipNavigationHUD';

interface CameraRigProps {
  viewStage: ViewStage;
  deckClass: DeckClassId;
  focusedSeatId: string | null;
  exploreMode: ExploreMode;
  tourIndex: number;
}

export function CameraRig({
  viewStage,
  deckClass,
  focusedSeatId,
  exploreMode,
  tourIndex,
}: CameraRigProps) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera, size } = useThree();
  const isPortrait = size.width < 768;

  const transitioning = useRef(true);
  const desiredPos = useRef(new THREE.Vector3(14.5, 4.4, 15.5));
  const desiredTarget = useRef(new THREE.Vector3(1.5, 2.0, 0));

  const targetSeat = useMemo(
    () => ALL_SEATS.find((s) => s.id === focusedSeatId) ?? null,
    [focusedSeatId]
  );

  useEffect(() => {
    const classMeta = DECK_CLASS_MAP[deckClass];

    if (exploreMode === 'tour') {
      const stop = TOUR_STOPS[tourIndex] ?? TOUR_STOPS[0];
      const portraitLift = isPortrait ? 2.8 : 0;
      desiredPos.current.set(
        stop.camOffset[0],
        stop.camOffset[1] + portraitLift,
        stop.camOffset[2] + (isPortrait ? 3.5 : 0)
      );
      desiredTarget.current.set(...stop.targetOffset);
      transitioning.current = true;
      return;
    }

    if (viewStage === 'sea') {
      desiredPos.current.set(isPortrait ? 16.5 : 14.5, isPortrait ? 5.6 : 4.2, isPortrait ? 18.0 : 15.0);
      desiredTarget.current.set(isPortrait ? 0.5 : 1.2, 2.1, 0);
    } else if (viewStage === 'decks') {
      const [cx, cy, cz] = classMeta.zoneCenter;
      const [ox, oy, oz] = classMeta.cameraOffset;
      desiredPos.current.set(ox, isPortrait ? oy + 3.5 : oy + 1.2, isPortrait ? oz + 3.0 : oz + 1.2);
      desiredTarget.current.set(cx, cy, cz);
    } else if (viewStage === 'open') {
      const [cx, cy, cz] = classMeta.zoneCenter;
      if (isPortrait) {
        desiredPos.current.set(cx - 0.5, cy + 12.8, cz + 7.2);
      } else {
        desiredPos.current.set(cx - 0.6, cy + 9.2, cz + 6.6);
      }
      desiredTarget.current.set(cx, cy - 0.25, cz);
    } else if (viewStage === 'form') {
      const [cx, cy, cz] = classMeta.zoneCenter;
      desiredPos.current.set(cx + 2.8, cy + 9.6, cz + 7.8);
      desiredTarget.current.set(cx + 2.2, cy - 0.2, cz);
    } else if (viewStage === 'inside' && targetSeat) {
      // Position eye cleanly clear of backrest and look straight out toward the sea view
      const eyeX = targetSeat.position[0] + targetSeat.eyeOffset[0];
      const eyeY = targetSeat.position[1] + targetSeat.eyeOffset[1] + 0.14;
      const eyeZ = targetSeat.position[2] + targetSeat.eyeOffset[2];
      const lookDir = new THREE.Vector3(...targetSeat.lookOffset).normalize();

      desiredPos.current.set(eyeX + lookDir.x * 0.15, eyeY, eyeZ + lookDir.z * 0.15);
      desiredTarget.current.set(
        eyeX + lookDir.x * 1.4,
        eyeY + lookDir.y * 0.12 - 0.04,
        eyeZ + lookDir.z * 1.4
      );
    } else if (viewStage === 'ticket') {
      desiredPos.current.set(2.2, 3.8, 16.2);
      desiredTarget.current.set(0.8, 2.2, 0);
    }

    transitioning.current = true;
  }, [viewStage, deckClass, targetSeat, isPortrait, exploreMode, tourIndex]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    if (transitioning.current) {
      const step = Math.min(1, delta * 3.8);
      camera.position.lerp(desiredPos.current, step);
      controls.target.lerp(desiredTarget.current, step);
      controls.update();

      const posDist = camera.position.distanceTo(desiredPos.current);
      const tgtDist = controls.target.distanceTo(desiredTarget.current);
      if (posDist < 0.05 && tgtDist < 0.05) {
        transitioning.current = false;
      }
    }
  });

  const isInside = exploreMode === 'off' && viewStage === 'inside';
  const isTicket = exploreMode === 'off' && viewStage === 'ticket';

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      enablePan={!isTicket}
      enableZoom={!isTicket}
      enableRotate={!isTicket}
      minDistance={isInside ? 0.2 : 5}
      maxDistance={exploreMode !== 'off' ? 52 : isInside ? 2.6 : 34}
      maxPolarAngle={isInside ? Math.PI * 0.65 : Math.PI * 0.475}
      minPolarAngle={isInside ? Math.PI * 0.2 : 0.15}
      onStart={() => {
        transitioning.current = false;
      }}
    />
  );
}
