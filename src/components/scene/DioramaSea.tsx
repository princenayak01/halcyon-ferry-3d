import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, MeshReflectorMaterial } from '@react-three/drei';
import type { MeshReflectorMaterial as MeshReflectorMaterialImpl } from '@react-three/drei/materials/MeshReflectorMaterial';
import * as THREE from 'three';
import type { SailingTheme } from '../../types/ferry';
import { createOceanWaterPBR, createStonePBR, createTeakPBR } from './proceduralTextures';
import { createSailboatHullGeometry } from './vesselGeometry';
import {
  VOLUMETRIC_BEAM_FRAG,
  VOLUMETRIC_BEAM_VERT,
  VolumetricAtmosphere,
} from './VolumetricAtmosphere';
import { CoastalBackground } from './CoastalBackground';

interface DioramaSeaProps {
  theme: SailingTheme;
}

const SKY_VERT = `
  varying vec3 vWorldPosition;
  void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPosition.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const SKY_FRAG = `
  uniform vec3 uTopColor;
  uniform vec3 uMidColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform float uSunDisc;
  varying vec3 vWorldPosition;

  void main() {
    vec3 dir = normalize(vWorldPosition);
    float h = clamp(dir.y, 0.0, 1.0);
    vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h));
    col = mix(col, uTopColor, smoothstep(0.25, 0.85, h));

    float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
    col += uSunColor * pow(sunAmt, 14.0) * 0.26;
    float disc = smoothstep(0.9965, 0.998, sunAmt);
    col = mix(col, uSunColor * 1.45, disc * uSunDisc);

    gl_FragColor = vec4(col, 1.0);
  }
