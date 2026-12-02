// ─────────────────────────────────────────────
// PALETTE TEXTURE & STATIC GEOMETRY MERGER
// Generates a flat-color palette texture so merged static meshes keep
// multi-material color variation in a single draw call without vertex colors.
// Also provides procedural SDF alpha foliage card textures for trees.
// ─────────────────────────────────────────────

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const WORLD_PALETTE_COLORS = [
  '#5E8C4A', // 0: Lush Meadow Green
  '#6E563B', // 1: Soil / Sub-terrain Brown
  '#C2B280', // 2: Sandy Beach & Gravel Path
  '#8C887B', // 3: Village Cobblestone Dark
  '#A8A29E', // 4: Cobblestone Light Trim
  '#855734', // 5: Pine Trunk Bark
  '#704828', // 6: Oak Dark Wood
  '#E8E2D5', // 7: Birch Silver Bark
  '#78716C', // 8: Highland Rock Grey
  '#57534E', // 9: Deep Rock Shadow
  '#292524', // 10: Wrought Iron (Lanterns)
  '#8D6E63', // 11: Fence / Crate Cedar
  '#A1887F', // 12: Crate Light Plank
  '#6D4C41', // 13: Dark Wood Trim
];

let cachedPaletteTex = null;

export function getWorldPaletteTexture() {
  if (cachedPaletteTex) return cachedPaletteTex;

  const count = WORLD_PALETTE_COLORS.length;
  const width = count * 4; // 4px wide per swatch to avoid bilinear bleed
  const height = 4;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  for (let i = 0; i < count; i++) {
    ctx.fillStyle = WORLD_PALETTE_COLORS[i];
    ctx.fillRect(i * 4, 0, 4, height);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;

  cachedPaletteTex = tex;
  return tex;
}

// Normalize geometry attributes and remap all UVs to sample one swatch on the palette texture
export function mapGeometryToPalette(geometry, swatchIndex) {
  const geom = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  if (!geom.attributes.normal) {
    geom.computeVertexNormals();
  }

  const count = geom.attributes.position.count;
  const u = (swatchIndex + 0.5) / WORLD_PALETTE_COLORS.length;
  const v = 0.5;
  const uvArray = new Float32Array(count * 2);

  for (let i = 0; i < count; i++) {
    uvArray[i * 2] = u;
    uvArray[i * 2 + 1] = v;
  }

  geom.setAttribute('uv', new THREE.BufferAttribute(uvArray, 2));

  // Keep only position, normal, uv so mergeGeometries always succeeds
  for (const attrName of Object.keys(geom.attributes)) {
    if (attrName !== 'position' && attrName !== 'normal' && attrName !== 'uv') {
      geom.deleteAttribute(attrName);
    }
  }

  return geom;
}

// Merge an array of { geometry, position, rotation, scale, swatch } into 1 BufferGeometry
export function buildMergedPaletteGeometry(parts) {
  const transformed = [];
  const matrix = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const scl = new THREE.Vector3();

  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    const mapped = mapGeometryToPalette(part.geometry, part.swatch);

    const p = part.position || [0, 0, 0];
    const r = part.rotation || [0, 0, 0];
    const s = part.scale || [1, 1, 1];

    pos.set(p[0], p[1], p[2]);
    euler.set(r[0], r[1], r[2]);
    quat.setFromEuler(euler);
    scl.set(
      Array.isArray(s) ? s[0] : s,
      Array.isArray(s) ? s[1] : s,
      Array.isArray(s) ? s[2] : s
    );

    matrix.compose(pos, quat, scl);
    mapped.applyMatrix4(matrix);
    transformed.push(mapped);
  }

  const merged = mergeGeometries(transformed, false);
  for (let i = 0; i < transformed.length; i++) {
    transformed[i].dispose();
  }
  return merged;
}

// Create a crisp stylized SDF / alpha-cutout leaf cluster texture for camera-facing foliage planes
export function createFoliageAlphaTexture(variant = 'oak') {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, size, size);

  // Subtle internal gradient + crisp organic leaf-cluster lobes
  const drawClusterLobe = (cx, cy, r, fill) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
  };

  if (variant === 'pine') {
    // Layered triangular evergreen bough silhouette
    const lobes = [
      [64, 24, 18, '#629C53'],
      [48, 48, 22, '#4E8641'],
      [80, 48, 22, '#4A7F3E'],
      [34, 78, 24, '#3D6D33'],
      [64, 72, 26, '#487C3C'],
      [94, 78, 24, '#39672F'],
      [44, 100, 18, '#325B28'],
      [84, 100, 18, '#325B28'],
      [64, 96, 22, '#3A6A30'],
    ];
    lobes.forEach(([x, y, r, c]) => drawClusterLobe(x, y, r, c));
  } else if (variant === 'birch') {
    // Airy clustered birch canopy with bright sunlit rim lobes
    const lobes = [
      [64, 34, 22, '#AED581'],
      [40, 52, 21, '#9CCC65'],
      [88, 52, 21, '#9CCC65'],
      [64, 64, 26, '#8BC34A'],
      [34, 80, 20, '#7CB342'],
      [94, 80, 20, '#7CB342'],
      [64, 92, 22, '#689F38'],
    ];
    lobes.forEach(([x, y, r, c]) => drawClusterLobe(x, y, r, c));
  } else {
    // Lush full oak foliage crown
    const lobes = [
      [64, 32, 24, '#7CB342'],
      [38, 46, 24, '#689F38'],
      [90, 46, 24, '#689F38'],
      [64, 62, 30, '#558B2F'],
      [32, 74, 23, '#4B7D2A'],
      [96, 74, 23, '#4B7D2A'],
      [50, 92, 22, '#3E6B22'],
      [78, 92, 22, '#3E6B22'],
      [64, 84, 24, '#4B7D2A'],
    ];
    lobes.forEach(([x, y, r, c]) => drawClusterLobe(x, y, r, c));
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}
