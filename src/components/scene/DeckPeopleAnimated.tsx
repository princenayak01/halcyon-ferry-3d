import { Suspense, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  RealisticHuman,
  type HumanPose,
  type HumanStyle,
  type HumanVariant,
} from './RealisticHuman';

interface WalkerSpec {
  waypoints: [number, number, number][];
  speed: number;
  phase: number;
  variant: HumanVariant;
  pose?: HumanPose;
  style: HumanStyle;
  withTray?: boolean;
  closedLoop?: boolean;
}

function shortestAngleLerp(current: number, target: number, alpha: number): number {
  let diff = (target - current) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * alpha;
}

function WalkingGLBPerson({
  waypoints,
  speed,
  phase,
  variant,
  pose = 'walk',
  style,
  withTray = false,
  closedLoop = true,
}: WalkerSpec) {
  const rootRef = useRef<THREE.Group>(null);
  const initializedRef = useRef(false);

  const curve = useMemo(() => {
    const pts = waypoints.map((p) => new THREE.Vector3(...p));
    return new THREE.CatmullRomCurve3(pts, closedLoop, 'catmullrom', 0.25);
  }, [waypoints, closedLoop]);

  const posTmp = useMemo(() => new THREE.Vector3(), []);
  const tangentTmp = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, delta) => {
    const root = rootRef.current;
    if (!root) return;

    const elapsed = state.clock.elapsedTime * speed + phase;
    let u = 0;
    let dir = 1;

    if (closedLoop) {
      u = ((elapsed % 1) + 1) % 1;
      dir = 1;
    } else {
      const cycle = ((elapsed % 2) + 2) % 2;
      const forward = cycle < 1;
      const raw = forward ? cycle : 2 - cycle;
      // Smooth ease-in-out at ends so turnarounds look natural
      u = raw * raw * (3 - 2 * raw);
      dir = forward ? 1 : -1;
    }

    curve.getPointAt(u, posTmp);
    curve.getTangentAt(u, tangentTmp).multiplyScalar(dir);

    root.position.copy(posTmp);
    if (tangentTmp.x * tangentTmp.x + tangentTmp.z * tangentTmp.z > 1e-6) {
      const targetYaw = Math.atan2(tangentTmp.x, tangentTmp.z);
      if (!initializedRef.current) {
        root.rotation.y = targetYaw;
        initializedRef.current = true;
      } else {
        root.rotation.y = shortestAngleLerp(root.rotation.y, targetYaw, Math.min(1, delta * 7.5));
      }
    }
  });

  return (
    <group ref={rootRef}>
      <RealisticHuman
        variant={variant}
        pose={pose}
        style={style}
        phase={phase}
        walkSpeed={speed * 46}
        withTray={withTray}
      />
    </group>
  );
}

/**
 * Animated GLTF/GLB passengers, servers & diners on the Main Deck
 * (MAIN fine dining & bar, SKY bow lounge, CAFE aft bistro).
 */
