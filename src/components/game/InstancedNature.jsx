// ─────────────────────────────────────────────
// INSTANCED NATURE & CAMERA OCCLUSION ENGINE
// 3 Tree variants (Pine, Oak, Birch) with camera-facing alpha/SDF foliage planes,
// wind sway response everywhere, foliage occlusion shrinking when blocking view of player,
// and merged palette-textured instanced rocks, lanterns, fences, and crates.
// Zero per-frame allocations.
// ─────────────────────────────────────────────

import React, { useRef, useMemo, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { generateVegetationAndRocks } from '../../data/worldConfig';
import { INSTANCED_PROPS_CONFIG } from '../../data/worldRegistry';
import { sharedPlayerPos, livingWorldState } from '../../physics/runtimeRefs';
import {
  getWorldPaletteTexture,
  buildMergedPaletteGeometry,
  createFoliageAlphaTexture,
} from '../../utils/geometryMerger';

// Zero-allocation scalar point-to-segment distance squared
function distToSegmentSq(px, py, pz, ax, ay, az, bx, by, bz) {
  const abx = bx - ax;
  const aby = by - ay;
  const abz = bz - az;
  const abLenSq = abx * abx + aby * aby + abz * abz;
  if (abLenSq < 0.0001) {
    const dx = px - ax;
    const dy = py - ay;
    const dz = pz - az;
    return dx * dx + dy * dy + dz * dz;
  }
  const apx = px - ax;
  const apy = py - ay;
  const apz = pz - az;
  let t = (apx * abx + apy * aby + apz * abz) / abLenSq;
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  const cx = ax + abx * t - px;
  const cy = ay + aby * t - py;
  const cz = az + abz * t - pz;
  return cx * cx + cy * cy + cz * cz;
}

// Reusable scratch objects (zero per-frame GC allocations)
const _dummy = new THREE.Object3D();
const _swayEuler = new THREE.Euler();
const _swayQuat = new THREE.Quaternion();
const _colWhite = new THREE.Color('#FFFFFF');
const _colAutumnOak = new THREE.Color('#F59E0B');
const _colAutumnBirch = new THREE.Color('#FB923C');
const _colSnowFrost = new THREE.Color('#E2E8F0');

export function InstancedNature() {
  const { camera } = useThree();

  // Generate 220 procedurally positioned trees & rocks with reproducible seed
  const { trees, rocks } = useMemo(() => {
    return generateVegetationAndRocks(220, 108);
  }, []);

  // Split trees into 3 variants: pine, oak, and birch
  const { pineTrees, oakTrees, birchTrees } = useMemo(() => {
    const pines = [];
    const oaks = [];
    const birches = [];
    trees.forEach((t, i) => {
      if (i % 3 === 0) pines.push(t);
      else if (i % 3 === 1) oaks.push(t);
      else birches.push(t);
    });
    return { pineTrees: pines, oakTrees: oaks, birchTrees: birches };
  }, [trees]);

  // Shared palette texture & material (no vertex colors needed!)
  const paletteMaterial = useMemo(() => {
    const map = getWorldPaletteTexture();
    return new THREE.MeshStandardMaterial({
      map,
      roughness: 0.85,
      flatShading: true,
    });
  }, []);

  // Merged palette-textured static geometries (trunks, rocks, multi-part lanterns, fences, crates)
  const geometries = useMemo(() => {
    const cylBase = new THREE.CylinderGeometry(0.2, 0.36, 2.2, 6);
    const branchBase = new THREE.CylinderGeometry(0.08, 0.14, 1.0, 5);
    const boxBase = new THREE.BoxGeometry(1, 1, 1);
    const dodecaBase = new THREE.DodecahedronGeometry(1.0, 0);

    // Pine Trunk + subtle lower bough stub (palette swatch 5)
    const pineTrunkGeo = buildMergedPaletteGeometry([
      { geometry: cylBase, position: [0, 1.1, 0], swatch: 5 },
    ]);

    // Oak Trunk + forked branch (palette swatch 6)
    const oakTrunkGeo = buildMergedPaletteGeometry([
      { geometry: cylBase, position: [0, 1.2, 0], scale: [1.2, 1.1, 1.2], swatch: 6 },
      { geometry: branchBase, position: [0.35, 2.1, 0.1], rotation: [0, 0, -0.65], swatch: 6 },
      { geometry: branchBase, position: [-0.3, 2.0, -0.15], rotation: [0.3, 0, 0.6], swatch: 6 },
    ]);

    // Birch Trunk (palette swatch 7 - silver bark, swatch 10 - dark bark knot)
    const birchTrunkGeo = buildMergedPaletteGeometry([
      { geometry: cylBase, position: [0, 1.5, 0], scale: [0.75, 1.4, 0.75], swatch: 7 },
      { geometry: boxBase, position: [0.1, 1.2, 0.14], scale: [0.16, 0.12, 0.12], swatch: 10 },
      { geometry: boxBase, position: [-0.12, 2.1, -0.1], scale: [0.15, 0.1, 0.12], swatch: 10 },
    ]);

    // Multi-part Road Lantern Post (Iron post swatch 10 + overhanging arm + cap)
    const lanternPostGeo = buildMergedPaletteGeometry([
      { geometry: boxBase, position: [0, 0.15, 0], scale: [0.42, 0.3, 0.42], swatch: 9 },   // Stone base
      { geometry: boxBase, position: [0, 1.8, 0], scale: [0.18, 3.2, 0.18], swatch: 10 },   // Iron pole
      { geometry: boxBase, position: [0.32, 3.25, 0], scale: [0.75, 0.14, 0.16], swatch: 10 }, // Crossarm
      { geometry: boxBase, position: [0.62, 3.08, 0], scale: [0.36, 0.1, 0.36], swatch: 10 }, // Lantern cap
    ]);
    const lanternGlassGeo = new THREE.BoxGeometry(0.26, 0.34, 0.26);

    // Multi-part Fence (2 posts + 2 cross rails, palette swatch 11 & 13)
    const fenceGeo = buildMergedPaletteGeometry([
      { geometry: boxBase, position: [-1.2, 0.48, 0], scale: [0.18, 0.96, 0.18], swatch: 13 },
      { geometry: boxBase, position: [1.2, 0.48, 0], scale: [0.18, 0.96, 0.18], swatch: 13 },
      { geometry: boxBase, position: [0, 0.72, 0], scale: [2.7, 0.14, 0.08], swatch: 11 },
      { geometry: boxBase, position: [0, 0.34, 0], scale: [2.7, 0.14, 0.08], swatch: 11 },
    ]);

    // Multi-part Crate (Inner plank cube swatch 12 + outer frame trims swatch 11)
    const crateGeo = buildMergedPaletteGeometry([
      { geometry: boxBase, position: [0, 0, 0], scale: [0.72, 0.72, 0.72], swatch: 12 },
      { geometry: boxBase, position: [0, 0.34, 0], scale: [0.78, 0.1, 0.78], swatch: 11 },
      { geometry: boxBase, position: [0, -0.34, 0], scale: [0.78, 0.1, 0.78], swatch: 11 },
      { geometry: boxBase, position: [0, 0, 0], rotation: [0, 0, Math.PI / 4], scale: [0.08, 0.92, 0.76], swatch: 13 },
    ]);

    // Rock boulder (palette swatch 8)
    const rockGeo = buildMergedPaletteGeometry([
      { geometry: dodecaBase, position: [0, 0, 0], swatch: 8 },
      { geometry: dodecaBase, position: [0.45, -0.25, 0.3], scale: [0.55, 0.55, 0.55], swatch: 9 },
    ]);

    // Camera-facing foliage billboard card (3.2m x 3.2m quad)
    const foliagePlaneGeo = new THREE.PlaneGeometry(3.2, 3.2);

    cylBase.dispose();
    branchBase.dispose();
    boxBase.dispose();
    dodecaBase.dispose();

    return {
      pineTrunkGeo,
      oakTrunkGeo,
      birchTrunkGeo,
      lanternPostGeo,
      lanternGlassGeo,
      fenceGeo,
      crateGeo,
      rockGeo,
      foliagePlaneGeo,
    };
  }, []);

  // Camera-facing SDF/alpha foliage materials for the 3 tree variants
  const foliageMaterials = useMemo(() => {
    const pineTex = createFoliageAlphaTexture('pine');
    const oakTex = createFoliageAlphaTexture('oak');
    const birchTex = createFoliageAlphaTexture('birch');

    return {
      pine: new THREE.MeshStandardMaterial({
        map: pineTex,
        alphaTest: 0.45,
        roughness: 0.85,
        side: THREE.DoubleSide,
      }),
      oak: new THREE.MeshStandardMaterial({
        map: oakTex,
        alphaTest: 0.45,
        roughness: 0.8,
        side: THREE.DoubleSide,
      }),
      birch: new THREE.MeshStandardMaterial({
        map: birchTex,
        alphaTest: 0.45,
        roughness: 0.75,
        side: THREE.DoubleSide,
      }),
      lanternGlow: new THREE.MeshStandardMaterial({
        color: '#FEF3C7',
        emissive: '#F59E0B',
        emissiveIntensity: 2.2,
        roughness: 0.2,
      }),
    };
  }, []);

  // Cleanup GPU resources on unmount
  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
      paletteMaterial.dispose();
      Object.values(foliageMaterials).forEach((m) => {
        if (m.map) m.map.dispose();
        m.dispose();
      });
    };
  }, [geometries, paletteMaterial, foliageMaterials]);

  // Instanced mesh refs
  const pineTrunkRef = useRef();
  const pineFoliageRef = useRef(); // 3 planes per tree
  const oakTrunkRef = useRef();
  const oakFoliageRef = useRef();
  const birchTrunkRef = useRef();
  const birchFoliageRef = useRef();

  const rockMeshRef = useRef();
  const lanternPostRef = useRef();
  const lanternGlowRef = useRef();
  const fenceMeshRef = useRef();
  const crateMeshRef = useRef();

  // Dynamic foliage occlusion shrink scales
  const pineScales = useRef(new Float32Array(pineTrees.length).fill(1));
  const oakScales = useRef(new Float32Array(oakTrees.length).fill(1));
  const birchScales = useRef(new Float32Array(birchTrees.length).fill(1));

  // Populate static matrices once on mount
  useEffect(() => {
    if (pineTrunkRef.current) {
      pineTrees.forEach((t, i) => {
        _dummy.position.set(t.pos[0], 0, t.pos[2]);
        _dummy.scale.set(t.scale, t.scale, t.scale);
        _dummy.rotation.set(0, t.rot, 0);
        _dummy.updateMatrix();
        pineTrunkRef.current.setMatrixAt(i, _dummy.matrix);
      });
      pineTrunkRef.current.instanceMatrix.needsUpdate = true;
    }

    if (oakTrunkRef.current) {
      oakTrees.forEach((t, i) => {
        _dummy.position.set(t.pos[0], 0, t.pos[2]);
        _dummy.scale.set(t.scale, t.scale, t.scale);
        _dummy.rotation.set(0, t.rot || 0, 0);
        _dummy.updateMatrix();
        oakTrunkRef.current.setMatrixAt(i, _dummy.matrix);
      });
      oakTrunkRef.current.instanceMatrix.needsUpdate = true;
    }

    if (birchTrunkRef.current) {
      birchTrees.forEach((t, i) => {
        _dummy.position.set(t.pos[0], 0, t.pos[2]);
        _dummy.scale.set(t.scale, t.scale, t.scale);
        _dummy.rotation.set(0, t.rot || 0, 0);
        _dummy.updateMatrix();
        birchTrunkRef.current.setMatrixAt(i, _dummy.matrix);
      });
      birchTrunkRef.current.instanceMatrix.needsUpdate = true;
    }

    if (rockMeshRef.current) {
      rocks.forEach((r, i) => {
        _dummy.position.set(r.pos[0], r.pos[1], r.pos[2]);
        _dummy.scale.set(r.scale[0], r.scale[1], r.scale[2]);
        _dummy.rotation.set(r.rot[0], r.rot[1], r.rot[2]);
        _dummy.updateMatrix();
        rockMeshRef.current.setMatrixAt(i, _dummy.matrix);
      });
      rockMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    if (lanternPostRef.current && lanternGlowRef.current) {
      INSTANCED_PROPS_CONFIG.lanterns.forEach((l, i) => {
        // Post
        _dummy.position.set(l.pos[0], 0, l.pos[2]);
        _dummy.scale.set(1, 1, 1);
        _dummy.rotation.set(0, l.rot, 0);
        _dummy.updateMatrix();
        lanternPostRef.current.setMatrixAt(i, _dummy.matrix);

        // Glowing glass box at arm tip (rotated local offset [0.62, 2.86, 0])
        const cosR = Math.cos(l.rot);
        const sinR = Math.sin(l.rot);
        const gx = l.pos[0] + 0.62 * cosR;
        const gz = l.pos[2] - 0.62 * sinR;
        _dummy.position.set(gx, 2.88, gz);
        _dummy.updateMatrix();
        lanternGlowRef.current.setMatrixAt(i, _dummy.matrix);
      });
      lanternPostRef.current.instanceMatrix.needsUpdate = true;
      lanternGlowRef.current.instanceMatrix.needsUpdate = true;
    }

    if (fenceMeshRef.current) {
      INSTANCED_PROPS_CONFIG.fences.forEach((f, i) => {
        _dummy.position.set(f.pos[0], f.pos[1] || 0, f.pos[2]);
        _dummy.scale.set(1, 1, 1);
        _dummy.rotation.set(0, f.rot, 0);
        _dummy.updateMatrix();
        fenceMeshRef.current.setMatrixAt(i, _dummy.matrix);
      });
      fenceMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    if (crateMeshRef.current) {
      INSTANCED_PROPS_CONFIG.crates.forEach((c, i) => {
        const s = c.scale || 1;
        _dummy.position.set(c.pos[0], (c.pos[1] || 0) + 0.39 * s, c.pos[2]);
        _dummy.scale.set(s, s, s);
        _dummy.rotation.set(0, c.rot || 0, 0);
        _dummy.updateMatrix();
        crateMeshRef.current.setMatrixAt(i, _dummy.matrix);
      });
      crateMeshRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [pineTrees, oakTrees, birchTrees, rocks]);

  // Frame loop: Camera-facing foliage billboarding + Wind sway + Occlusion shrink (0 allocations!)
  useFrame((state, delta) => {
    const time = state.clock.elapsedTime;
    const camX = camera.position.x;
    const camY = camera.position.y;
    const camZ = camera.position.z;
    const headX = sharedPlayerPos.x;
    const headY = sharedPlayerPos.y + 1.4;
    const headZ = sharedPlayerPos.z;
    const lerpRate = Math.min(1, delta * 7);
    const windMul = livingWorldState.windStrength;
    const autumnF = livingWorldState.autumnFactor;
    const snowF = livingWorldState.snowAccumulation;

    // Seasonal foliage tint & night lantern boost
    foliageMaterials.pine.color.copy(_colWhite).lerp(_colSnowFrost, snowF * 0.65);
    foliageMaterials.oak.color.copy(_colWhite).lerp(_colAutumnOak, autumnF * 0.85).lerp(_colSnowFrost, snowF * 0.75);
    foliageMaterials.birch.color.copy(_colWhite).lerp(_colAutumnBirch, autumnF * 0.9).lerp(_colSnowFrost, snowF * 0.8);
    foliageMaterials.lanternGlow.emissiveIntensity = 1.4 + (1.0 - livingWorldState.dayFactor) * 2.6;

    // 1. Pine Foliage (3 ascending camera-facing evergreen cards per tree)
    if (pineFoliageRef.current) {
      for (let i = 0; i < pineTrees.length; i++) {
        const t = pineTrees[i];
        const centerY = 3.2 * t.scale;
        const dSq = distToSegmentSq(t.pos[0], centerY, t.pos[2], camX, camY, camZ, headX, headY, headZ);

        const targetScale = dSq < 4.5 ? Math.max(0.18, Math.sqrt(dSq) / 2.12) : 1.0;
        pineScales.current[i] += (targetScale - pineScales.current[i]) * lerpRate;
        const baseS = t.scale * pineScales.current[i];

        const sway = Math.sin(time * (2.1 + windMul * 0.4) + t.pos[0] * 0.25 + t.pos[2] * 0.25) * 0.065 * windMul;
        _swayEuler.set(0, 0, sway);
        _swayQuat.setFromEuler(_swayEuler);

        // Card 0: Lower tier, Card 1: Middle tier, Card 2: Crown tip
        for (let c = 0; c < 3; c++) {
          const tierScale = baseS * (1.15 - c * 0.25);
          const tierY = (2.4 + c * 1.15) * t.scale;
          _dummy.position.set(t.pos[0], tierY, t.pos[2]);
          _dummy.quaternion.copy(camera.quaternion).multiply(_swayQuat);
          _dummy.scale.set(tierScale, tierScale, tierScale);
          _dummy.updateMatrix();
          pineFoliageRef.current.setMatrixAt(i * 3 + c, _dummy.matrix);
        }
      }
      pineFoliageRef.current.instanceMatrix.needsUpdate = true;
    }

    // 2. Oak Foliage (3 clustered leaf cards per crown)
    if (oakFoliageRef.current) {
      for (let i = 0; i < oakTrees.length; i++) {
        const t = oakTrees[i];
        const centerY = 3.3 * t.scale;
        const dSq = distToSegmentSq(t.pos[0], centerY, t.pos[2], camX, camY, camZ, headX, headY, headZ);

        const targetScale = dSq < 5.0 ? Math.max(0.18, Math.sqrt(dSq) / 2.24) : 1.0;
        oakScales.current[i] += (targetScale - oakScales.current[i]) * lerpRate;
        const baseS = t.scale * oakScales.current[i];

        const sway = Math.cos(time * (1.9 + windMul * 0.4) + t.pos[0] * 0.3) * 0.075 * windMul;
        _swayEuler.set(0, 0, sway);
        _swayQuat.setFromEuler(_swayEuler);

        for (let c = 0; c < 3; c++) {
          const ox = c === 0 ? 0 : c === 1 ? -0.65 * t.scale : 0.65 * t.scale;
          const oy = c === 0 ? 3.7 * t.scale : 3.0 * t.scale;
          const tierScale = baseS * (c === 0 ? 1.25 : 0.95);
          _dummy.position.set(t.pos[0] + ox, oy, t.pos[2]);
          _dummy.quaternion.copy(camera.quaternion).multiply(_swayQuat);
          _dummy.scale.set(tierScale, tierScale, tierScale);
          _dummy.updateMatrix();
          oakFoliageRef.current.setMatrixAt(i * 3 + c, _dummy.matrix);
        }
      }
      oakFoliageRef.current.instanceMatrix.needsUpdate = true;
    }

    // 3. Birch Foliage (3 airy tall cards per birch)
    if (birchFoliageRef.current) {
      for (let i = 0; i < birchTrees.length; i++) {
        const t = birchTrees[i];
        const centerY = 3.6 * t.scale;
        const dSq = distToSegmentSq(t.pos[0], centerY, t.pos[2], camX, camY, camZ, headX, headY, headZ);

        const targetScale = dSq < 4.2 ? Math.max(0.2, Math.sqrt(dSq) / 2.05) : 1.0;
        birchScales.current[i] += (targetScale - birchScales.current[i]) * lerpRate;
        const baseS = t.scale * birchScales.current[i];

        const sway = Math.sin(time * (2.4 + windMul * 0.4) + t.pos[2] * 0.25) * 0.085 * windMul;
        _swayEuler.set(0, 0, sway);
        _swayQuat.setFromEuler(_swayEuler);

        for (let c = 0; c < 3; c++) {
          const ox = c === 1 ? -0.45 * t.scale : c === 2 ? 0.45 * t.scale : 0;
          const oy = (3.1 + c * 0.7) * t.scale;
          const tierScale = baseS * (0.95 - c * 0.08);
          _dummy.position.set(t.pos[0] + ox, oy, t.pos[2]);
          _dummy.quaternion.copy(camera.quaternion).multiply(_swayQuat);
          _dummy.scale.set(tierScale, tierScale, tierScale);
          _dummy.updateMatrix();
          birchFoliageRef.current.setMatrixAt(i * 3 + c, _dummy.matrix);
        }
      }
      birchFoliageRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      {/* ── VARIANT 1: PINE TREES (Merged Palette Trunk + Camera-Facing Alpha Foliage) ── */}
      <instancedMesh
        ref={pineTrunkRef}
        args={[geometries.pineTrunkGeo, paletteMaterial, pineTrees.length]}
        castShadow
        receiveShadow
      />
      <instancedMesh
        ref={pineFoliageRef}
        args={[geometries.foliagePlaneGeo, foliageMaterials.pine, pineTrees.length * 3]}
        castShadow
      />

      {/* ── VARIANT 2: OAK TREES (Forked Palette Trunk + Camera-Facing Alpha Foliage) ── */}
      <instancedMesh
        ref={oakTrunkRef}
        args={[geometries.oakTrunkGeo, paletteMaterial, oakTrees.length]}
        castShadow
        receiveShadow
      />
      <instancedMesh
        ref={oakFoliageRef}
        args={[geometries.foliagePlaneGeo, foliageMaterials.oak, oakTrees.length * 3]}
        castShadow
      />

      {/* ── VARIANT 3: BIRCH TREES (Silver Bark Palette Trunk + Camera-Facing Alpha Foliage) ── */}
      <instancedMesh
        ref={birchTrunkRef}
        args={[geometries.birchTrunkGeo, paletteMaterial, birchTrees.length]}
        castShadow
        receiveShadow
      />
      <instancedMesh
        ref={birchFoliageRef}
        args={[geometries.foliagePlaneGeo, foliageMaterials.birch, birchTrees.length * 3]}
        castShadow
      />

      {/* ── INSTANCED MERGED PALETTE ROCKS ── */}
      <instancedMesh
        ref={rockMeshRef}
        args={[geometries.rockGeo, paletteMaterial, rocks.length]}
        castShadow
        receiveShadow
      />

      {/* ── INSTANCED MERGED PALETTE LANTERNS + BLOOM BULBS ── */}
      <instancedMesh
        ref={lanternPostRef}
        args={[geometries.lanternPostGeo, paletteMaterial, INSTANCED_PROPS_CONFIG.lanterns.length]}
        castShadow
      />
      <instancedMesh
        ref={lanternGlowRef}
        args={[geometries.lanternGlassGeo, foliageMaterials.lanternGlow, INSTANCED_PROPS_CONFIG.lanterns.length]}
      />

      {/* ── INSTANCED MERGED PALETTE FENCES ── */}
      <instancedMesh
        ref={fenceMeshRef}
        args={[geometries.fenceGeo, paletteMaterial, INSTANCED_PROPS_CONFIG.fences.length]}
        castShadow
        receiveShadow
      />

      {/* ── INSTANCED MERGED PALETTE CRATES ── */}
      <instancedMesh
        ref={crateMeshRef}
        args={[geometries.crateGeo, paletteMaterial, INSTANCED_PROPS_CONFIG.crates.length]}
        castShadow
        receiveShadow
      />
    </group>
  );
}
