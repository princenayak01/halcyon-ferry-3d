import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function createCupLathe(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.032, 0.0),
    new THREE.Vector2(0.035, 0.015),
    new THREE.Vector2(0.044, 0.068),
    new THREE.Vector2(0.04, 0.072),
    new THREE.Vector2(0.032, 0.018),
    new THREE.Vector2(0.0, 0.018),
  ];
  return new THREE.LatheGeometry(pts, 14);
}

function createTeapotLathe(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.055, 0.0),
    new THREE.Vector2(0.088, 0.05),
    new THREE.Vector2(0.082, 0.11),
    new THREE.Vector2(0.045, 0.14),
    new THREE.Vector2(0.052, 0.155),
    new THREE.Vector2(0.02, 0.175),
    new THREE.Vector2(0.0, 0.18),
  ];
  return new THREE.LatheGeometry(pts, 14);
}

/**
 * Sculpted curved 3D croissant built from tapered golden torus segments.
 */
export function Croissant({
  position = [0, 0, 0],
  rotationY = 0,
  scale = 1,
}: {
  position?: [number, number, number];
  rotationY?: number;
  scale?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      {/* Central flaky bulge */}
      <mesh rotation={[Math.PI / 2, 0, 0]} scale={[1.1, 0.72, 0.72]} castShadow>
        <torusGeometry args={[0.048, 0.024, 8, 14, Math.PI * 1.15]} />
        <meshStandardMaterial color="#D98B3A" roughness={0.68} />
      </mesh>
      {/* Left & right tapered horn tips */}
      <mesh position={[-0.046, -0.004, 0.022]} rotation={[0.2, 0.45, 0.9]}>
        <coneGeometry args={[0.02, 0.042, 8]} />
        <meshStandardMaterial color="#C87528" roughness={0.72} />
      </mesh>
      <mesh position={[0.046, -0.004, 0.022]} rotation={[0.2, -0.45, -0.9]}>
        <coneGeometry args={[0.02, 0.042, 8]} />
        <meshStandardMaterial color="#C87528" roughness={0.72} />
      </mesh>
    </group>
  );
}

/**
 * Sculpted porcelain espresso cup + saucer + rising animated steam wisps.
 */
