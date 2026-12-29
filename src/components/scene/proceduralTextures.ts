import * as THREE from 'three';

export interface PBRTextureSet {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function configureTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Converts a grayscale heightfield canvas into a tileable tangent-space normal map.
 */
function heightToNormalCanvas(heightCanvas: HTMLCanvasElement, strength = 2.4): HTMLCanvasElement {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const hCtx = heightCanvas.getContext('2d')!;
  const src = hCtx.getImageData(0, 0, w, h).data;

  const [outCanvas, outCtx] = makeCanvas(w, h);
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  const sample = (x: number, y: number) => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);

      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }

  outCtx.putImageData(outImg, 0, 0);
  return outCanvas;
}

/**
 * Weathered Teak Plank PBR (albedo, grooved caulking normal map, satin-wood roughness map).
 */
export function createTeakPBR(): PBRTextureSet {
  const size = 512;
  const [albedoC, aCtx] = makeCanvas(size, size);
  const [heightC, hCtx] = makeCanvas(size, size);
  const [roughC, rCtx] = makeCanvas(size, size);

  aCtx.fillStyle = '#B87A4B';
  aCtx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#D8D8D8';
  hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#929292'; // ~0.57 satin wood
  rCtx.fillRect(0, 0, size, size);

  const plankHeight = 32;
  for (let y = 0; y < size; y += plankHeight) {
    const row = y / plankHeight;
    const shade = ((row * 7) % 5) * 5 - 10;
    aCtx.fillStyle = `rgb(${184 + shade}, ${123 + shade}, ${75 + Math.floor(shade * 0.6)})`;
    aCtx.fillRect(0, y, size, plankHeight - 3);

    const plankRough = 128 + ((row * 11) % 30);
    rCtx.fillStyle = `rgb(${plankRough}, ${plankRough}, ${plankRough})`;
    rCtx.fillRect(0, y, size, plankHeight - 3);

    // Wood grain fibers in albedo, height, and roughness
    for (let g = 0; g < 6; g++) {
      const gy = y + 4 + g * 4.5;
      aCtx.strokeStyle = g % 2 === 0 ? 'rgba(98, 54, 24, 0.18)' : 'rgba(215, 162, 112, 0.12)';
      aCtx.lineWidth = 1.1;
      aCtx.beginPath();
      aCtx.moveTo(0, gy);
      aCtx.bezierCurveTo(170, gy + 2, 340, gy - 2, size, gy);
      aCtx.stroke();

      hCtx.strokeStyle = 'rgba(170, 170, 170, 0.45)';
      hCtx.lineWidth = 1;
      hCtx.beginPath();
      hCtx.moveTo(0, gy);
      hCtx.bezierCurveTo(170, gy + 2, 340, gy - 2, size, gy);
      hCtx.stroke();
    }

    // Recessed marine caulking seam
    aCtx.fillStyle = '#3B2618';
    aCtx.fillRect(0, y + plankHeight - 3, size, 3);
    hCtx.fillStyle = '#222222';
    hCtx.fillRect(0, y + plankHeight - 3, size, 3);
    rCtx.fillStyle = '#EAEAEA'; // matte caulking
    rCtx.fillRect(0, y + plankHeight - 3, size, 3);

    // Butt joint
    const jointX = (row * 149) % size;
    aCtx.fillRect(jointX, y, 2, plankHeight);
    hCtx.fillRect(jointX, y, 2, plankHeight);
    rCtx.fillRect(jointX, y, 2, plankHeight);
  }

  const normalC = heightToNormalCanvas(heightC, 2.8);
  return {
    map: configureTexture(albedoC, true, 3.2, 2.2),
    normalMap: configureTexture(normalC, false, 3.2, 2.2),
    roughnessMap: configureTexture(roughC, false, 3.2, 2.2),
  };
}

/**
 * Vintage Striped Canvas Awning PBR (woven warp/weft thread normal & matte textile roughness).
 */
