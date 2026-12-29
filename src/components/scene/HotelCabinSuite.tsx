import * as THREE from 'three';
import type { PBRTextureSet } from './proceduralTextures';

interface HotelSuiteRoomProps {
  centerX: number;
  side: 'port' | 'starboard';
  lanternIntensity: number;
  fabricNormalMap?: THREE.Texture;
  marblePBR?: PBRTextureSet;
  stainlessPBR?: PBRTextureSet;
  teakPBR?: PBRTextureSet;
}

/**
 * 5-Star VIP Maritime Hotel Suite for each Sea Cabin bay:
 * - Woven coastal area rug
 * - En-suite Carrara marble bathroom nook (glass partition, basin sink, backlit mirror, towels)
 * - Plush velvet lounge sofa & marble cocktail table
 * - Walnut writing desk & brass vanity mirror
 * - Draped linen curtains on brass rod
 * - Private glass-balustrade teak sea balcony overlooking the ocean
 */
export function HotelSuiteRoom({
  centerX,
  side,
  lanternIntensity,
  fabricNormalMap,
  marblePBR,
  stainlessPBR,
  teakPBR,
}: HotelSuiteRoomProps) {
  const dirZ = side === 'starboard' ? 1 : -1;
  const rugColor = side === 'starboard' ? '#1E5B63' : '#B55B42';
  const sofaColor = side === 'starboard' ? '#244A54' : '#3C5866';
  const curtainColor = '#FAF3E6';

  return (
    <group position={[centerX, 3.24, 0]}>
      {/* Woven Luxury Area Rug */}
      <mesh position={[0, 0.014, dirZ * 1.98]} receiveShadow>
        <boxGeometry args={[1.68, 0.018, 1.92]} />
        <meshStandardMaterial color={rugColor} normalMap={fabricNormalMap} roughness={0.94} />
      </mesh>
      <mesh position={[0, 0.025, dirZ * 1.98]} receiveShadow>
        <boxGeometry args={[1.46, 0.008, 1.7]} />
        <meshStandardMaterial color="#F5EFE3" normalMap={fabricNormalMap} roughness={0.92} />
      </mesh>

      {/* Window-Side Cushioned Reading Ledge & Draped Linen Curtains */}
      <group position={[0, 0, dirZ * 2.95]}>
        <mesh position={[0, 0.16, 0]} castShadow>
          <boxGeometry args={[1.48, 0.28, 0.36]} />
          <meshStandardMaterial color="#7C4D30" roughness={0.72} />
        </mesh>
        <mesh position={[0, 0.33, 0]}>
          <boxGeometry args={[1.42, 0.06, 0.32]} />
          <meshStandardMaterial color="#FAF3E6" normalMap={fabricNormalMap} roughness={0.88} />
        </mesh>
        {[-0.74, 0.74].map((cx, ci) => (
          <group key={ci} position={[cx, 1.05, -dirZ * 0.18]}>
            {[-0.04, 0.04].map((foldX, fi) => (
              <mesh key={fi} position={[foldX, 0, 0]} castShadow>
                <cylinderGeometry args={[0.045, 0.055, 1.48, 10]} />
                <meshStandardMaterial color={curtainColor} roughness={0.9} />
              </mesh>
            ))}
          </group>
        ))}
        <mesh position={[0, 1.78, -dirZ * 0.18]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.02, 0.02, 1.72, 8]} />
          <meshStandardMaterial color="#C89E4C" metalness={0.7} roughness={0.28} />
        </mesh>
      </group>

      {/* Private Glass-Balustrade Sea Balcony Outside Suite Window */}
      <group position={[0, -0.02, dirZ * 3.58]}>
        <mesh position={[0, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.76, 0.12, 0.62]} />
          <meshStandardMaterial
            map={teakPBR?.map}
            normalMap={teakPBR?.normalMap}
            roughnessMap={teakPBR?.roughnessMap}
            roughness={0.78}
          />
        </mesh>
        {/* Outer tempered glass balustrade */}
        <mesh position={[0, 0.36, dirZ * 0.28]}>
          <boxGeometry args={[1.72, 0.56, 0.03]} />
          <meshPhysicalMaterial color="#CBE9F0" transparent opacity={0.34} roughness={0.08} />
        </mesh>
        <mesh position={[0, 0.66, dirZ * 0.28]}>
          <boxGeometry args={[1.76, 0.045, 0.06]} />
          <meshStandardMaterial color="#8B5A36" roughness={0.6} />
        </mesh>
        {[-0.82, 0, 0.82].map((bx, bi) => (
          <mesh key={bi} position={[bx, 0.34, dirZ * 0.28]}>
            <cylinderGeometry args={[0.02, 0.022, 0.6, 8]} />
            <meshStandardMaterial
              map={stainlessPBR?.map}
              metalness={0.92}
              roughness={0.18}
            />
          </mesh>
        ))}
        {/* Balcony bistro table & lounge chair */}
        <mesh position={[0.42, 0.26, 0]}>
          <cylinderGeometry args={[0.16, 0.16, 0.03, 12]} />
          <meshStandardMaterial map={marblePBR?.map} roughness={0.25} />
        </mesh>
        <mesh position={[0.42, 0.14, 0]}>
          <cylinderGeometry args={[0.025, 0.08, 0.24, 8]} />
          <meshStandardMaterial color="#1D3549" roughness={0.5} />
        </mesh>
      </group>

      {/* En-Suite Marble Bathroom Nook (Frosted Glass Screen, Vanity Sink, Backlit Mirror, Towels) */}
      <group position={[-0.68, 0, dirZ * 1.28]}>
        {/* Marble floor pad */}
        <mesh position={[0, 0.02, 0]} receiveShadow>
          <boxGeometry args={[0.48, 0.03, 0.56]} />
          <meshStandardMaterial
            map={marblePBR?.map}
            normalMap={marblePBR?.normalMap}
            roughnessMap={marblePBR?.roughnessMap}
            roughness={0.22}
          />
        </mesh>
        {/* Frosted glass bathroom privacy screen */}
        <mesh position={[0.24, 0.78, 0]}>
          <boxGeometry args={[0.03, 1.5, 0.54]} />
          <meshPhysicalMaterial
            color="#E4F1F4"
            transparent
            opacity={0.48}
            roughness={0.38}
          />
        </mesh>
        {/* Carrara marble vanity cabinet & porcelain sink */}
        <mesh position={[-0.04, 0.34, 0]} castShadow>
          <boxGeometry args={[0.38, 0.64, 0.48]} />
          <meshStandardMaterial
            map={marblePBR?.map}
            normalMap={marblePBR?.normalMap}
            roughness={0.24}
          />
        </mesh>
        <mesh position={[-0.02, 0.68, -dirZ * 0.06]}>
          <cylinderGeometry args={[0.11, 0.09, 0.06, 14]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.2} />
        </mesh>
        {/* Stainless faucet */}
        <mesh position={[-0.14, 0.74, -dirZ * 0.06]}>
          <cylinderGeometry args={[0.014, 0.014, 0.1, 8]} />
          <meshStandardMaterial map={stainlessPBR?.map} metalness={0.94} roughness={0.16} />
        </mesh>
        {/* Glowing backlit bathroom mirror */}
        <mesh position={[-0.21, 1.06, 0]} rotation={[0, Math.PI / 2, 0]}>
          <cylinderGeometry args={[0.18, 0.18, 0.025, 18]} />
          <meshStandardMaterial
            color="#FFF5DE"
            emissive="#FFD48A"
            emissiveIntensity={0.9 + lanternIntensity * 1.1}
            toneMapped={false}
          />
        </mesh>
        <mesh position={[-0.195, 1.06, 0]} rotation={[0, Math.PI / 2, 0]}>
          <cylinderGeometry args={[0.15, 0.15, 0.03, 18]} />
          <meshStandardMaterial color="#DCEEF2" metalness={0.88} roughness={0.08} />
        </mesh>
      </group>

      {/* Plush Velvet Suite Sofa + Marble Side Table & Stacked Towels */}
      <group position={[0.06, 0, dirZ * 1.2]}>
        {/* Sofa frame */}
        <mesh position={[0, 0.18, 0]} castShadow>
          <boxGeometry args={[0.62, 0.24, 0.38]} />
          <meshStandardMaterial color={sofaColor} normalMap={fabricNormalMap} roughness={0.86} />
        </mesh>
        {/* Sofa backrest & arms */}
        <mesh position={[0, 0.36, -dirZ * 0.15]} castShadow>
          <boxGeometry args={[0.62, 0.26, 0.08]} />
          <meshStandardMaterial color={sofaColor} normalMap={fabricNormalMap} roughness={0.86} />
        </mesh>
        {[-0.28, 0.28].map((ax, ai) => (
          <mesh key={ai} position={[ax, 0.28, 0]}>
            <boxGeometry args={[0.06, 0.18, 0.38]} />
            <meshStandardMaterial color={sofaColor} roughness={0.85} />
          </mesh>
        ))}
        {/* Stacked fluffy white towels on side */}
        <mesh position={[-0.16, 0.33, 0.02]}>
          <boxGeometry args={[0.2, 0.045, 0.22]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.92} />
        </mesh>
        <mesh position={[0.14, 0.335, 0.02]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 0.22, 10]} />
          <meshStandardMaterial color="#2B7A78" roughness={0.9} />
        </mesh>
      </group>

      {/* Walnut Writing Desk, Vanity Mirror & Guest Welcome Folder */}
      <group position={[0.68, 0, dirZ * 1.26]}>
        <mesh position={[0, 0.58, 0]} castShadow>
          <boxGeometry args={[0.44, 0.05, 0.56]} />
          <meshStandardMaterial color="#8B5A36" roughness={0.65} />
        </mesh>
        {[-0.22, 0.22].map((dz, di) => (
          <mesh key={di} position={[0, 0.29, dz]}>
            <boxGeometry args={[0.4, 0.56, 0.04]} />
            <meshStandardMaterial color="#6F4428" roughness={0.7} />
          </mesh>
        ))}
        <mesh position={[0.2, 1.02, 0]} rotation={[0, Math.PI / 2, 0]}>
          <cylinderGeometry args={[0.2, 0.2, 0.03, 18]} />
          <meshStandardMaterial color="#C89E4C" metalness={0.75} roughness={0.26} />
        </mesh>
        <mesh position={[0.19, 1.02, 0]} rotation={[0, Math.PI / 2, 0]}>
          <cylinderGeometry args={[0.17, 0.17, 0.035, 18]} />
          <meshStandardMaterial color="#D8EEF2" metalness={0.88} roughness={0.08} />
        </mesh>
        <mesh position={[-0.04, 0.62, 0.06]} rotation={[0, 0.15, 0]}>
          <boxGeometry args={[0.18, 0.02, 0.24]} />
          <meshStandardMaterial color="#1D3549" roughness={0.7} />
        </mesh>
        <mesh position={[0.08, 0.72, -0.16]}>
          <cylinderGeometry args={[0.045, 0.07, 0.14, 10]} />
          <meshStandardMaterial
            color="#FFE5A0"
            emissive="#FFB245"
            emissiveIntensity={1.15 + lanternIntensity * 1.4}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* Framed Vintage Travel Poster Artwork */}
      <group position={[-0.89, 1.16, dirZ * 2.02]} rotation={[0, Math.PI / 2, 0]}>
        <mesh>
          <boxGeometry args={[0.62, 0.5, 0.03]} />
          <meshStandardMaterial color="#C89E4C" metalness={0.6} roughness={0.32} />
        </mesh>
        <mesh position={[0, 0, 0.018]}>
          <planeGeometry args={[0.54, 0.42]} />
          <meshStandardMaterial color="#F6EEDF" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.04, 0.022]}>
          <circleGeometry args={[0.12, 16]} />
          <meshStandardMaterial color="#D95D39" roughness={0.75} />
        </mesh>
        <mesh position={[0, -0.1, 0.022]}>
          <planeGeometry args={[0.48, 0.14]} />
          <meshStandardMaterial color="#2B7A78" roughness={0.75} />
        </mesh>
      </group>

      {/* Corridor Stateroom Doorway & Brass Sconce */}
      <group position={[0, 0, dirZ * 0.9]}>
        <mesh position={[-0.64, 0.86, 0]} castShadow>
          <boxGeometry args={[0.6, 1.72, 0.09]} />
          <meshStandardMaterial color="#9E673E" roughness={0.7} />
        </mesh>
        <mesh position={[0.64, 0.86, 0]} castShadow>
          <boxGeometry args={[0.6, 1.72, 0.09]} />
          <meshStandardMaterial color="#9E673E" roughness={0.7} />
        </mesh>
        <mesh position={[0, 1.58, 0]} castShadow>
          <boxGeometry args={[0.68, 0.28, 0.09]} />
          <meshStandardMaterial color="#9E673E" roughness={0.7} />
        </mesh>
        <group position={[-0.34, 0.72, 0]} rotation={[0, dirZ * 0.45, 0]}>
          <mesh position={[0.3, 0, 0]} castShadow>
            <boxGeometry args={[0.58, 1.42, 0.05]} />
            <meshStandardMaterial color="#7B4C2E" roughness={0.66} />
          </mesh>
          <mesh position={[0.52, 0, -dirZ * 0.04]}>
            <sphereGeometry args={[0.026, 8, 8]} />
            <meshStandardMaterial color="#C89E4C" metalness={0.75} roughness={0.28} />
          </mesh>
        </group>
        <mesh position={[0.52, 1.24, -dirZ * 0.08]}>
          <sphereGeometry args={[0.065, 10, 10]} />
          <meshStandardMaterial
            color="#FFE5A0"
            emissive="#FFB245"
            emissiveIntensity={1.25 + lanternIntensity * 1.5}
            toneMapped={false}
          />
        </mesh>
      </group>
    </group>
  );
}
