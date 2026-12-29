import * as THREE from 'three';

/**
 * Creates a tapered catamaran hull pontoon extruded vertically (or lengthwise)
 * with a sharp curved bow, flared deck sheer, and flat transom stern.
 */
export function createHullPlanGeometry(
  length = 19.2,
  beam = 1.72,
  depth = 1.12
): THREE.BufferGeometry {
  const halfL = length * 0.5;
  const halfB = beam * 0.5;

  const shape = new THREE.Shape();
  // Start at stern port corner
  shape.moveTo(-halfL, -halfB * 0.86);
  // Straight mid-body along port
  shape.lineTo(halfL * 0.38, -halfB);
  // Graceful curved bow entry to sharp stem
  shape.quadraticCurveTo(halfL * 0.82, -halfB * 0.72, halfL + 0.9, 0);
  // Starboard bow curve back to mid-body
  shape.quadraticCurveTo(halfL * 0.82, halfB * 0.72, halfL * 0.38, halfB);
  // Mid-body to stern starboard
  shape.lineTo(-halfL, halfB * 0.86);
  // Transom stern
  shape.lineTo(-halfL, -halfB * 0.86);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.1,
    bevelSegments: 3,
    curveSegments: 18,
  });

  // Extrude is along +Z by default; rotate so +Y is up and +X is bow
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -depth * 0.5, 0);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates the main cross-deck platform matching the catamaran bow taper.
 */
export function createDeckPlatformGeometry(
  length = 18.4,
  beam = 7.3,
  thickness = 0.24
): THREE.BufferGeometry {
  const halfL = length * 0.5;
  const halfB = beam * 0.5;

  const shape = new THREE.Shape();
  shape.moveTo(-halfL, -halfB);
  shape.lineTo(halfL * 0.52, -halfB);
  shape.quadraticCurveTo(halfL * 0.9, -halfB * 0.72, halfL + 0.85, -halfB * 0.22);
  shape.quadraticCurveTo(halfL + 1.15, 0, halfL + 0.85, halfB * 0.22);
  shape.quadraticCurveTo(halfL * 0.9, halfB * 0.72, halfL * 0.52, halfB);
  shape.lineTo(-halfL, halfB);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.06,
    bevelSegments: 2,
    curveSegments: 16,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -thickness * 0.5, 0);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a streamlined raked cabin/bridge side profile extruded across width.
 */
export function createStreamlinedBridgeGeometry(width = 5.3): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-1.15, 0);
  shape.lineTo(1.25, 0);
  // Sloped raked windshield forward
  shape.lineTo(0.85, 1.85);
  // Swept visor brow
  shape.lineTo(1.22, 1.96);
  shape.lineTo(1.18, 2.08);
  // Roofline back to aft bridge wall
  shape.lineTo(-1.15, 2.04);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -width * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a scalloped vintage awning canopy with curved sag and decorative valance.
 */
export function createScallopedValanceGeometry(
  length = 7.4,
  scallops = 10
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const halfL = length * 0.5;
  const segW = length / scallops;

  shape.moveTo(-halfL, 0.22);
  shape.lineTo(halfL, 0.22);
  shape.lineTo(halfL, 0);

  for (let i = scallops - 1; i >= 0; i--) {
    const xEnd = -halfL + i * segW;
    const xMid = xEnd + segW * 0.5;
    shape.quadraticCurveTo(xMid, -0.22, xEnd, 0);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.04,
    bevelEnabled: false,
    curveSegments: 8,
  });
  geo.translate(0, 0, -0.02);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a catenary festoon cable curve between two X anchors.
 */
export function createCatenaryCableGeometry(
  start: [number, number, number],
  end: [number, number, number],
  sag = 0.24
): THREE.BufferGeometry {
  const midX = (start[0] + end[0]) * 0.5;
  const midY = (start[1] + end[1]) * 0.5 - sag;
  const midZ = (start[2] + end[2]) * 0.5;
  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(...start),
    new THREE.Vector3(midX, midY, midZ),
    new THREE.Vector3(...end)
  );
  return new THREE.TubeGeometry(curve, 16, 0.018, 6, false);
}

/**
 * Creates a lathe-turned vintage glass pastry cloche or carafe silhouette.
 */
export function createClocheGeometry(): THREE.BufferGeometry {
  const points = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.22, 0.0),
    new THREE.Vector2(0.22, 0.14),
    new THREE.Vector2(0.18, 0.24),
    new THREE.Vector2(0.08, 0.29),
    new THREE.Vector2(0.03, 0.32),
    new THREE.Vector2(0.03, 0.36),
    new THREE.Vector2(0.0, 0.37),
  ];
  return new THREE.LatheGeometry(points, 16);
}

/**
 * Creates a curved sailboat / dhow hull for horizon traffic.
 */
export function createSailboatHullGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-1.4, -0.45);
  shape.lineTo(0.3, -0.58);
  shape.quadraticCurveTo(1.3, -0.4, 1.8, 0);
  shape.quadraticCurveTo(1.3, 0.4, 0.3, 0.58);
  shape.lineTo(-1.4, 0.45);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.48,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}
