import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { SailingTheme } from '../../types/ferry';

interface VolumetricAtmosphereProps {
  theme: SailingTheme;
}

const MIST_VERT = `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const MIST_FRAG = `
  uniform float uTime;
  uniform vec3 uMistColor;
  uniform vec3 uSunColor;
  uniform vec3 uSunDir;
  uniform float uOpacity;
  varying vec2 vUv;
  varying vec3 vWorldPos;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p *= 2.05;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 flowUv = vUv * vec2(3.6, 1.6) + vec2(uTime * 0.035, sin(uTime * 0.12) * 0.04);
    float n = fbm(flowUv);
    // Soft feathered edges on all sides
    float edgeX = smoothstep(0.0, 0.24, vUv.x) * (1.0 - smoothstep(0.76, 1.0, vUv.x));
    float edgeY = smoothstep(0.0, 0.3, vUv.y) * (1.0 - smoothstep(0.45, 1.0, vUv.y));
    float density = smoothstep(0.28, 0.78, n) * edgeX * edgeY;

    // Forward Mie sun scattering inside the mist
    vec3 viewDir = normalize(vWorldPos - cameraPosition);
    float scatter = pow(max(dot(viewDir, normalize(uSunDir)), 0.0), 4.0);
    vec3 col = mix(uMistColor, uSunColor, scatter * 0.55);

    gl_FragColor = vec4(col, density * uOpacity);
  }
`;

export const VOLUMETRIC_BEAM_VERT = `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const VOLUMETRIC_BEAM_FRAG = `
  uniform vec3 uColor;
  uniform float uIntensity;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec2 vUv;

  void main() {
    vec3 viewDir = normalize(vViewPos);
    // Soft Fresnel attenuation so cone silhouette dissolves smoothly
    float fresnel = pow(abs(dot(normalize(vNormal), viewDir)), 1.9);
    // Fade out toward tip (vUv.y: 0 at wide base, 1 at apex)
    float along = smoothstep(0.0, 0.35, vUv.y) * (1.0 - smoothstep(0.82, 1.0, vUv.y));
    float alpha = fresnel * along * uIntensity;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

export function VolumetricAtmosphere({ theme }: VolumetricAtmosphereProps) {
  const mistUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uMistColor: { value: new THREE.Color(theme.fogColor) },
      uSunColor: { value: new THREE.Color(theme.sunColor) },
      uSunDir: { value: new THREE.Vector3(...theme.sunPosition).normalize() },
      uOpacity: { value: 0.24 },
    }),
    []
  );

  const shaftUniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color(theme.sunColor) },
      uIntensity: { value: 0.08 },
    }),
    []
  );

  const targetMist = useMemo(() => new THREE.Color(), []);
  const targetSun = useMemo(() => new THREE.Color(), []);
  const targetSunDir = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const rate = Math.min(1, delta * 2.2);

    mistUniforms.uTime.value = t;
    targetMist.set(theme.fogColor);
    targetSun.set(theme.sunColor);
    targetSunDir.set(...theme.sunPosition).normalize();

    mistUniforms.uMistColor.value.lerp(targetMist, rate);
    mistUniforms.uSunColor.value.lerp(targetSun, rate);
    mistUniforms.uSunDir.value.lerp(targetSunDir, rate);

    const targetMistOpacity = theme.isDark ? 0.16 : theme.lanternIntensity > 0.8 ? 0.26 : 0.2;
    mistUniforms.uOpacity.value = THREE.MathUtils.lerp(
      mistUniforms.uOpacity.value,
      targetMistOpacity,
      rate
    );

    shaftUniforms.uColor.value.lerp(targetSun, rate);
    const targetShaftInt = theme.isDark ? 0.035 : theme.lanternIntensity > 0.8 ? 0.11 : 0.075;
    shaftUniforms.uIntensity.value = THREE.MathUtils.lerp(
      shaftUniforms.uIntensity.value,
      targetShaftInt,
      rate
    );
  });

  const mistLayers = useMemo(
    () => [
      { pos: [-16, 1.9, -20] as [number, number, number], size: [64, 5.2] as [number, number], rotY: 0.08 },
      { pos: [14, 2.2, -32] as [number, number, number], size: [78, 6.4] as [number, number], rotY: -0.05 },
      { pos: [-6, 2.5, -43] as [number, number, number], size: [92, 7.6] as [number, number], rotY: 0.02 },
      { pos: [8, 1.8, 22] as [number, number, number], size: [68, 4.8] as [number, number], rotY: Math.PI + 0.06 },
    ],
    []
  );

  const shafts = useMemo(
    () => [
      { pos: [-26, 13, -34] as [number, number, number], rot: [0.18, 0, -0.46] as [number, number, number], scale: 1.0 },
      { pos: [-8, 15, -40] as [number, number, number], rot: [0.16, 0, -0.42] as [number, number, number], scale: 1.25 },
      { pos: [14, 13.5, -36] as [number, number, number], rot: [0.14, 0, -0.48] as [number, number, number], scale: 0.95 },
    ],
    []
  );

  return (
    <group>
      {/* Drifting Volumetric Coastal Sea-Mist Banks */}
      {mistLayers.map((layer, idx) => (
        <mesh key={idx} position={layer.pos} rotation={[0, layer.rotY, 0]}>
          <planeGeometry args={layer.size} />
          <shaderMaterial
            transparent
            depthWrite={false}
            side={THREE.DoubleSide}
            uniforms={mistUniforms}
            vertexShader={MIST_VERT}
            fragmentShader={MIST_FRAG}
          />
        </mesh>
      ))}

      {/* Soft Atmospheric Volumetric Sunbeams / God-Ray Shafts */}
      {shafts.map((s, idx) => (
        <mesh key={idx} position={s.pos} rotation={s.rot} scale={s.scale}>
          <cylinderGeometry args={[2.2, 7.5, 28, 20, 1, true]} />
          <shaderMaterial
            transparent
            depthWrite={false}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
            uniforms={shaftUniforms}
            vertexShader={VOLUMETRIC_BEAM_VERT}
            fragmentShader={VOLUMETRIC_BEAM_FRAG}
          />
        </mesh>
      ))}
    </group>
  );
}
