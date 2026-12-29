import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { PBRTextureSet } from './proceduralTextures';

/**
 * Instanced brushed-stainless stanchion posts + tempered glass balustrade panels
 * for 5-star yacht deck edges (zero draw-call bloat).
 */
export function GlassDeckRailings({
  positions,
  stainlessPBR,
  panels,
}: {
  positions: [number, number, number][];
  stainlessPBR: PBRTextureSet;
  panels: Array<{ pos: [number, number, number]; args: [number, number, number]; rotY?: number }>;
}) {
  const instRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    const mesh = instRef.current;
    if (!mesh) return;
    positions.forEach((p, idx) => {
      dummy.position.set(p[0], p[1], p[2]);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [positions, dummy]);

  return (
    <group>
      <instancedMesh ref={instRef} args={[undefined, undefined, positions.length]} castShadow>
        <cylinderGeometry args={[0.026, 0.028, 0.56, 8]} />
        <meshStandardMaterial
          map={stainlessPBR.map}
          normalMap={stainlessPBR.normalMap}
          roughnessMap={stainlessPBR.roughnessMap}
          metalness={0.92}
          roughness={0.18}
        />
      </instancedMesh>

      {panels.map((pan, idx) => (
        <group key={idx} position={pan.pos} rotation={[0, pan.rotY ?? 0, 0]}>
          {/* Tempered clear architectural glass panel */}
          <mesh>
            <boxGeometry args={pan.args} />
            <meshPhysicalMaterial
              color="#CBE9F0"
              transparent
              opacity={0.32}
              roughness={0.08}
              metalness={0.05}
              reflectivity={0.85}
            />
          </mesh>
          {/* Teak & stainless top handrail */}
          <mesh position={[0, pan.args[1] * 0.5 + 0.03, 0]}>
            <boxGeometry args={[pan.args[0] + 0.06, 0.055, 0.07]} />
            <meshStandardMaterial color="#8B5A36" roughness={0.62} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/**
 * Upper Sun Deck Infinity Plunge Pool / Mosaic Spa with animated rippling water,
 * marble coping, stainless handrails, and warm underwater illumination.
 */
export function SunDeckPool({
  marblePBR,
  stainlessPBR,
  lanternIntensity,
}: {
  marblePBR: PBRTextureSet;
  stainlessPBR: PBRTextureSet;
  lanternIntensity: number;
}) {
  const waterRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (!waterRef.current) return;
    const t = state.clock.elapsedTime;
    waterRef.current.position.y = 0.245 + Math.sin(t * 2.4) * 0.008;
  });

  return (
    <group position={[-7.55, 3.24, 0]}>
      {/* Hollow Carrara marble pool coping walls (so turquoise water sits inside!) */}
      <mesh position={[0, 0.06, 0]} receiveShadow>
        <boxGeometry args={[1.55, 0.12, 3.15]} />
        <meshStandardMaterial
          map={marblePBR.map}
          normalMap={marblePBR.normalMap}
          roughnessMap={marblePBR.roughnessMap}
          roughness={0.28}
        />
      </mesh>
      {[-0.68, 0.68].map((px, pi) => (
        <mesh key={pi} position={[px, 0.2, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.19, 0.18, 3.15]} />
          <meshStandardMaterial
            map={marblePBR.map}
            normalMap={marblePBR.normalMap}
            roughness={0.26}
          />
        </mesh>
      ))}
      {[-1.48, 1.48].map((pz, pzi) => (
        <mesh key={pzi} position={[0, 0.2, pz]} castShadow receiveShadow>
          <boxGeometry args={[1.18, 0.18, 0.19]} />
          <meshStandardMaterial
            map={marblePBR.map}
            normalMap={marblePBR.normalMap}
            roughness={0.26}
          />
        </mesh>
      ))}
      {/* Turquoise mosaic basin floor */}
      <mesh position={[0, 0.14, 0]}>
        <boxGeometry args={[1.18, 0.06, 2.77]} />
        <meshStandardMaterial
          color="#0D6E7A"
          emissive="#0D7C88"
          emissiveIntensity={0.1 + lanternIntensity * 0.35}
          roughness={0.3}
        />
      </mesh>
      {/* Animated clear turquoise pool water */}
      <mesh ref={waterRef} position={[0, 0.245, 0]}>
        <boxGeometry args={[1.17, 0.03, 2.76]} />
        <meshPhysicalMaterial
          color="#1AB2C2"
          transparent
          opacity={0.78}
          roughness={0.12}
          metalness={0.08}
          clearcoat={0.25}
        />
      </mesh>
      {/* Brushed stainless pool entry handrails */}
      {[-0.36, 0.36].map((hz, hi) => (
        <mesh key={hi} position={[0.68, 0.36, hz]} rotation={[0, 0, Math.PI / 4]}>
          <torusGeometry args={[0.16, 0.02, 8, 14, Math.PI]} />
          <meshStandardMaterial
            map={stainlessPBR.map}
            normalMap={stainlessPBR.normalMap}
            metalness={0.94}
            roughness={0.16}
          />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Forward Main Saloon 5-Star Cocktail Bar & Backlit Spirits Showcase.
 */
export function MainSaloonBar({
  marblePBR,
  brassPBR,
  lanternIntensity,
}: {
  marblePBR: PBRTextureSet;
  brassPBR: PBRTextureSet;
  lanternIntensity: number;
}) {
  return (
    <group position={[4.05, 1.18, 0]}>
      {/* Walnut bar base */}
      <mesh position={[0, 0.46, 0]} castShadow>
        <boxGeometry args={[0.58, 0.92, 2.15]} />
        <meshStandardMaterial color="#5E3920" roughness={0.62} />
      </mesh>
      {/* Carrara marble bar counter top */}
      <mesh position={[-0.04, 0.95, 0]} castShadow>
        <boxGeometry args={[0.72, 0.07, 2.28]} />
        <meshStandardMaterial
          map={marblePBR.map}
          normalMap={marblePBR.normalMap}
          roughnessMap={marblePBR.roughnessMap}
          roughness={0.22}
        />
      </mesh>
      {/* Brass footrail along guest side */}
      <mesh position={[-0.36, 0.14, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.022, 0.022, 2.1, 8]} />
        <meshStandardMaterial
          map={brassPBR.map}
          metalness={0.9}
          roughness={0.24}
        />
      </mesh>
      {/* Backlit cocktail shelf & crystal bottles */}
      <mesh position={[0.28, 1.16, 0]}>
        <boxGeometry args={[0.14, 0.4, 1.9]} />
        <meshStandardMaterial
          color="#FFF3D6"
          emissive="#FFB245"
          emissiveIntensity={0.35 + lanternIntensity * 0.9}
          roughness={0.4}
        />
      </mesh>
      {[-0.65, -0.35, 0, 0.35, 0.65].map((bz, bi) => (
        <mesh key={bi} position={[0.24, 1.16, bz]}>
          <cylinderGeometry args={[0.032, 0.038, 0.22, 8]} />
          <meshPhysicalMaterial
            color={bi % 2 === 0 ? '#2B7A78' : '#D98A3C'}
            transparent
            opacity={0.78}
            roughness={0.1}
          />
        </mesh>
      ))}
      {/* Three brass-and-leather barstools */}
      {[-0.6, 0, 0.6].map((sz, si) => (
        <group key={si} position={[-0.6, 0, sz]}>
          <mesh position={[0, 0.32, 0]}>
            <cylinderGeometry args={[0.03, 0.14, 0.64, 10]} />
            <meshStandardMaterial map={brassPBR.map} metalness={0.88} roughness={0.26} />
          </mesh>
          <mesh position={[0, 0.66, 0]} castShadow>
            <cylinderGeometry args={[0.18, 0.18, 0.07, 14]} />
            <meshStandardMaterial color="#1D3549" roughness={0.7} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/**
 * Potted Mediterranean Olive / Palm Planters for Sky Bow & Sun Deck ambiance.
 */
export function LuxuryDeckPlanter({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Fluted ceramic planter pot + brass rim */}
      <mesh position={[0, 0.22, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.15, 0.44, 14]} />
        <meshStandardMaterial color="#F2ECE0" roughness={0.62} />
      </mesh>
      <mesh position={[0, 0.42, 0]}>
        <cylinderGeometry args={[0.21, 0.21, 0.04, 14]} />
        <meshStandardMaterial color="#C89E4C" metalness={0.75} roughness={0.28} />
      </mesh>
      {/* Trunk & multi-cluster lush foliage */}
      <mesh position={[0, 0.64, 0]}>
        <cylinderGeometry args={[0.028, 0.042, 0.48, 8]} />
        <meshStandardMaterial color="#6A452A" roughness={0.88} />
      </mesh>
      {[
        [0, 0.96, 0, 0.22],
        [-0.14, 0.86, 0.1, 0.16],
        [0.14, 0.88, -0.08, 0.17],
      ].map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]} castShadow>
          <dodecahedronGeometry args={[r, 1]} />
          <meshStandardMaterial color={i === 0 ? '#3E7358' : '#4E8769'} roughness={0.85} />
        </mesh>
      ))}
    </group>
  );
}