export function createAwningPBR(): PBRTextureSet {
  const w = 512;
  const h = 256;
  const [albedoC, aCtx] = makeCanvas(w, h);
  const [heightC, hCtx] = makeCanvas(w, h);
  const [roughC, rCtx] = makeCanvas(w, h);

  const stripeW = 32;
  for (let x = 0; x < w; x += stripeW) {
    aCtx.fillStyle = (x / stripeW) % 2 === 0 ? '#D95D39' : '#F6EEDF';
    aCtx.fillRect(x, 0, stripeW, h);
  }

  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, w, h);
  rCtx.fillStyle = '#DCDCDC'; // ~0.86 matte cloth
  rCtx.fillRect(0, 0, w, h);

  // Canvas weave cross-threads
  for (let y = 0; y < h; y += 4) {
    aCtx.fillStyle = 'rgba(40, 28, 18, 0.045)';
    aCtx.fillRect(0, y, w, 1);
    hCtx.fillStyle = '#B8B8B8';
    hCtx.fillRect(0, y, w, 2);
  }
  for (let x = 0; x < w; x += 4) {
    hCtx.fillStyle = 'rgba(220, 220, 220, 0.45)';
    hCtx.fillRect(x, 0, 2, h);
  }

  const normalC = heightToNormalCanvas(heightC, 1.5);
  return {
    map: configureTexture(albedoC, true, 2.5, 1),
    normalMap: configureTexture(normalC, false, 2.5, 1),
    roughnessMap: configureTexture(roughC, false, 2.5, 1),
  };
}

/**
 * Painted Marine Enamel Hull Plating PBR (plate seams, rivets, salt patina).
 */
export function createHullPaintPBR(baseHex = '#F4ECDC'): PBRTextureSet {
  const size = 512;
  const [albedoC, aCtx] = makeCanvas(size, size);
  const [heightC, hCtx] = makeCanvas(size, size);
  const [roughC, rCtx] = makeCanvas(size, size);

  aCtx.fillStyle = baseHex;
  aCtx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#909090';
  hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#626262'; // ~0.38 marine enamel sheen
  rCtx.fillRect(0, 0, size, size);

  // Subtle weathered brush/salt streaks
  for (let i = 0; i < 180; i++) {
    const x = (i * 89) % size;
    const y = (i * 53) % size;
    aCtx.fillStyle = 'rgba(130, 112, 92, 0.05)';
    aCtx.fillRect(x, y, 24, 2);
    const r = 92 + (i % 45);
    rCtx.fillStyle = `rgba(${r}, ${r}, ${r}, 0.28)`;
    rCtx.fillRect(x, y, 24, 3);
  }

  // Horizontal & vertical steel plate seams + dome rivets
  [128, 256, 384].forEach((py) => {
    aCtx.fillStyle = 'rgba(29, 53, 73, 0.09)';
    aCtx.fillRect(0, py, size, 2);
    hCtx.fillStyle = '#404040';
    hCtx.fillRect(0, py, size, 2);

    for (let rx = 16; rx < size; rx += 32) {
      hCtx.fillStyle = '#E8E8E8';
      hCtx.beginPath();
      hCtx.arc(rx, py - 6, 2.2, 0, Math.PI * 2);
      hCtx.fill();
      hCtx.beginPath();
      hCtx.arc(rx, py + 7, 2.2, 0, Math.PI * 2);
      hCtx.fill();
    }
  });

  const normalC = heightToNormalCanvas(heightC, 2.1);
  return {
    map: configureTexture(albedoC, true, 3, 1),
    normalMap: configureTexture(normalC, false, 3, 1),
    roughnessMap: configureTexture(roughC, false, 3, 1),
  };
}

/**
 * Embossed Hull Nameplate Sign PBR ("MV HALCYON").
 */