export function MainDeckAnimatedPeople() {
  return (
    <Suspense fallback={null}>
      <group>
        {/* Aft Bistro Barista standing behind espresso bar */}
        <RealisticHuman
          variant="rpm"
          pose="idle"
          position={[-3.72, 1.18, -0.32]}
          rotationY={-Math.PI * 0.5}
          phase={0.1}
          style={{
            topColor: '#1B2838',
            bottomColor: '#161E27',
            shoeColor: '#111111',
            scale: 0.98,
          }}
        />

        {/* Aft Bistro Server looping between tables & galley counter */}
        <WalkingGLBPerson
          waypoints={[
            [-5.2, 1.18, -0.78],
            [-6.4, 1.18, -0.88],
            [-7.6, 1.18, -0.15],
            [-6.5, 1.18, 0.88],
            [-5.2, 1.18, 0.72],
          ]}
          speed={0.065}
          phase={0.25}
          variant="michelle"
          pose="serve"
          withTray
          closedLoop
          style={{
            topColor: '#FAF3E6',
            scale: 0.96,
          }}
        />

        {/* Stern Promenade Sightseer admiring ocean wake */}
        <WalkingGLBPerson
          waypoints={[
            [-8.48, 1.18, -1.55],
            [-8.48, 1.18, 0.0],
            [-8.48, 1.18, 1.55],
          ]}
          speed={0.07}
          phase={0.42}
          variant="rpm"
          pose="walk"
          closedLoop={false}
          style={{
            topColor: '#2B7A78',
            bottomColor: '#EDE4D3',
            shoeColor: '#7A5438',
            showHat: true,
            scale: 1.0,
          }}
        />

        {/* Main Saloon Restaurant Guest strolling along central aisle */}
        <WalkingGLBPerson
          waypoints={[
            [-3.2, 1.18, 0.0],
            [0.0, 1.18, 0.08],
            [3.2, 1.18, -0.05],
          ]}
          speed={0.068}
          phase={0.68}
          variant="michelle"
          pose="walk"
          closedLoop={false}
          style={{
            topColor: '#D9A03C',
            scale: 0.98,
          }}
        />

        {/* Sky Bow Foredeck Couple enjoying panoramic bow view */}
        <RealisticHuman
          variant="rpm"
          pose="idle"
          position={[8.95, 1.18, -0.85]}
          rotationY={Math.PI * 0.44}
          phase={0.2}
          style={{
            topColor: '#F5EDE0',
            bottomColor: '#243B4E',
            shoeColor: '#6C4930',
            scale: 1.02,
          }}
        />
        <RealisticHuman
          variant="michelle"
          pose="idle"
          position={[8.95, 1.18, -0.25]}
          rotationY={Math.PI * 0.56}
          phase={0.7}
          style={{
            topColor: '#3A7470',
            scale: 0.97,
          }}
        />

        {/* Cocktail Bar Patron seated on barstool at forward Main Saloon bar */}
        <RealisticHuman
          variant="rpm"
          pose="sit"
          withGlass
          position={[3.45, 1.82, -0.58]}
          rotationY={Math.PI * 0.5}
          phase={0.35}
          style={{
            topColor: '#2B3E50',
            bottomColor: '#D8CEBC',
            scale: 0.98,
          }}
        />
      </group>
    </Suspense>
  );
}

/**
 * Animated GLTF/GLB passengers, sunbathers & corridor steward on the Upper Deck
 * (lifts cleanly inside upperDeckRef during Main Deck cutaways).
 */
export function UpperDeckAnimatedPeople() {
  return (
    <Suspense fallback={null}>
      <group>
        {/* Sun Deck Port Aisle Stroller */}
        <WalkingGLBPerson
          waypoints={[
            [-6.4, 3.24, -1.22],
            [-3.8, 3.24, -1.26],
            [-0.9, 3.24, -1.2],
          ]}
          speed={0.068}
          phase={0.22}
          variant="michelle"
          pose="walk"
          closedLoop={false}
          style={{
            topColor: '#D95D39',
            scale: 0.97,
          }}
        />

        {/* Sun Deck Starboard Aisle Stroller */}
        <WalkingGLBPerson
          waypoints={[
            [-1.0, 3.24, 1.22],
            [-3.8, 3.24, 1.26],
            [-6.4, 3.24, 1.2],
          ]}
          speed={0.064}
          phase={0.74}
          variant="rpm"
          pose="walk"
          closedLoop={false}
          style={{
            topColor: '#F5F0E6',
            bottomColor: '#365874',
            shoeColor: '#7A5438',
            showHat: true,
            scale: 1.02,
          }}
        />

        {/* Poolside Guest relaxing by the Sun Deck infinity spa rail */}
        <RealisticHuman
          variant="rpm"
          pose="idle"
          position={[-7.1, 3.24, 1.72]}
          rotationY={-Math.PI * 0.65}
          phase={0.5}
          style={{
            topColor: '#3D8C85',
            bottomColor: '#EAE0CD',
            scale: 0.99,
          }}
        />

        {/* Sea Cabins VIP Corridor Steward carrying room-service tray */}
        <WalkingGLBPerson
          waypoints={[
            [1.3, 3.26, 0.0],
            [3.8, 3.26, 0.0],
            [6.2, 3.26, 0.0],
          ]}
          speed={0.072}
          phase={0.5}
          variant="rpm"
          pose="serve"
          withTray
          closedLoop={false}
          style={{
            topColor: '#1B2838',
            bottomColor: '#141D26',
            shoeColor: '#111111',
            scale: 0.98,
          }}
        />
      </group>
    </Suspense>
  );
}
