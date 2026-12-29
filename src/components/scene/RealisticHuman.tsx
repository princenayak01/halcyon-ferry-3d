import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';

export type HumanVariant = 'rpm' | 'michelle';
export type HumanPose = 'walk' | 'sit' | 'recline' | 'idle' | 'serve';

export interface HumanStyle {
  topColor?: string;
  bottomColor?: string;
  skinColor?: string;
  shoeColor?: string;
  showHat?: boolean;
  scale?: number;
}

const RPM_URL = `${import.meta.env.BASE_URL}models/readyplayer.me.glb`;
const MICHELLE_URL = `${import.meta.env.BASE_URL}models/Michelle.glb`;

useGLTF.preload(RPM_URL);
useGLTF.preload(MICHELLE_URL);

function findBone(root: THREE.Object3D, suffix: string): THREE.Bone | null {
  let found: THREE.Bone | null = null;
  root.traverse((obj) => {
    if (found) return;
    if ((obj as THREE.Bone).isBone) {
      const name = obj.name.replace(/^mixamorig[:_]?/i, '');
      if (name === suffix) {
        found = obj as THREE.Bone;
      }
    }
  });
  return found;
}

interface RigRefs {
  hips: THREE.Bone | null;
  spine: THREE.Bone | null;
  spine1: THREE.Bone | null;
  spine2: THREE.Bone | null;
  neck: THREE.Bone | null;
  head: THREE.Bone | null;
  leftUpLeg: THREE.Bone | null;
  leftLeg: THREE.Bone | null;
  leftFoot: THREE.Bone | null;
  rightUpLeg: THREE.Bone | null;
  rightLeg: THREE.Bone | null;
  rightFoot: THREE.Bone | null;
  leftArm: THREE.Bone | null;
  leftForeArm: THREE.Bone | null;
  rightArm: THREE.Bone | null;
  rightForeArm: THREE.Bone | null;
  restQuats: Map<THREE.Bone, THREE.Quaternion>;
  restHipPos: THREE.Vector3;
}

function captureRig(root: THREE.Object3D): RigRefs {
  const names = [
    'Hips',
    'Spine',
    'Spine1',
    'Spine2',
    'Neck',
    'Head',
    'LeftUpLeg',
    'LeftLeg',
    'LeftFoot',
    'RightUpLeg',
    'RightLeg',
    'RightFoot',
    'LeftArm',
    'LeftForeArm',
    'RightArm',
    'RightForeArm',
  ] as const;

  const map: Record<string, THREE.Bone | null> = {};
  const restQuats = new Map<THREE.Bone, THREE.Quaternion>();
  for (const n of names) {
    const b = findBone(root, n);
    map[n] = b;
    if (b) restQuats.set(b, b.quaternion.clone());
  }

  return {
    hips: map.Hips,
    spine: map.Spine,
    spine1: map.Spine1,
    spine2: map.Spine2,
    neck: map.Neck,
    head: map.Head,
    leftUpLeg: map.LeftUpLeg,
    leftLeg: map.LeftLeg,
    leftFoot: map.LeftFoot,
    rightUpLeg: map.RightUpLeg,
    rightLeg: map.RightLeg,
    rightFoot: map.RightFoot,
    leftArm: map.LeftArm,
    leftForeArm: map.LeftForeArm,
    rightArm: map.RightArm,
    rightForeArm: map.RightForeArm,
    restQuats,
    restHipPos: map.Hips ? map.Hips.position.clone() : new THREE.Vector3(),
  };
}

const EULER_TMP = new THREE.Euler();
const QUAT_TMP = new THREE.Quaternion();

function setBoneOffset(
  bone: THREE.Bone | null,
  restMap: Map<THREE.Bone, THREE.Quaternion>,
  rx: number,
  ry: number,
  rz: number
) {
  if (!bone) return;
  const base = restMap.get(bone);
  if (!base) return;
  EULER_TMP.set(rx, ry, rz, 'XYZ');
  QUAT_TMP.setFromEuler(EULER_TMP);
  bone.quaternion.copy(base).multiply(QUAT_TMP);
}

