import type { PBRTextureSet } from './proceduralTextures';

interface CoastalBackgroundProps {
  lanternIntensity: number;
  stonePBR: Omit<PBRTextureSet, 'map'>;
  teakPBR: PBRTextureSet;
  isDark: boolean;
}

function CoastalCypress({ pos, scale = 1 }: { pos: [number, number, number]; scale?: number }) {
  return (
    <group position={pos} scale={scale}>
      <mesh position={[0, 0.7, 0]}>
        <cylinderGeometry args={[0.1, 0.16, 1.4, 7]} />
        <meshStandardMaterial color="#5E4634" roughness={0.92} />
      </mesh>
      <mesh position={[0, 1.75, 0]}>
        <coneGeometry args={[0.72, 1.9, 8]} />
        <meshStandardMaterial color="#3B5B46" roughness={0.9} />
      </mesh>
      <mesh position={[0.15, 2.35, -0.08]}>
        <coneGeometry args={[0.52, 1.35, 8]} />
        <meshStandardMaterial color="#486B53" roughness={0.9} />
      </mesh>
    </group>
  );
}

function HarborVilla({
  pos,
  size = [2.2, 1.5, 1.8],
  wallColor = '#EDE3D1',
  roofColor = '#B55B42',
  rotY = 0,
  lanternIntensity,
}: {
  pos: [number, number, number];
  size?: [number, number, number];
  wallColor?: string;
  roofColor?: string;
  rotY?: number;
  lanternIntensity: number;
}) {
  const [w, h, d] = size;
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      {/* Main stucco facade */}
      <mesh position={[0, h * 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial color={wallColor} roughness={0.86} />
      </mesh>
      {/* Stone base plinth */}
      <mesh position={[0, 0.16, 0]}>
        <boxGeometry args={[w + 0.08, 0.32, d + 0.08]} />
        <meshStandardMaterial color="#8B8275" roughness={0.92} />
      </mesh>
      {/* Pitched terracotta roof */}
      <mesh position={[0, h + 0.4, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[Math.max(w, d) * 0.78, 0.85, 4]} />
        <meshStandardMaterial color={roofColor} roughness={0.78} />
      </mesh>
      {/* Chimneys */}
      <mesh position={[w * 0.25, h + 0.65, -d * 0.15]}>
        <boxGeometry args={[0.24, 0.5, 0.24]} />
        <meshStandardMaterial color="#D8CDBB" roughness={0.88} />
      </mesh>
      {/* Lit harbor windows */}
      {[-w * 0.26, w * 0.26].map((wx, wi) => (
        <mesh key={wi} position={[wx, h * 0.56, d * 0.51]}>
          <boxGeometry args={[0.34, 0.44, 0.04]} />
          <meshStandardMaterial
            color="#FFE29A"
            emissive="#FFB245"
            emissiveIntensity={0.25 + lanternIntensity * 1.35}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Detailed geometric background islands:
 * 1. Isle of Maris Harbor Town, Marina Pier, Moored Boats & Octagonal Beacon Point Lighthouse
 * 2. Port Aurelia Departure Breakwater & Harbor Town across the Azure Sound
 */
export function CoastalBackground({
  lanternIntensity,
  stonePBR,
  teakPBR,
  isDark,
}: CoastalBackgroundProps) {
  return (
    <group>
      {/* ==================== ISLE OF MARIS HEADLAND & HARBOR TOWN ==================== */}
      <group position={[-4, -0.2, -46]}>
        {/* Stratified coastal granite/limestone cliff shelves */}
        <mesh position={[0, 1.3, 0]} scale={[3.4, 0.52, 1.35]} receiveShadow>
          <cylinderGeometry args={[6.8, 7.6, 4.8, 12]} />
          <meshStandardMaterial
            color="#7E776B"
            normalMap={stonePBR.normalMap}
            roughnessMap={stonePBR.roughnessMap}
            roughness={0.92}
          />
        </mesh>
        <mesh position={[-3, 2.7, -1.5]} scale={[2.6, 0.48, 1.15]} receiveShadow>
          <cylinderGeometry args={[5.4, 6.2, 4.4, 11]} />
          <meshStandardMaterial color="#586B56" roughness={0.94} />
        </mesh>
        <mesh position={[16.5, 1.1, 3.8]} scale={[2.4, 0.45, 1.15]} receiveShadow>
          <cylinderGeometry args={[5.6, 6.4, 4.0, 11]} />
          <meshStandardMaterial
            color="#777165"
            normalMap={stonePBR.normalMap}
            roughness={0.92}
          />
        </mesh>
        <mesh position={[-19, 1.1, 2.8]} scale={[2.1, 0.42, 1.0]} receiveShadow>
          <cylinderGeometry args={[5.2, 6.0, 3.8, 10]} />
          <meshStandardMaterial color="#4D6654" roughness={0.94} />
        </mesh>

        {/* Sandy cove beach & stone harbor seawall */}
        <mesh position={[0, 0.35, 7.4]} receiveShadow>
          <boxGeometry args={[24, 0.5, 2.8]} />
          <meshStandardMaterial color="#DFCCA8" roughness={0.95} />
        </mesh>
        <mesh position={[-5, 0.6, 8.6]} castShadow receiveShadow>
          <boxGeometry args={[14, 0.9, 1.1]} />
          <meshStandardMaterial
            color="#8F887D"
            normalMap={stonePBR.normalMap}
            roughnessMap={stonePBR.roughnessMap}
            roughness={0.9}
          />
        </mesh>

        {/* Mediterranean Harbor Town Villas & Clocktower */}
        <HarborVilla
          pos={[-9.5, 0.95, 7.4]}
          size={[2.6, 1.9, 2.0]}
          wallColor="#EFE6D5"
          roofColor="#B95D43"
          lanternIntensity={lanternIntensity}
        />
        <HarborVilla
          pos={[-6.4, 0.95, 7.2]}
          size={[2.1, 2.4, 1.8]}
          wallColor="#E5D0B1"
          roofColor="#A64E38"
          rotY={0.08}
          lanternIntensity={lanternIntensity}
        />
        <HarborVilla
          pos={[-3.6, 0.95, 7.3]}
          size={[2.5, 1.65, 2.0]}
          wallColor="#F4ECE0"
          roofColor="#C0684C"
          rotY={-0.06}
          lanternIntensity={lanternIntensity}
        />
        <HarborVilla
          pos={[-0.4, 0.95, 7.5]}
          size={[2.2, 1.8, 1.8]}
          wallColor="#E6DBC9"
          roofColor="#B55B42"
          lanternIntensity={lanternIntensity}
        />
        {/* Harbor Clocktower */}
        <group position={[-12.4, 0.95, 7.4]}>
          <mesh position={[0, 1.8, 0]} castShadow>
            <boxGeometry args={[1.35, 3.6, 1.35]} />
            <meshStandardMaterial color="#EFE6D5" roughness={0.85} />
          </mesh>
          <mesh position={[0, 3.9, 0]} rotation={[0, Math.PI / 4, 0]}>
            <coneGeometry args={[1.1, 1.1, 4]} />
            <meshStandardMaterial color="#344B5E" roughness={0.7} />
          </mesh>
          <mesh position={[0, 2.8, 0.7]}>
            <circleGeometry args={[0.36, 16]} />
            <meshStandardMaterial
              color="#FFF2CF"
              emissive="#FFB84D"
              emissiveIntensity={0.4 + lanternIntensity}
              toneMapped={false}
            />
          </mesh>
        </group>

        {/* Timber Marina Pier, Finger Docks & Moored Yachts */}
        <group position={[5.6, 0.52, 10.6]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[1.9, 0.35, 6.2]} />
            <meshStandardMaterial
              map={teakPBR.map}
              normalMap={teakPBR.normalMap}
              roughness={0.82}
            />
          </mesh>
          {/* Pier bollards & warm dockside lanterns */}
          {[-2.2, 0.2, 2.4].map((pz, pi) => (
            <group key={pi} position={[0.78, 0.55, pz]}>
              <mesh>
                <cylinderGeometry args={[0.04, 0.05, 0.85, 8]} />
                <meshStandardMaterial color="#1D3549" roughness={0.6} />
              </mesh>
              <mesh position={[0, 0.46, 0]}>
                <sphereGeometry args={[0.11, 10, 10]} />
                <meshStandardMaterial
                  color="#FFE5A0"
                  emissive="#FFB245"
                  emissiveIntensity={0.8 + lanternIntensity * 1.4}
                  toneMapped={false}
                />
              </mesh>
            </group>
          ))}
          {/* Two moored marina boats beside the timber pier */}
          {[-1.8, 1.8].map((bx, bi) => (
            <group key={bi} position={[bx, -0.18, 1.4]} rotation={[0, bi === 0 ? 0.15 : -0.12, 0]}>
              <mesh castShadow>
                <boxGeometry args={[0.85, 0.34, 2.4]} />
                <meshStandardMaterial color="#F5EFE4" roughness={0.55} />
              </mesh>
              <mesh position={[0, 0.26, -0.1]}>
                <boxGeometry args={[0.62, 0.24, 1.05]} />
                <meshStandardMaterial color="#243D52" roughness={0.45} />
              </mesh>
            </group>
          ))}
        </group>

        {/* Coastal Cypress & Pine Clusters */}
        <CoastalCypress pos={[-7.5, 3.6, 1.4]} scale={1.15} />
        <CoastalCypress pos={[-5.2, 4.0, -0.4]} scale={1.3} />
        <CoastalCypress pos={[-2.2, 4.1, -0.8]} scale={1.25} />
        <CoastalCypress pos={[2.8, 3.6, 1.6]} scale={1.05} />
        <CoastalCypress pos={[15.5, 2.4, 4.0]} scale={1.15} />
        <CoastalCypress pos={[18.2, 2.3, 3.1]} scale={0.95} />

        {/* Keeper's Stone Cottage */}
        <HarborVilla
          pos={[8.3, 3.55, 3.2]}
          size={[2.2, 1.35, 1.65]}
          wallColor="#F4ECE0"
          roofColor="#B95D43"
          lanternIntensity={lanternIntensity}
        />

        {/* Octagonal Architectural Beacon Point Lighthouse (beam mounted in DioramaSea) */}
        <group position={[11.2, 3.55, 2.5]}>
          {/* Stone octagonal plinth */}
          <mesh position={[0, 0.35, 0]}>
            <cylinderGeometry args={[1.28, 1.42, 0.72, 8]} />
            <meshStandardMaterial
              color="#8A8378"
              normalMap={stonePBR.normalMap}
              roughnessMap={stonePBR.roughnessMap}
              roughness={0.92}
            />
          </mesh>
          {/* Tapered octagonal lighthouse tower */}
          <mesh position={[0, 2.8, 0]} castShadow>
            <cylinderGeometry args={[0.66, 1.1, 4.6, 8]} />
            <meshStandardMaterial
              color="#F5EFE3"
              normalMap={stonePBR.normalMap}
              roughnessMap={stonePBR.roughnessMap}
              roughness={0.78}
            />
          </mesh>
          {/* Terracotta maritime daymark band */}
          <mesh position={[0, 2.8, 0]}>
            <cylinderGeometry args={[0.84, 0.96, 1.35, 8]} />
            <meshStandardMaterial color="#B9543B" roughness={0.72} />
          </mesh>
          {/* Recessed vertical lighthouse windows */}
          {[1.7, 3.9].map((wy, wi) => (
            <mesh key={wi} position={[0, wy, 0.85]}>
              <boxGeometry args={[0.24, 0.42, 0.12]} />
              <meshStandardMaterial
                color="#FFE5A0"
                emissive="#FFB245"
                emissiveIntensity={0.4 + lanternIntensity * 1.2}
                toneMapped={false}
              />
            </mesh>
          ))}
          {/* Corbelled gallery deck & brass rail */}
          <mesh position={[0, 5.05, 0]}>
            <cylinderGeometry args={[0.96, 0.68, 0.24, 16]} />
            <meshStandardMaterial color="#1D3549" roughness={0.62} />
          </mesh>
          <mesh position={[0, 5.36, 0]}>
            <torusGeometry args={[0.88, 0.035, 8, 20]} />
            <meshStandardMaterial color="#C89E4C" metalness={0.65} roughness={0.32} />
          </mesh>
          {/* Lantern housing cap */}
          <mesh position={[0, 6.18, 0]}>
            <coneGeometry args={[0.76, 0.8, 14]} />
            <meshStandardMaterial color="#1D3549" roughness={0.55} />
          </mesh>
          <mesh position={[0, 6.72, 0]}>
            <cylinderGeometry args={[0.02, 0.04, 0.42, 8]} />
            <meshStandardMaterial color="#C89E4C" metalness={0.7} />
          </mesh>
        </group>
      </group>

      {/* ==================== PORT AURELIA DEPARTURE BREAKWATER & HARBOR ==================== */}
      <group position={[-56, -0.2, 26]} rotation={[0, 0.55, 0]}>
        <mesh position={[0, 1.2, 0]} scale={[2.6, 0.48, 1.2]} receiveShadow>
          <cylinderGeometry args={[5.8, 6.6, 4.2, 11]} />
          <meshStandardMaterial
            color={isDark ? '#32424F' : '#736D62'}
            normalMap={stonePBR.normalMap}
            roughness={0.92}
          />
        </mesh>
        {/* Harbor stone breakwater arm & beacon */}
        <mesh position={[8.5, 0.42, -3.2]} castShadow receiveShadow>
          <boxGeometry args={[12, 0.82, 1.4]} />
          <meshStandardMaterial
            color="#8B8478"
            normalMap={stonePBR.normalMap}
            roughness={0.9}
          />
        </mesh>
        <mesh position={[14.2, 1.25, -3.2]}>
          <cylinderGeometry args={[0.28, 0.38, 1.4, 10]} />
          <meshStandardMaterial color="#F4ECE0" roughness={0.7} />
        </mesh>
        <mesh position={[14.2, 2.08, -3.2]}>
          <sphereGeometry args={[0.22, 10, 10]} />
          <meshStandardMaterial
            color="#66E096"
            emissive="#3EE07E"
            emissiveIntensity={1.4 + lanternIntensity * 1.4}
            toneMapped={false}
          />
        </mesh>
        <HarborVilla
          pos={[-2.4, 0.9, -4.4]}
          size={[2.6, 1.8, 1.9]}
          wallColor="#EFE6D5"
          roofColor="#B95D43"
          lanternIntensity={lanternIntensity}
        />
        <HarborVilla
          pos={[1.4, 0.9, -4.2]}
          size={[2.2, 2.1, 1.8]}
          wallColor="#E6D2B2"
          roofColor="#A64E38"
          lanternIntensity={lanternIntensity}
        />
        <CoastalCypress pos={[-5.2, 3.0, -0.5]} scale={1.1} />
        <CoastalCypress pos={[2.2, 3.1, 1.2]} scale={1.0} />
      </group>
    </group>
  );
}