export function EspressoCup({
  position = [0, 0, 0],
  cupColor = '#FAF3E6',
  withSteam = true,
}: {
  position?: [number, number, number];
  cupColor?: string;
  withSteam?: boolean;
}) {
  const cupGeo = useMemo(() => createCupLathe(), []);
  const steamRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!steamRef.current) return;
    const t = state.clock.elapsedTime;
    steamRef.current.children.forEach((wisp, idx) => {
      const cycle = (t * 0.65 + idx * 0.35) % 1;
      wisp.position.y = 0.09 + cycle * 0.14;
      wisp.position.x = Math.sin(t * 2.5 + idx * 2) * 0.015;
      const s = 0.7 + Math.sin(cycle * Math.PI) * 0.6;
      wisp.scale.setScalar(s);
    });
  });

  return (
    <group position={position}>
      {/* Porcelain saucer */}
      <mesh position={[0, 0.008, 0]} castShadow>
        <cylinderGeometry args={[0.068, 0.045, 0.014, 14]} />
        <meshStandardMaterial color="#FAF3E6" roughness={0.35} />
      </mesh>
      {/* Lathe cup */}
      <mesh position={[0, 0.012, 0]} geometry={cupGeo} castShadow>
        <meshStandardMaterial color={cupColor} roughness={0.3} />
      </mesh>
      {/* Coffee crema surface */}
      <mesh position={[0, 0.072, 0]}>
        <cylinderGeometry args={[0.036, 0.036, 0.006, 12]} />
        <meshStandardMaterial color="#4D2C16" roughness={0.2} />
      </mesh>
      {/* Cup handle */}
      <mesh position={[0.042, 0.048, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <torusGeometry args={[0.018, 0.005, 6, 10, Math.PI]} />
        <meshStandardMaterial color={cupColor} roughness={0.32} />
      </mesh>
      {/* Animated rising steam puffs */}
      {withSteam && (
        <group ref={steamRef}>
          {[0, 1].map((si) => (
            <mesh key={si} position={[0, 0.12 + si * 0.05, 0]}>
              <sphereGeometry args={[0.014, 8, 8]} />
              <meshBasicMaterial color="#FFFDF8" transparent opacity={0.34} depthWrite={false} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}

/**
 * Tall coastal citrus spritz / iced lemonade glass with lemon wheel & straw.
 */
export function CitrusDrinkGlass({
  position = [0, 0, 0],
  liquidColor = '#F49D37',
}: {
  position?: [number, number, number];
  liquidColor?: string;
}) {
  return (
    <group position={position}>
      {/* Liquid core */}
      <mesh position={[0, 0.068, 0]}>
        <cylinderGeometry args={[0.034, 0.026, 0.115, 12]} />
        <meshStandardMaterial color={liquidColor} roughness={0.18} />
      </mesh>
      {/* Glass tumbler */}
      <mesh position={[0, 0.075, 0]}>
        <cylinderGeometry args={[0.038, 0.029, 0.145, 12]} />
        <meshPhysicalMaterial color="#EAF7FA" transparent opacity={0.42} roughness={0.1} />
      </mesh>
      {/* Citrus wheel on rim */}
      <mesh position={[0.032, 0.142, 0]} rotation={[0.4, 0, 0.5]}>
        <cylinderGeometry args={[0.024, 0.024, 0.008, 10]} />
        <meshStandardMaterial color="#FFD046" roughness={0.6} />
      </mesh>
      {/* Striped straw */}
      <mesh position={[-0.01, 0.135, 0.006]} rotation={[0.15, 0, -0.22]}>
        <cylinderGeometry args={[0.004, 0.004, 0.14, 6]} />
        <meshStandardMaterial color="#D95D39" roughness={0.45} />
      </mesh>
    </group>
  );
}

/**
 * Layered berry tart / cake on porcelain pedestal (for café counter display).
 */
export function BerryCakeDisplay({ position = [0, 0, 0] }: { position?: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Pedestal foot & plate */}
      <mesh position={[0, 0.025, 0]}>
        <cylinderGeometry args={[0.04, 0.065, 0.05, 12]} />
        <meshStandardMaterial color="#FAF3E6" roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.055, 0]}>
        <cylinderGeometry args={[0.17, 0.16, 0.018, 16]} />
        <meshStandardMaterial color="#FAF3E6" roughness={0.32} />
      </mesh>
      {/* Cake sponge base */}
      <mesh position={[0, 0.1, 0]} castShadow>
        <cylinderGeometry args={[0.13, 0.13, 0.075, 16]} />
        <meshStandardMaterial color="#E5AF67" roughness={0.78} />
      </mesh>
      {/* Cream frosting cap */}
      <mesh position={[0, 0.142, 0]}>
        <cylinderGeometry args={[0.134, 0.134, 0.024, 16]} />
        <meshStandardMaterial color="#FFF7EA" roughness={0.55} />
      </mesh>
      {/* Ring of berries & cream dollops */}
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const a = (i / 6) * Math.PI * 2;
        return (
          <group key={i} position={[Math.cos(a) * 0.082, 0.164, Math.sin(a) * 0.082]}>
            <mesh>
              <sphereGeometry args={[0.018, 8, 8]} />
              <meshStandardMaterial color="#C83E3B" roughness={0.45} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

/**
 * Wooden bistro snack board with club sandwiches, baguette, and cheese wedge.
 */
export function BistroSnackBoard({
  position = [0, 0, 0],
  rotationY = 0,
}: {
  position?: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Wooden board */}
      <mesh position={[0, 0.012, 0]} castShadow>
        <boxGeometry args={[0.28, 0.022, 0.2]} />
        <meshStandardMaterial color="#9E673E" roughness={0.72} />
      </mesh>
      {/* Layered club sandwich halves */}
      <group position={[-0.06, 0.036, -0.02]} rotation={[0, 0.25, 0]}>
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.085, 0.014, 0.075]} />
          <meshStandardMaterial color="#DFB378" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.012, 0]}>
          <boxGeometry args={[0.082, 0.01, 0.072]} />
          <meshStandardMaterial color="#679658" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.022, 0]}>
          <boxGeometry args={[0.082, 0.01, 0.072]} />
          <meshStandardMaterial color="#D9533F" roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.034, 0]}>
          <boxGeometry args={[0.085, 0.014, 0.075]} />
          <meshStandardMaterial color="#DFB378" roughness={0.85} />
        </mesh>
      </group>
      {/* Cheese wedge */}
      <mesh position={[0.065, 0.038, 0.02]} rotation={[0, -0.4, 0]}>
        <cylinderGeometry args={[0.048, 0.048, 0.036, 3]} />
        <meshStandardMaterial color="#F2C64D" roughness={0.68} />
      </mesh>
      {/* Glazed pastry / tart */}
      <mesh position={[0.04, 0.036, -0.052]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.026, 0.012, 8, 12]} />
        <meshStandardMaterial color="#D96B52" roughness={0.45} />
      </mesh>
    </group>
  );
}

