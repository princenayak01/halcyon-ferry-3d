import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import type { SailTimeId } from '../../types/ferry';

interface BloomEffectsProps {
  sailingId: SailTimeId;
  isDark: boolean;
  lanternIntensity: number;
}

interface GradePreset {
  shadowTint: string;
  highlightTint: string;
  contrast: number;
  vibrance: number;
  warmth: number;
  vignette: number;
}

const GRADE_PRESETS: Record<SailTimeId, GradePreset> = {
  morning: {
    shadowTint: '#183C4B',
    highlightTint: '#FFF4E0',
    contrast: 1.05,
    vibrance: 1.12,
    warmth: 0.02,
    vignette: 0.16,
  },
  midday: {
    shadowTint: '#143C5B',
    highlightTint: '#FFF9ED',
    contrast: 1.08,
    vibrance: 1.15,
    warmth: 0.01,
    vignette: 0.14,
  },
  sunset: {
    shadowTint: '#2D213B',
    highlightTint: '#FFD29E',
    contrast: 1.1,
    vibrance: 1.18,
    warmth: 0.055,
    vignette: 0.22,
  },
  night: {
    shadowTint: '#0C182B',
    highlightTint: '#FFE1A6',
    contrast: 1.12,
    vibrance: 1.14,
    warmth: -0.045,
    vignette: 0.28,
  },
};

const ColorGradingShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uShadowTint: { value: new THREE.Color('#183C4B') },
    uHighlightTint: { value: new THREE.Color('#FFF4E0') },
    uContrast: { value: 1.05 },
    uVibrance: { value: 1.12 },
    uWarmth: { value: 0.02 },
    uVignette: { value: 0.16 },
    uGrain: { value: 0.014 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform vec3 uShadowTint;
    uniform vec3 uHighlightTint;
    uniform float uContrast;
    uniform float uVibrance;
    uniform float uWarmth;
    uniform float uVignette;
    uniform float uGrain;
    varying vec2 vUv;

    float rand(vec2 co) {
      return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453);
    }

    void main() {
      vec4 tex = texture2D(tDiffuse, vUv);
      vec3 col = tex.rgb;

      // Subtle temperature balance
      col.r += uWarmth * 0.65;
      col.b -= uWarmth * 0.65;

      // Split-tone lift (shadows) & gain (highlights)
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      float shadowMask = 1.0 - smoothstep(0.05, 0.55, luma);
      float highlightMask = smoothstep(0.45, 0.95, luma);
      col = mix(col, col * (uShadowTint * 1.65 + 0.35), shadowMask * 0.24);
      col = mix(col, col * (uHighlightTint * 0.38 + 0.72), highlightMask * 0.32);

      // Filmic contrast around mid-gray
      col = (col - 0.5) * uContrast + 0.5;

      // Vibrance (boost muted colors gently without clipping already vivid hues)
      float maxC = max(col.r, max(col.g, col.b));
      float minC = min(col.r, min(col.g, col.b));
      float sat = maxC - minC;
      float avg = (col.r + col.g + col.b) / 3.0;
      col = mix(vec3(avg), col, 1.0 + (uVibrance - 1.0) * (1.0 - sat));

      // Soft vintage poster edge vignette
      vec2 dist = vUv - 0.5;
      float vig = smoothstep(0.32, 0.85, dot(dist, dist) * 1.75);
      col *= 1.0 - vig * uVignette;

      // Fine tactile paper/film grain
      float n = (rand(vUv + fract(uTime * 0.37)) - 0.5) * uGrain;
      col += n;

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), tex.a);
    }
  `,
};

export function BloomEffects({ sailingId, isDark, lanternIntensity }: BloomEffectsProps) {
  const { gl, scene, camera, size } = useThree();

  const { composer, bloomPass, gradePass, renderTarget } = useMemo(() => {
    const dpr = gl.getPixelRatio();
    const rt = new THREE.WebGLRenderTarget(
      Math.max(1, Math.floor(size.width * dpr)),
      Math.max(1, Math.floor(size.height * dpr)),
      {
        type: THREE.HalfFloatType,
        samples: 4,
      }
    );

    const eff = new EffectComposer(gl, rt);
    eff.setPixelRatio(dpr);
    eff.setSize(size.width, size.height);

    const renderPass = new RenderPass(scene, camera);
    const bloom = new UnrealBloomPass(
      new THREE.Vector2(size.width, size.height),
      0.48,
      0.58,
      1.45
    );
    const outputPass = new OutputPass();
    const grade = new ShaderPass(ColorGradingShader);

    eff.addPass(renderPass);
    eff.addPass(bloom);
    eff.addPass(outputPass);
    eff.addPass(grade);

    return { composer: eff, bloomPass: bloom, gradePass: grade, renderTarget: rt };
  }, [gl, scene, camera]);

  const targetShadow = useMemo(() => new THREE.Color(), []);
  const targetHighlight = useMemo(() => new THREE.Color(), []);

  useEffect(() => {
    const dpr = gl.getPixelRatio();
    composer.setPixelRatio(dpr);
    composer.setSize(size.width, size.height);
    bloomPass.resolution.set(size.width, size.height);
  }, [composer, bloomPass, gl, size.width, size.height]);

  useEffect(() => {
    return () => {
      composer.dispose();
      renderTarget.dispose();
    };
  }, [composer, renderTarget]);

  useFrame((state, delta) => {
    const rate = Math.min(1, delta * 3);
    const targetStrength = isDark ? 0.78 : lanternIntensity > 0.8 ? 0.56 : 0.36;
    const targetThreshold = isDark ? 1.05 : lanternIntensity > 0.8 ? 1.25 : 1.55;
    bloomPass.strength = THREE.MathUtils.lerp(bloomPass.strength, targetStrength, rate);
    bloomPass.threshold = THREE.MathUtils.lerp(bloomPass.threshold, targetThreshold, rate);

    const preset = GRADE_PRESETS[sailingId];
    targetShadow.set(preset.shadowTint);
    targetHighlight.set(preset.highlightTint);

    const u = gradePass.uniforms;
    u.uTime.value = state.clock.elapsedTime;
    (u.uShadowTint.value as THREE.Color).lerp(targetShadow, rate);
    (u.uHighlightTint.value as THREE.Color).lerp(targetHighlight, rate);
    u.uContrast.value = THREE.MathUtils.lerp(u.uContrast.value, preset.contrast, rate);
    u.uVibrance.value = THREE.MathUtils.lerp(u.uVibrance.value, preset.vibrance, rate);
    u.uWarmth.value = THREE.MathUtils.lerp(u.uWarmth.value, preset.warmth, rate);
    u.uVignette.value = THREE.MathUtils.lerp(u.uVignette.value, preset.vignette, rate);

    composer.render(delta);
  }, 1);

  return null;
}