export function createHullSignPBR(label = 'MV HALCYON'): PBRTextureSet {
  const w = 512;
  const h = 128;
  const [albedoC, aCtx] = makeCanvas(w, h);
  const [heightC, hCtx] = makeCanvas(w, h);
  const [roughC, rCtx] = makeCanvas(w, h);

  aCtx.fillStyle = '#F5EDE0';
  aCtx.fillRect(0, 0, w, h);
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, w, h);
  rCtx.fillStyle = '#787878';
  rCtx.fillRect(0, 0, w, h);

  // Stripes
  aCtx.fillStyle = '#1D3549';
  aCtx.fillRect(0, 18, w, 6);
  aCtx.fillStyle = '#D95D39';
  aCtx.fillRect(0, 96, w, 10);

  hCtx.fillStyle = '#C4C4C4';
  hCtx.fillRect(0, 18, w, 6);
  hCtx.fillRect(0, 96, w, 10);

  // Embossed nameplate text
  aCtx.fillStyle = '#1D3549';
  aCtx.font = 'bold 40px Georgia, serif';
  aCtx.textAlign = 'center';
  aCtx.textBaseline = 'middle';
  aCtx.fillText(label, 256, 62);

  hCtx.fillStyle = '#F0F0F0';
  hCtx.font = 'bold 40px Georgia, serif';
  hCtx.textAlign = 'center';
  hCtx.textBaseline = 'middle';
  hCtx.fillText(label, 256, 62);

  rCtx.fillStyle = '#404040'; // gloss lettering
  rCtx.font = 'bold 40px Georgia, serif';
  rCtx.textAlign = 'center';
  rCtx.textBaseline = 'middle';
  rCtx.fillText(label, 256, 62);

  const normalC = heightToNormalCanvas(heightC, 2.2);
  return {
    map: configureTexture(albedoC, true, 1, 1),
    normalMap: configureTexture(normalC, false, 1, 1),
    roughnessMap: configureTexture(roughC, false, 1, 1),
  };
}

/**
 * Glazed Checkered Saloon Tile PBR (semi-gloss tiles + matte recessed grout).
 */
export function createCabinFloorPBR(): PBRTextureSet {
  const size = 256;
  const [albedoC, aCtx] = makeCanvas(size, size);
  const [heightC, hCtx] = makeCanvas(size, size);
  const [roughC, rCtx] = makeCanvas(size, size);

  const tile = 32;
  for (let y = 0; y < size; y += tile) {
    for (let x = 0; x < size; x += tile) {
      const alt = ((x / tile + y / tile) % 2) === 0;
      aCtx.fillStyle = alt ? '#EAE0CC' : '#DFD3BC';
      aCtx.fillRect(x, y, tile, tile);
      hCtx.fillStyle = '#D8D8D8';
      hCtx.fillRect(x + 2, y + 2, tile - 4, tile - 4);
      rCtx.fillStyle = alt ? '#4A4A4A' : '#585858'; // semi-gloss ceramic tile
      rCtx.fillRect(x + 2, y + 2, tile - 4, tile - 4);
    }
  }

  // Grout lines
  aCtx.strokeStyle = 'rgba(60, 75, 86, 0.2)';
  aCtx.lineWidth = 2;
  hCtx.strokeStyle = '#383838';
  hCtx.lineWidth = 3;
  rCtx.strokeStyle = '#E6E6E6';
  rCtx.lineWidth = 3;
  for (let i = 0; i <= size; i += tile) {
    [aCtx, hCtx, rCtx].forEach((c) => {
      c.beginPath();
      c.moveTo(i, 0);
      c.lineTo(i, size);
      c.stroke();
      c.beginPath();
      c.moveTo(0, i);
      c.lineTo(size, i);
      c.stroke();
    });
  }

  const normalC = heightToNormalCanvas(heightC, 2.0);
  return {
    map: configureTexture(albedoC, true, 4, 3),
    normalMap: configureTexture(normalC, false, 4, 3),
    roughnessMap: configureTexture(roughC, false, 4, 3),
  };
}

/**
 * Brushed Marine Brass PBR (linear brushed micro-grooves + metallic sheen variation).
 */
export function createBrassPBR(): PBRTextureSet {
  const size = 256;
  const [albedoC, aCtx] = makeCanvas(size, size);
  const [heightC, hCtx] = makeCanvas(size, size);
  const [roughC, rCtx] = makeCanvas(size, size);

  aCtx.fillStyle = '#CFA54E';
  aCtx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#4E4E4E';
  rCtx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 2) {
    const v = ((y * 17) % 40) - 20;
    aCtx.fillStyle = `rgba(${210 + v}, ${165 + v}, ${78 + Math.floor(v * 0.5)}, 0.35)`;
    aCtx.fillRect(0, y, size, 1);
    const hv = 128 + ((y * 29) % 50) - 25;
    hCtx.fillStyle = `rgb(${hv}, ${hv}, ${hv})`;
    hCtx.fillRect(0, y, size, 1);
    const rv = 68 + ((y * 13) % 36);
    rCtx.fillStyle = `rgb(${rv}, ${rv}, ${rv})`;
    rCtx.fillRect(0, y, size, 1);
  }

  const normalC = heightToNormalCanvas(heightC, 1.4);
  return {
    map: configureTexture(albedoC, true, 2, 2),
    normalMap: configureTexture(normalC, false, 2, 2),
    roughnessMap: configureTexture(roughC, false, 2, 2),
  };
}