/**
 * Woven pastry basket filled with croissants & glazed donuts for the espresso counter.
 */
export function CaféPastryTray({ position = [0, 0, 0] }: { position?: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Brass-rimmed wooden tray */}
      <mesh position={[0, 0.015, 0]} castShadow>
        <boxGeometry args={[0.38, 0.03, 0.56]} />
        <meshStandardMaterial color="#8B5A36" roughness={0.7} />
      </mesh>
      <Croissant position={[-0.08, 0.045, -0.14]} rotationY={0.3} scale={1.15} />
      <Croissant position={[0.07, 0.045, -0.08]} rotationY={-0.4} scale={1.1} />
      <Croissant position={[-0.05, 0.045, 0.04]} rotationY={0.8} scale={1.15} />
      {/* Glazed ring pastries */}
      {[
        [0.08, 0.04, 0.12, '#E67A62'],
        [-0.06, 0.04, 0.18, '#6B4228'],
        [0.04, 0.058, 0.16, '#F4C668'],
      ].map(([x, y, z, col], i) => (
        <mesh key={i} position={[x as number, y as number, z as number]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.038, 0.017, 10, 14]} />
          <meshStandardMaterial color={col as string} roughness={0.45} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Cabin room-service breakfast tray (teapot, teacup, croissant plate).
 */
export function CabinRoomServiceTray({
  position = [0, 0, 0],
  rotationY = 0,
}: {
  position?: [number, number, number];
  rotationY?: number;
}) {
  const teapotGeo = useMemo(() => createTeapotLathe(), []);
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.012, 0]} castShadow>
        <boxGeometry args={[0.42, 0.024, 0.3]} />
        <meshStandardMaterial color="#9E673E" roughness={0.68} />
      </mesh>
      <mesh position={[-0.1, 0.024, -0.04]} geometry={teapotGeo} castShadow>
        <meshStandardMaterial color="#FAF3E6" roughness={0.32} />
      </mesh>
      <EspressoCup position={[0.08, 0.024, -0.05]} cupColor="#2B7A78" withSteam={false} />
      {/* Plate + croissant */}
      <mesh position={[0.02, 0.028, 0.07]}>
        <cylinderGeometry args={[0.075, 0.06, 0.012, 14]} />
        <meshStandardMaterial color="#FAF3E6" roughness={0.35} />
      </mesh>
      <Croissant position={[0.02, 0.05, 0.07]} rotationY={0.4} scale={0.95} />
    </group>
  );
}