`;

export function DioramaSea({ theme }: DioramaSeaProps) {
  const { scene } = useThree();
  const dirLightRef = useRef<THREE.DirectionalLight>(null);
  const ambientRef = useRef<THREE.AmbientLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const seaMeshRef = useRef<THREE.Mesh>(null);
  const seaMatRef = useRef<MeshReflectorMaterialImpl>(null);
  const lighthouseBeamRef = useRef<THREE.Group>(null);
  const lighthouseGlowRef = useRef<THREE.MeshStandardMaterial>(null);
  const gullsRef = useRef<THREE.Group>(null);
  const islandGroupRef = useRef<THREE.Group>(null);
  const buoysGroupRef = useRef<THREE.Group>(null);
  const sailboatsRef = useRef<THREE.Group>(null);
  const wakeRef = useRef<THREE.Group>(null);
  const cloudsRef = useRef<THREE.Group>(null);

  const sailboatHullGeo = useMemo(() => createSailboatHullGeometry(), []);
  const waterPBR = useMemo(() => createOceanWaterPBR(), []);
  const stonePBR = useMemo(() => createStonePBR(), []);
  const teakPBR = useMemo(() => createTeakPBR(), []);

  const skyUniforms = useMemo(
    () => ({
      uTopColor: { value: new THREE.Color(theme.skyTop) },
      uMidColor: { value: new THREE.Color(theme.skyMid) },
      uHorizonColor: { value: new THREE.Color(theme.skyHorizon) },
      uSunDir: { value: new THREE.Vector3(...theme.sunPosition).normalize() },
      uSunColor: { value: new THREE.Color(theme.sunColor) },
      uSunDisc: { value: 0.95 },
    }),
    []
  );

  const clouds = useMemo(
    () => [
      { pos: [-34, 18, -42] as [number, number, number], scale: 1.4 },
      { pos: [12, 22, -52] as [number, number, number], scale: 1.8 },
      { pos: [48, 17, -38] as [number, number, number], scale: 1.2 },
      { pos: [-52, 20, 12] as [number, number, number], scale: 1.5 },
      { pos: [44, 21, 32] as [number, number, number], scale: 1.35 },
      { pos: [-18, 24, 48] as [number, number, number], scale: 1.6 },
    ],
    []
  );

  const targetColors = useMemo(
    () => ({
      top: new THREE.Color(),
      mid: new THREE.Color(),
      hor: new THREE.Color(),
      sun: new THREE.Color(),
      sea: new THREE.Color(),
      amb: new THREE.Color(),
      hSky: new THREE.Color(),
      hGnd: new THREE.Color(),
      fog: new THREE.Color(),
      sunPos: new THREE.Vector3(),
      cloud: new THREE.Color(),
    }),
    []
  );

  const cloudMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: theme.cloudColor,
        roughness: 0.95,
        metalness: 0,
      }),
    []
  );

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const lerpRate = Math.min(1, delta * 2.2);

    targetColors.top.set(theme.skyTop);
    targetColors.mid.set(theme.skyMid);
    targetColors.hor.set(theme.skyHorizon);
    targetColors.sun.set(theme.sunColor);
    targetColors.sea.set(theme.seaDeep);
    targetColors.amb.set(theme.ambientColor);
    targetColors.hSky.set(theme.hemiSky);
    targetColors.hGnd.set(theme.hemiGround);
    targetColors.fog.set(theme.fogColor);
    targetColors.cloud.set(theme.cloudColor);
    targetColors.sunPos.set(...theme.sunPosition);

    skyUniforms.uTopColor.value.lerp(targetColors.top, lerpRate);
    skyUniforms.uMidColor.value.lerp(targetColors.mid, lerpRate);
    skyUniforms.uHorizonColor.value.lerp(targetColors.hor, lerpRate);
    skyUniforms.uSunColor.value.lerp(targetColors.sun, lerpRate);
    skyUniforms.uSunDir.value.lerp(targetColors.sunPos.clone().normalize(), lerpRate);
    cloudMat.color.lerp(targetColors.cloud, lerpRate);

    if (seaMatRef.current) {
      seaMatRef.current.color.lerp(targetColors.sea, lerpRate);
    }

    if (dirLightRef.current) {
      dirLightRef.current.color.lerp(targetColors.sun, lerpRate);
      dirLightRef.current.intensity = THREE.MathUtils.lerp(
        dirLightRef.current.intensity,
        theme.sunIntensity,
        lerpRate
      );
      dirLightRef.current.position.lerp(targetColors.sunPos, lerpRate);
    }

    if (ambientRef.current) {
      ambientRef.current.color.lerp(targetColors.amb, lerpRate);
      ambientRef.current.intensity = THREE.MathUtils.lerp(
        ambientRef.current.intensity,
        theme.ambientIntensity,
        lerpRate
      );
    }

    if (hemiRef.current) {
      hemiRef.current.color.lerp(targetColors.hSky, lerpRate);
      hemiRef.current.groundColor.lerp(targetColors.hGnd, lerpRate);
    }

    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.lerp(targetColors.fog, lerpRate);
      const targetDensity = theme.isDark
        ? 0.011
        : theme.lanternIntensity > 0.8
          ? 0.0095
          : 0.0068;
      scene.fog.density = THREE.MathUtils.lerp(scene.fog.density, targetDensity, lerpRate);
    } else if (scene.fog instanceof THREE.Fog) {
      scene.fog.color.lerp(targetColors.fog, lerpRate);
      scene.fog.near = THREE.MathUtils.lerp(scene.fog.near, theme.fogNear, lerpRate);
      scene.fog.far = THREE.MathUtils.lerp(scene.fog.far, theme.fogFar, lerpRate);
    }

    // Scroll ocean PBR ripple normal, roughness & planar distortion maps aft
    waterPBR.normalMap.offset.x = (t * 0.085) % 1;
    waterPBR.normalMap.offset.y = (t * 0.03) % 1;
    waterPBR.roughnessMap.offset.copy(waterPBR.normalMap.offset);
    waterPBR.distortionMap.offset.x = (t * 0.065) % 1;
    waterPBR.distortionMap.offset.y = (t * 0.024) % 1;

    if (seaMatRef.current) {
      const targetStrength = theme.isDark ? 1.25 : theme.lanternIntensity > 0.8 ? 0.95 : 0.72;
      seaMatRef.current.mixStrength = THREE.MathUtils.lerp(
        seaMatRef.current.mixStrength,
        targetStrength,
        lerpRate
      );
    }

    if (buoysGroupRef.current) {
      buoysGroupRef.current.children.forEach((child, idx) => {
        const speed = 3.2;
        const span = 120;
        const startX = 55 - idx * 36;
        const x = ((((startX - t * speed) % span) + span) % span) - span * 0.5;
        child.position.x = x;
        child.position.y = Math.sin(t * 2.2 + idx * 1.7) * 0.16 - 0.05;
        child.rotation.z = Math.sin(t * 1.9 + idx) * 0.12;
        child.rotation.x = Math.cos(t * 1.5 + idx) * 0.09;
      });
    }

    if (sailboatsRef.current) {
      sailboatsRef.current.children.forEach((boat, idx) => {
        const dir = idx % 2 === 0 ? -1 : 1;
        const span = 140;
        const baseOffset = idx === 0 ? 32 : -26;
        const bx = ((((baseOffset + t * 1.15 * dir) % span) + span) % span) - span * 0.5;
        boat.position.x = bx;
        boat.position.y = Math.sin(t * 1.7 + idx * 2) * 0.1 + 0.05;
        boat.rotation.x = (idx % 2 === 0 ? 0.09 : -0.09) + Math.sin(t * 1.4 + idx) * 0.03;
      });
    }

    if (islandGroupRef.current) {
      islandGroupRef.current.position.x = 0;
    }

    if (lighthouseBeamRef.current) {
      lighthouseBeamRef.current.rotation.y = t * 0.85;
      lighthouseBeamRef.current.visible = theme.lanternIntensity > 0.35;
    }
    if (lighthouseGlowRef.current) {
      lighthouseGlowRef.current.emissiveIntensity = 1.4 + theme.lanternIntensity * 1.8;
    }

    if (wakeRef.current) {
      wakeRef.current.children.forEach((band, idx) => {
        const pulse = (t * 1.6 + idx * 0.33) % 1;
        band.position.x = -9.6 - pulse * 14;
        band.scale.set(1 + pulse * 1.4, 1, 1 + pulse * 0.9);
        const mat = (band as THREE.Mesh).material as THREE.MeshBasicMaterial;
        mat.opacity = (1 - pulse) * 0.58;
      });
    }

    // Articulated diorama seagulls with bent wing flapping
    if (gullsRef.current) {
      gullsRef.current.children.forEach((gull, idx) => {
        const angle = t * 0.38 + idx * 1.3;
        const radius = 11 + idx * 2.4;
        gull.position.x = Math.cos(angle) * radius * 1.2;
        gull.position.z = Math.sin(angle) * radius * 0.72 - 2;
        gull.position.y = 6.2 + Math.sin(t * 2.6 + idx * 2) * 0.45;
        gull.rotation.y = -angle + Math.PI * 0.5;
        const leftWing = gull.children[2];
        const rightWing = gull.children[3];
        if (leftWing && rightWing) {
          const flap = Math.sin(t * 8.5 + idx * 1.7) * 0.38;
          leftWing.rotation.z = flap;
          rightWing.rotation.z = -flap;
        }
      });
    }

    if (cloudsRef.current) {
      cloudsRef.current.children.forEach((cloud, idx) => {
        cloud.position.y += Math.sin(t * 0.5 + idx) * 0.002;
      });
    }
  });

  const lighthouseBeamUniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color('#FFE5A3') },
      uIntensity: { value: 0.24 },
    }),
    []
  );

  return (
    <>
      <fogExp2 attach="fog" args={[theme.fogColor, 0.0068]} />
      <VolumetricAtmosphere theme={theme} />

      {/* Lightweight Procedural Coastal IBL Environment */}
      <Environment resolution={64}>
        <mesh scale={50}>
          <sphereGeometry args={[1, 16, 12]} />
          <meshBasicMaterial color="#A9CFD9" side={THREE.BackSide} />
        </mesh>
        <Lightformer
          form="rect"
          intensity={1.3}
          color="#FFF3DB"
          scale={[36, 16, 1]}
          position={[0, 22, -14]}
          rotation={[Math.PI / 3, 0, 0]}
        />
      </Environment>

      <ambientLight ref={ambientRef} color={theme.ambientColor} intensity={theme.ambientIntensity} />
      <hemisphereLight ref={hemiRef} args={[theme.hemiSky, theme.hemiGround, 0.72]} />
      <directionalLight
        ref={dirLightRef}
        position={theme.sunPosition}
        intensity={theme.sunIntensity}
        color={theme.sunColor}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={5}
        shadow-camera-far={90}
        shadow-camera-left={-20}
        shadow-camera-right={20}
        shadow-camera-top={20}
        shadow-camera-bottom={-20}
        shadow-bias={-0.0005}
      />

      {/* Vintage poster gradient sky dome */}
      <mesh scale={190}>
        <sphereGeometry args={[1, 32, 24]} />
        <shaderMaterial
          side={THREE.BackSide}
          depthWrite={false}
          uniforms={skyUniforms}
          vertexShader={SKY_VERT}
          fragmentShader={SKY_FRAG}
        />
      </mesh>

      {/* Tactile diorama puffy clouds */}
      <group ref={cloudsRef}>
        {clouds.map((c, idx) => (
          <group key={idx} position={c.pos} scale={c.scale}>
            <mesh material={cloudMat} position={[0, 0, 0]}>
              <sphereGeometry args={[2.2, 14, 12]} />
            </mesh>
            <mesh material={cloudMat} position={[-1.9, -0.35, 0.3]}>
              <sphereGeometry args={[1.6, 12, 10]} />
            </mesh>
            <mesh material={cloudMat} position={[2.0, -0.4, -0.2]}>
              <sphereGeometry args={[1.7, 12, 10]} />
            </mesh>
            <mesh material={cloudMat} position={[0.4, -0.5, 1.1]}>
              <sphereGeometry args={[1.4, 12, 10]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Real-time Planar Reflections Ocean Plane with Rippled Distortion & PBR Normal Map */}
      <mesh
        ref={seaMeshRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[240, 240]} />
        <MeshReflectorMaterial
          ref={seaMatRef}
          resolution={1024}
          blur={[260, 60]}
          mixBlur={0.78}
          mixStrength={0.72}
          mixContrast={1.08}
          mirror={0.45}
          depthScale={0.4}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.4}
          distortionMap={waterPBR.distortionMap}
          distortion={0.48}
          color={theme.seaDeep}
          normalMap={waterPBR.normalMap}
          normalScale={new THREE.Vector2(0.24, 0.24)}
          roughnessMap={waterPBR.roughnessMap}
          roughness={0.58}
          metalness={0.18}
        />
      </mesh>

      {/* Twin catamaran stern wakes */}
      <group ref={wakeRef}>
        {[0, 1, 2, 3, 4, 5].map((idx) => (
          <mesh
            key={idx}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[-10 - idx * 2.2, 0.04, idx % 2 === 0 ? -2.7 : 2.7]}
          >
            <ringGeometry args={[0.35, 0.85, 18]} />
            <meshBasicMaterial
              color={theme.foamColor}
              transparent
              opacity={0.45}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>

      {/* Lattice-Framed Vintage Harbor Bell Buoys */}
      <group ref={buoysGroupRef}>
        {[
          { z: -15, color: '#D95D39' },
          { z: 16, color: '#2B7A78' },
          { z: -22, color: '#E8A838' },
        ].map((b, i) => (
          <group key={i} position={[20 - i * 28, 0, b.z]}>
            {/* Double foam ripple */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
              <ringGeometry args={[0.78, 1.18, 22]} />
              <meshBasicMaterial color={theme.foamColor} transparent opacity={0.55} />
            </mesh>
            {/* Buoy drum skirt */}
            <mesh position={[0, 0.24, 0]} castShadow>
              <cylinderGeometry args={[0.62, 0.74, 0.56, 14]} />
              <meshStandardMaterial color={b.color} roughness={0.62} />
            </mesh>
            {/* Contrast collar band */}
            <mesh position={[0, 0.54, 0]}>
              <cylinderGeometry args={[0.56, 0.62, 0.1, 14]} />
              <meshStandardMaterial color="#FAF4E8" roughness={0.65} />
            </mesh>
            {/* Tripod lattice legs */}
            {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((ang, li) => (
              <mesh
                key={li}
                position={[Math.cos(ang) * 0.28, 1.05, Math.sin(ang) * 0.28]}
                rotation={[Math.sin(ang) * 0.22, 0, -Math.cos(ang) * 0.22]}
              >
                <cylinderGeometry args={[0.03, 0.035, 1.02, 6]} />
                <meshStandardMaterial color="#F5EDE0" roughness={0.6} />
              </mesh>
            ))}
            {/* Hanging brass bell inside lattice */}
            <mesh position={[0, 1.02, 0]}>
              <coneGeometry args={[0.16, 0.22, 12]} />
              <meshStandardMaterial color="#C89E4C" metalness={0.7} roughness={0.3} />
            </mesh>
            {/* Beacon lamp housing */}
            <mesh position={[0, 1.62, 0]}>
              <sphereGeometry args={[0.16, 12, 12]} />
              <meshStandardMaterial
                color="#FFD37A"
                emissive="#FFB74D"
                emissiveIntensity={1.3 + theme.lanternIntensity * 1.6}
                toneMapped={false}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* Distant Vintage Sailboats Gliding Across the Sound */}
      <group ref={sailboatsRef}>
        {[
          { z: -29, scale: 1.0, rot: 0 },
          { z: 28, scale: 0.85, rot: Math.PI },
        ].map((sb, idx) => (
          <group key={idx} position={[0, 0.05, sb.z]} scale={sb.scale} rotation={[0, sb.rot, 0]}>
            <mesh geometry={sailboatHullGeo} castShadow>
              <meshStandardMaterial color="#F4ECDC" roughness={0.65} />
            </mesh>
            <mesh position={[0.15, 0.32, 0]}>
              <boxGeometry args={[2.1, 0.06, 0.85]} />
              <meshStandardMaterial color="#9E673E" roughness={0.78} />
            </mesh>
            {/* Mast */}
            <mesh position={[0.1, 2.2, 0]}>
              <cylinderGeometry args={[0.04, 0.055, 3.8, 8]} />
              <meshStandardMaterial color="#7B4E2D" roughness={0.75} />
            </mesh>
            {/* Cream Mainsail */}
            <mesh position={[-0.45, 2.1, 0]} rotation={[0, 0, -0.04]}>
              <coneGeometry args={[1.05, 3.1, 3]} />
              <meshStandardMaterial color="#FAF3E6" roughness={0.9} />
            </mesh>
            {/* Terracotta Pennant */}
            <mesh position={[0.1, 4.05, 0]}>
              <boxGeometry args={[0.36, 0.14, 0.03]} />
              <meshStandardMaterial color="#D95D39" roughness={0.8} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Detailed Architectural Coastal Background: Isle of Maris Harbor Town & Port Aurelia */}
      <group ref={islandGroupRef}>
        <CoastalBackground
          lanternIntensity={theme.lanternIntensity}
          stonePBR={stonePBR}
          teakPBR={teakPBR}
          isDark={theme.isDark}
        />
        {/* Lighthouse Glowing Lantern & Volumetric Beam mounted at Beacon Point */}
        <group position={[7.2, 8.9, -43.5]}>
          <mesh>
            <cylinderGeometry args={[0.58, 0.58, 0.85, 14]} />
            <meshStandardMaterial
              ref={lighthouseGlowRef}
              color="#FFE29A"
              emissive="#FFB84D"
              emissiveIntensity={1.6}
              toneMapped={false}
            />
          </mesh>
          <group ref={lighthouseBeamRef}>
            <mesh position={[9.5, -0.35, 0]} rotation={[0, 0, Math.PI / 2]}>
              <coneGeometry args={[2.7, 19, 20, 1, true]} />
              <shaderMaterial
                transparent
                depthWrite={false}
                side={THREE.DoubleSide}
                blending={THREE.AdditiveBlending}
                uniforms={lighthouseBeamUniforms}
                vertexShader={VOLUMETRIC_BEAM_VERT}
                fragmentShader={VOLUMETRIC_BEAM_FRAG}
              />
            </mesh>
          </group>
        </group>
      </group>

      {/* Articulated Diorama Seagulls */}
      <group ref={gullsRef}>
        {[0, 1, 2, 3, 4].map((idx) => (
          <group key={idx} scale={0.58}>
            {/* Body */}
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <capsuleGeometry args={[0.13, 0.46, 5, 10]} />
              <meshStandardMaterial color="#FAF5EB" roughness={0.7} />
            </mesh>
            {/* Orange beak & tail fan */}
            <group>
              <mesh position={[0.38, 0.02, 0]} rotation={[0, 0, -Math.PI / 2]}>
                <coneGeometry args={[0.045, 0.18, 8]} />
                <meshStandardMaterial color="#E68A3E" roughness={0.6} />
              </mesh>
              <mesh position={[-0.35, 0.02, 0]} rotation={[0, 0, 0.12]}>
                <boxGeometry args={[0.24, 0.03, 0.28]} />
                <meshStandardMaterial color="#EAE2D2" roughness={0.75} />
              </mesh>
            </group>
            {/* Articulated Left Wing (inner + swept outer tip) */}
            <group position={[0.04, 0.05, -0.1]}>
              <mesh position={[0, 0, -0.32]} rotation={[0.08, -0.14, 0]}>
                <boxGeometry args={[0.26, 0.035, 0.54]} />
                <meshStandardMaterial color="#F2ECE0" roughness={0.7} />
              </mesh>
              <mesh position={[-0.08, 0.02, -0.78]} rotation={[-0.12, -0.32, 0]}>
                <boxGeometry args={[0.18, 0.03, 0.46]} />
                <meshStandardMaterial color="#6C7680" roughness={0.7} />
              </mesh>
            </group>
            {/* Articulated Right Wing */}
            <group position={[0.04, 0.05, 0.1]}>
              <mesh position={[0, 0, 0.32]} rotation={[-0.08, 0.14, 0]}>
                <boxGeometry args={[0.26, 0.035, 0.54]} />
                <meshStandardMaterial color="#F2ECE0" roughness={0.7} />
              </mesh>
              <mesh position={[-0.08, 0.02, 0.78]} rotation={[0.12, 0.32, 0]}>
                <boxGeometry args={[0.18, 0.03, 0.46]} />
                <meshStandardMaterial color="#6C7680" roughness={0.7} />
              </mesh>
            </group>
          </group>
        ))}
      </group>
    </>
  );
}