/**
 * Woven Upholstery Fabric PBR (herringbone/linen thread normal + soft matte roughness).
 */
export function createFabricPBR(): Omit<PBRTextureSet, 'map'> {
  const size = 128;
  const [heightC, hCtx] = makeCanvas(size, size);
  const [roughC, rCtx] = makeCanvas(size, size);

  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#D8D8D8';
  rCtx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 4) {
    for (let x = 0; x < size; x += 4) {
      const checker = ((x + y) / 4) % 2 === 0;
      hCtx.fillStyle = checker ? '#B8B8B8' : '#5E5E5E';
      hCtx.fillRect(x, y, 3, 3);
      rCtx.fillStyle = checker ? '#CCCCCC' : '#E8E8E8';
      rCtx.fillRect(x, y, 4, 4);
    }
  }

  const normalC = heightToNormalCanvas(heightC, 1.3);
  return {
    normalMap: configureTexture(normalC, false, 4, 4),
    roughnessMap: configureTexture(roughC, false, 4, 4),
  };
}

/**
 * Seamless Scrolling Ocean Water Ripple Normal, Roughness & Distortion Maps.
 */
export function createOceanWaterPBR(): {
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  distortionMap: THREE.CanvasTexture;
} {
  const size = 256;
  const [heightC, hCtx] = makeCanvas(size, size);
  const [roughC, rCtx] = makeCanvas(size, size);

  const img = hCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const twoPi = Math.PI * 2;

  for (let y = 0; y < size; y++) {
    const ny = (y / size) * twoPi;
    for (let x = 0; x < size; x++) {
      const nx = (x / size) * twoPi;
      // Seamless multi-octave fine coastal capillary ripples
      const h =
        0.5 +
        0.16 * Math.sin(nx * 3 + ny * 2) +
        0.14 * Math.cos(nx * 2 - ny * 5) +
        0.11 * Math.sin(nx * 7 + ny * 6) +
        0.09 * Math.cos(nx * 11 - ny * 9);
      const hv = Math.max(0, Math.min(255, Math.round(h * 255)));
      const rv = Math.max(135, Math.min(225, Math.round((0.56 + (1 - h) * 0.28) * 255)));
      const idx = (y * size + x) * 4;
      img.data[idx] = hv;
      img.data[idx + 1] = hv;
      img.data[idx + 2] = hv;
      img.data[idx + 3] = 255;

      rImg.data[idx] = rv;
      rImg.data[idx + 1] = rv;
      rImg.data[idx + 2] = rv;
      rImg.data[idx + 3] = 255;
    }
  }

  hCtx.putImageData(img, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  const normalC = heightToNormalCanvas(heightC, 1.8);

  return {
    normalMap: configureTexture(normalC, false, 64, 64),
    roughnessMap: configureTexture(roughC, false, 64, 64),
    distortionMap: configureTexture(heightC, false, 44, 44),
  };
}

/**
 * Masonry / Coastal Rock Roughness & Normal Map for stone pier, lighthouse & cliffs.
 */
export function createStonePBR(): Omit<PBRTextureSet, 'map'> {
  const size = 256;
  const [heightC, hCtx] = makeCanvas(size, size);
  const [roughC, rCtx] = makeCanvas(size, size);

  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#DCDCDC';
  rCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 420; i++) {
    const x = (i * 73) % size;
    const y = (i * 41) % size;
    const r = 6 + (i % 14);
    const tone = 80 + ((i * 29) % 130);
    hCtx.fillStyle = `rgba(${tone}, ${tone}, ${tone}, 0.55)`;
    hCtx.beginPath();
    hCtx.arc(x, y, r, 0, Math.PI * 2);
    hCtx.fill();

    const rt = 190 + (i % 55);
    rCtx.fillStyle = `rgba(${rt}, ${rt}, ${rt}, 0.4)`;
    rCtx.beginPath();
    rCtx.arc(x, y, r, 0, Math.PI * 2);
    rCtx.fill();
  }

  const normalC = heightToNormalCanvas(heightC, 2.0);
  return {
    normalMap: configureTexture(normalC, false, 3, 3),
    roughnessMap: configureTexture(roughC, false, 3, 3),
  };
}