interface RealisticHumanProps {
  variant?: HumanVariant;
  pose?: HumanPose;
  style?: HumanStyle;
  phase?: number;
  walkSpeed?: number;
  position?: [number, number, number];
  rotationY?: number;
  withTray?: boolean;
  withGlass?: boolean;
}

/**
 * Renders a realistic GLTF/GLB human cloned via SkeletonUtils with custom resort attire,
 * grounded foot contact, and procedural skeletal posing (walk, sit, recline, idle, serve).
 */
export function RealisticHuman({
  variant = 'rpm',
  pose = 'idle',
  style,
  phase = 0,
  walkSpeed = 5.4,
  position = [0, 0, 0],
  rotationY = 0,
  withTray = false,
  withGlass = false,
}: RealisticHumanProps) {
  const url = variant === 'michelle' ? MICHELLE_URL : RPM_URL;
  const { scene } = useGLTF(url);
  const groupRef = useRef<THREE.Group>(null);
  const trayRef = useRef<THREE.Group>(null);

  const { cloned, rig, baseScale } = useMemo(() => {
    const clone = cloneSkinned(scene);
    clone.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.frustumCulled = false;

        if (Array.isArray(mesh.material)) {
          mesh.material = mesh.material.map((m) => m.clone());
        } else if (mesh.material) {
          const mat = mesh.material.clone() as THREE.MeshStandardMaterial;
          const mName = mat.name || '';
          if (variant === 'rpm') {
            if (mName === 'Wolf3D_Outfit_Top' && style?.topColor) {
              mat.color.set(style.topColor);
              mat.roughness = 0.78;
            } else if (mName === 'Wolf3D_Outfit_Bottom' && style?.bottomColor) {
              mat.color.set(style.bottomColor);
              mat.roughness = 0.82;
            } else if (mName === 'Wolf3D_Outfit_Footwear' && style?.shoeColor) {
              mat.color.set(style.shoeColor);
              mat.roughness = 0.65;
            } else if (mName === 'Wolf3D_Skin' && style?.skinColor) {
              mat.color.multiply(new THREE.Color(style.skinColor));
            }
          } else if (variant === 'michelle' && style?.topColor) {
            // Subtle luxury wardrobe tinting for Michelle
            mat.color.lerp(new THREE.Color(style.topColor), 0.25);
          }
          mesh.material = mat;
        }
      }

      if (variant === 'rpm' && obj.name === 'Wolf3D_Headwear') {
        obj.visible = style?.showHat ?? false;
      }
    });

    const captured = captureRig(clone);
    // Normalize scale: Michelle.glb already carries 0.01 scale on its Character root node
    const targetScale = 0.72;
    const finalScale = targetScale * (style?.scale ?? 1);

    return { cloned: clone, rig: captured, baseScale: finalScale };
  }, [
    scene,
    variant,
    style?.topColor,
    style?.bottomColor,
    style?.skinColor,
    style?.shoeColor,
    style?.showHat,
    style?.scale,
  ]);

  // Pose-specific vertical grounding offset so feet/hips sit squarely on deck or cushions
  const poseYOffset = useMemo(() => {
    if (pose === 'sit') return -0.46;
    if (pose === 'recline') return -0.56;
    return 0;
  }, [pose]);

  // Michelle's GLTF rest pose has horizontal arms (-17° X vs RPM +57° X), so compensate arm rest X
  const armDelta = variant === 'michelle' ? 0.72 : 0;

  useEffect(() => {
    // Apply immediate initial pose on mount
    const { restQuats } = rig;
    if (pose === 'sit') {
      setBoneOffset(rig.spine, restQuats, 0.05, 0, 0);
      setBoneOffset(rig.leftUpLeg, restQuats, 1.48, 0, -0.05);
      setBoneOffset(rig.rightUpLeg, restQuats, 1.48, 0, 0.05);
      setBoneOffset(rig.leftLeg, restQuats, -1.45, 0, 0);
      setBoneOffset(rig.rightLeg, restQuats, -1.45, 0, 0);
      setBoneOffset(rig.leftArm, restQuats, 0.35 + armDelta, 0, 0.16);
      setBoneOffset(rig.rightArm, restQuats, 0.35 + armDelta, 0, -0.16);
      setBoneOffset(rig.leftForeArm, restQuats, 0.55, 0, 0);
      setBoneOffset(rig.rightForeArm, restQuats, 0.55, 0, 0);
    } else if (pose === 'recline') {
      setBoneOffset(rig.hips, restQuats, -0.45, 0, 0);
      setBoneOffset(rig.spine, restQuats, -0.22, 0, 0);
      setBoneOffset(rig.leftUpLeg, restQuats, 0.92, 0, -0.04);
      setBoneOffset(rig.rightUpLeg, restQuats, 0.92, 0, 0.04);
      setBoneOffset(rig.leftLeg, restQuats, -0.32, 0, 0);
      setBoneOffset(rig.rightLeg, restQuats, -0.32, 0, 0);
      setBoneOffset(rig.leftArm, restQuats, 0.55 + armDelta, 0, 0.25);
      setBoneOffset(rig.rightArm, restQuats, 0.55 + armDelta, 0, -0.25);
    } else {
      setBoneOffset(rig.leftArm, restQuats, 0.52 + armDelta, 0, 0.08);
      setBoneOffset(rig.rightArm, restQuats, 0.52 + armDelta, 0, -0.08);
    }
  }, [pose, rig, armDelta]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const { restQuats } = rig;
    const breath = Math.sin(t * 1.8 + phase * 6) * 0.025;
    const glance = Math.sin(t * 0.65 + phase * 9) * 0.16;

    if (pose === 'walk' || pose === 'serve') {
      const cyc = t * walkSpeed + phase * 10;
      // Relaxed, natural human cruise-stroll biomechanics (no exaggerated lunge)
      const legSwing = Math.sin(cyc) * 0.27;
      const leftKnee = Math.max(0, Math.sin(cyc - 0.65)) * 0.38;
      const rightKnee = Math.max(0, -Math.sin(cyc - 0.65)) * 0.38;
      const armSwing = Math.sin(cyc) * 0.18;

      setBoneOffset(rig.hips, restQuats, 0.02, 0, 0);
      setBoneOffset(rig.leftUpLeg, restQuats, legSwing, 0, 0);
      setBoneOffset(rig.rightUpLeg, restQuats, -legSwing, 0, 0);
      setBoneOffset(rig.leftLeg, restQuats, -leftKnee, 0, 0);
      setBoneOffset(rig.rightLeg, restQuats, -rightKnee, 0, 0);
      setBoneOffset(rig.leftFoot, restQuats, -legSwing * 0.18 + leftKnee * 0.15, 0, 0);
      setBoneOffset(rig.rightFoot, restQuats, legSwing * 0.18 + rightKnee * 0.15, 0, 0);

      setBoneOffset(rig.spine, restQuats, 0.03, -legSwing * 0.08, 0);
      setBoneOffset(rig.spine2, restQuats, 0.02, -legSwing * 0.14, 0);
      setBoneOffset(rig.head, restQuats, breath * 0.4, glance * 0.4, 0);

      if (pose === 'serve' || withTray) {
        setBoneOffset(rig.leftArm, restQuats, 0.58 + armDelta, 0, -armSwing * 0.45);
        setBoneOffset(rig.rightArm, restQuats, -0.22 + armDelta, -0.15, -0.06);
        setBoneOffset(rig.rightForeArm, restQuats, 1.05, 0, 0);
      } else {
        // Keep arms comfortably lowered at sides (local X) and swing cleanly forward/back (local Z)
        setBoneOffset(rig.leftArm, restQuats, 0.58 + armDelta, 0, 0.06 - armSwing);
        setBoneOffset(rig.rightArm, restQuats, 0.58 + armDelta, 0, -0.06 - armSwing);
        setBoneOffset(rig.leftForeArm, restQuats, 0.14, 0, 0.16);
        setBoneOffset(rig.rightForeArm, restQuats, 0.14, 0, -0.16);
      }

      if (groupRef.current) {
        groupRef.current.position.y = position[1] + poseYOffset + Math.abs(Math.cos(cyc)) * 0.01;
      }
    } else if (pose === 'sit') {
      const talk = Math.sin(t * 2.1 + phase * 7) * 0.08;
      setBoneOffset(rig.spine, restQuats, 0.04 + breath, talk * 0.3, 0);
      setBoneOffset(rig.head, restQuats, breath * 0.7, glance * 0.75, talk * 0.2);
      setBoneOffset(rig.leftUpLeg, restQuats, 1.48, 0, -0.05);
      setBoneOffset(rig.rightUpLeg, restQuats, 1.48, 0, 0.05);
      setBoneOffset(rig.leftLeg, restQuats, -1.45, 0, 0);
      setBoneOffset(rig.rightLeg, restQuats, -1.45, 0, 0);

      if (withGlass) {
        setBoneOffset(rig.rightArm, restQuats, -0.1 + armDelta, -0.2, -0.12);
        setBoneOffset(rig.rightForeArm, restQuats, 1.05 + Math.sin(t * 1.2 + phase) * 0.14, 0, 0);
        setBoneOffset(rig.leftArm, restQuats, 0.38 + armDelta, 0, 0.15);
      } else {
        setBoneOffset(rig.leftArm, restQuats, 0.38 + armDelta, 0, 0.14);
        setBoneOffset(rig.rightArm, restQuats, 0.34 + armDelta, 0, -0.14 - talk * 0.2);
        setBoneOffset(rig.leftForeArm, restQuats, 0.58, 0, 0);
        setBoneOffset(rig.rightForeArm, restQuats, 0.62 + talk * 0.4, 0, 0);
      }
    } else if (pose === 'recline') {
      setBoneOffset(rig.hips, restQuats, -0.45, 0, 0);
      setBoneOffset(rig.spine, restQuats, -0.22 + breath, 0, 0);
      setBoneOffset(rig.head, restQuats, -0.08 + breath, glance * 0.4, 0);
      setBoneOffset(rig.leftUpLeg, restQuats, 0.92, 0, -0.04);
      setBoneOffset(rig.rightUpLeg, restQuats, 0.92, 0, 0.04);
      setBoneOffset(rig.leftLeg, restQuats, -0.32, 0, 0);
      setBoneOffset(rig.rightLeg, restQuats, -0.32, 0, 0);
      setBoneOffset(rig.leftArm, restQuats, 0.55 + armDelta, 0, 0.25);
      setBoneOffset(rig.rightArm, restQuats, 0.55 + armDelta, 0, -0.25);
    } else {
      // 'idle' relaxed standing by railing / glass
      setBoneOffset(rig.spine, restQuats, breath, glance * 0.15, 0);
      setBoneOffset(rig.head, restQuats, breath * 0.8, glance, 0);
      setBoneOffset(rig.leftArm, restQuats, 0.54 + armDelta, 0, 0.08);
      setBoneOffset(rig.rightArm, restQuats, 0.5 + armDelta, 0, -0.1);
      setBoneOffset(rig.leftForeArm, restQuats, 0.18, 0, 0);
      setBoneOffset(rig.rightForeArm, restQuats, 0.26, 0, 0);
    }
  });

  return (
    <group ref={groupRef} position={[position[0], position[1] + poseYOffset, position[2]]} rotation={[0, rotationY, 0]}>
      <primitive object={cloned} scale={baseScale} />

      {/* Grounded Silver/Brass Service Tray held close to right forearm */}
      {(pose === 'serve' || withTray) && (
        <group ref={trayRef} position={[0.14, 0.72, 0.22]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.17, 0.15, 0.02, 16]} />
            <meshStandardMaterial color="#D8DEE4" metalness={0.88} roughness={0.18} />
          </mesh>
          <mesh position={[-0.05, 0.05, 0]}>
            <cylinderGeometry args={[0.026, 0.02, 0.08, 10]} />
            <meshPhysicalMaterial color="#EAF7FA" transparent opacity={0.45} roughness={0.08} />
          </mesh>
          <mesh position={[0.05, 0.04, 0.02]}>
            <cylinderGeometry args={[0.032, 0.024, 0.06, 10]} />
            <meshStandardMaterial color="#FAF3E6" roughness={0.3} />
          </mesh>
        </group>
      )}
    </group>
  );
}