/**
 * Italian Carrara White Marble PBR for VIP Suites, Bar Counters & Bathrooms.
 */
export function createMarblePBR(): PBRTextureSet {
  const size = 512;
  const [albedoC, aCtx] = makeCanvas(size, size);
  const [heightC, hCtx] = makeCanvas(size, size);
  const [roughC, rCtx] = makeCanvas(size, size);

  aCtx.fillStyle = '#F7F4EE';
  aCtx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#888888';
  hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#383838'; // ~0.22 polished stone
  rCtx.fillRect(0, 0, size, size);

  for (let v = 0; v < 22; v++) {
    const startY = (v * 47) % size;
    const isGold = v % 5 === 0;
    aCtx.strokeStyle = isGold ? 'rgba(196, 160, 96, 0.22)' : 'rgba(128, 134, 140, 0.24)';
    aCtx.lineWidth = 1.2 + (v % 3) * 0.9;
    aCtx.beginPath();
    aCtx.moveTo(0, startY);
    for (let x = 0; x <= size; x += 64) {
      const yOff = Math.sin(x * 0.02 + v * 1.7) * 26 + Math.cos(x * 0.045 - v) * 12;
      aCtx.lineTo(x, startY + yOff);
    }
    aCtx.stroke();

    hCtx.strokeStyle = 'rgba(115, 115, 115, 0.45)';
    hCtx.lineWidth = 1.5;
    hCtx.stroke();

    rCtx.strokeStyle = 'rgba(85, 85, 85, 0.35)';
    rCtx.lineWidth = 2;
    rCtx.stroke();
  }

  const normalC = heightToNormalCanvas(heightC, 1.1);
  return {
    map: configureTexture(albedoC, true, 2, 2),
    normalMap: configureTexture(normalC, false, 2, 2),
    roughnessMap: configureTexture(roughC, false, 2, 2),
  };
}

/**
 * Brushed Marine Stainless Steel PBR for 5-star yacht railings, ladders & trim.
 */
export function createStainlessPBR(): PBRTextureSet {
  const size = 256;
  const [albedoC, aCtx] = makeCanvas(size, size);
  const [heightC, hCtx] = makeCanvas(size, size);
  const [roughC, rCtx] = makeCanvas(size, size);

  aCtx.fillStyle = '#E4E9ED';
  aCtx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#363636'; // ~0.21 polished stainless
  rCtx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 2) {
    const d = ((y * 23) % 24) - 12;
    aCtx.fillStyle = `rgb(${224 + d}, ${229 + d}, ${234 + d})`;
    aCtx.fillRect(0, y, size, 1);
    const rv = 46 + ((y * 19) % 24);
    rCtx.fillStyle = `rgb(${rv}, ${rv}, ${rv})`;
    rCtx.fillRect(0, y, size, 1);
    const hv = 128 + ((y * 31) % 32) - 16;
    hCtx.fillStyle = `rgb(${hv}, ${hv}, ${hv})`;
    hCtx.fillRect(0, y, size, 1);
  }

  const normalC = heightToNormalCanvas(heightC, 0.9);
  return {
    map: configureTexture(albedoC, true, 2, 2),
    normalMap: configureTexture(normalC, false, 2, 2),
    roughnessMap: configureTexture(roughC, false, 2, 2),
  };
}

/**
 * Soft Ambient Occlusion Contact Gradient Map for deck edges & perimeter shadowing.
 */
export function createDeckAOMap(): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size, size);
  const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.25, size / 2, size / 2, size * 0.65);
  grad.addColorStop(0, '#FFFFFF');
  grad.addColorStop(0.75, '#EAEAEA');
  grad.addColorStop(1, '#B8B8B8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return configureTexture(canvas, false, 1, 1);
}
