// ─────────────────────────────────────────────
// STYLIZED INSTANCED WIND GRASS (SINGLE-TRIANGLE BLADES)
// Single-draw-call instanced single-triangle blades with GPU vertex shader wind animation,
// toroidal wrapping around player position, and road/lake/island edge masking.
// Reference: Bruno Simon folio stylized grass techniques
// ─────────────────────────────────────────────

import React, { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../store/gameStore';
import { createRNG, WORLD_BOUNDS } from '../../data/worldConfig';
import { sharedPlayerPos, livingWorldState } from '../../physics/runtimeRefs';

// Vertex shader with toroidal wrapping, quadratic wind sway, and terrain mask
const grassVertexShader = `
  uniform float uTime;
  uniform vec3 uPlayerPos;
  uniform float uRadius;
  uniform float uWindStrength;
  uniform float uIslandRadius;

  varying float vHeight;
  varying float vVisible;

  void main() {
    vHeight = clamp(position.y / 0.82, 0.0, 1.0);

    // Base instance translation from instanceMatrix
    vec3 instPos = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
    float instScale = length(vec3(instanceMatrix[0][0], instanceMatrix[0][1], instanceMatrix[0][2]));

    // Toroidal wrap around player so grass always blankets the visible area
    float extent = uRadius * 2.0;
    instPos.x = uPlayerPos.x + mod(instPos.x - uPlayerPos.x + uRadius, extent) - uRadius;
    instPos.z = uPlayerPos.z + mod(instPos.z - uPlayerPos.z + uRadius, extent) - uRadius;

    // Mask out village cobble plaza (r < 14.5), Azure lake ([-50, 40], r < 24.5), house interior, and ocean edge
    float distVillage = length(instPos.xz);
    float distLake = length(instPos.xz - vec2(-50.0, 40.0));
    float inHouse = step(-40.5, instPos.x) * step(instPos.x, -29.5) * step(-26.5, instPos.z) * step(instPos.z, -17.5);
    float onLand = step(14.2, distVillage) * step(24.2, distLake) * (1.0 - inHouse) * step(distVillage, uIslandRadius - 2.0);
    vVisible = onLand;

    // Gentle breeze + rolling gust wave across the field
    float wave = sin(uTime * 2.6 + instPos.x * 0.28 + instPos.z * 0.22);
    float gust = cos(uTime * 1.3 + instPos.x * 0.09 - instPos.z * 0.12);
    float sway = (wave * 0.22 + gust * 0.14) * (vHeight * vHeight) * uWindStrength;

    // Rotate blade local offset by instance orientation
    mat3 rotMat = mat3(instanceMatrix) / max(instScale, 0.001);
    vec3 localPos = (rotMat * position) * instScale * onLand;
    localPos.x += sway;
    localPos.z += sway * 0.65;

    // Slight radial push away from player feet for tactile interaction
    vec2 toBlade = instPos.xz - uPlayerPos.xz;
    float playerDist = length(toBlade);
    if (playerDist < 1.3 && playerDist > 0.01) {
      float push = (1.0 - playerDist / 1.3) * 0.45 * vHeight;
      localPos.xz += normalize(toBlade) * push;
    }

    vec4 worldPosition = vec4(instPos + localPos, 1.0);
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

// Fragment shader blending rich shaded root to warm sunlit lime tip,
// with seasonal autumn/snow tinting and day/night lighting.
const grassFragmentShader = `
  uniform float uAutumnFactor;
  uniform float uSnowAccum;
  uniform float uDayFactor;

  varying float vHeight;
  varying float vVisible;

  void main() {
    if (vVisible < 0.5) discard;

    vec3 rootColor = vec3(0.21, 0.42, 0.18); // Shaded emerald meadow root
    vec3 tipColor = vec3(0.56, 0.82, 0.32);  // Sunlit vibrant grass tip

    // Autumn warm ochre/amber shift
    vec3 autumnRoot = vec3(0.36, 0.24, 0.10);
    vec3 autumnTip = vec3(0.84, 0.52, 0.16);
    rootColor = mix(rootColor, autumnRoot, uAutumnFactor);
    tipColor = mix(tipColor, autumnTip, uAutumnFactor);

    vec3 col = mix(rootColor, tipColor, vHeight);

    // Warm golden-hour tip sparkle
    col += vec3(0.08, 0.09, 0.03) * smoothstep(0.65, 1.0, vHeight);

    // Snow frost accumulation on grass tips
    vec3 snowCol = vec3(0.86, 0.92, 0.98);
    col = mix(col, snowCol, uSnowAccum * (0.35 + 0.65 * vHeight));

    // Day/night ambient dimming
    col *= (0.32 + 0.68 * uDayFactor);

    gl_FragColor = vec4(col, 1.0);
  }
`;

export function InstancedGrass({ count = 7500, radius = 48 }) {
  const meshRef = useRef();
  const graphicsQuality = useGameStore((state) => state.graphicsQuality);
  const activeCount = graphicsQuality === 'low' ? Math.floor(count * 0.35) : count;

  // Single-triangle blade geometry (3 vertices, 1 face -> 6x fewer triangles than PlaneGeometry)
  const bladeGeometry = useMemo(() => {
    const geom = new THREE.BufferGeometry();
    const vertices = new Float32Array([
      -0.085, 0.0, 0.0,
       0.085, 0.0, 0.0,
       0.0,   0.82, 0.04,
    ]);
    const normals = new Float32Array([
      0.0, 0.4, 0.9,
      0.0, 0.4, 0.9,
      0.0, 0.4, 0.9,
    ]);
    geom.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
    geom.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    geom.setIndex([0, 1, 2]);
    return geom;
  }, []);

  // Custom GLSL ShaderMaterial
  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: grassVertexShader,
      fragmentShader: grassFragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uPlayerPos: { value: new THREE.Vector3(0, 0, 0) },
        uRadius: { value: radius },
        uWindStrength: { value: 1.0 },
        uIslandRadius: { value: WORLD_BOUNDS.radius },
        uAutumnFactor: { value: 0.0 },
        uSnowAccum: { value: 0.0 },
        uDayFactor: { value: 1.0 },
      },
      side: THREE.DoubleSide,
      depthWrite: true,
    });
  }, [radius]);

  // Seeded distribution & unmount disposal
  useEffect(() => {
    if (!meshRef.current) return;
    const rng = createRNG(90210);
    const dummy = new THREE.Object3D();

    for (let i = 0; i < count; i++) {
      const r = Math.sqrt(rng()) * radius;
      const theta = rng() * Math.PI * 2;
      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;
      const scale = 0.72 + rng() * 0.65;

      dummy.position.set(x, 0, z);
      dummy.scale.set(scale, scale, scale);
      dummy.rotation.set(0, rng() * Math.PI, 0);
      dummy.updateMatrix();

      meshRef.current.setMatrixAt(i, dummy.matrix);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;

    return () => {
      bladeGeometry.dispose();
      material.dispose();
    };
  }, [count, radius, bladeGeometry, material]);

  // Zero-allocation frame uniform sync
  useFrame((state) => {
    material.uniforms.uTime.value = state.clock.elapsedTime;
    material.uniforms.uPlayerPos.value.copy(sharedPlayerPos);
    material.uniforms.uWindStrength.value = livingWorldState.windStrength;
    material.uniforms.uAutumnFactor.value = livingWorldState.autumnFactor;
    material.uniforms.uSnowAccum.value = livingWorldState.snowAccumulation;
    material.uniforms.uDayFactor.value = livingWorldState.dayFactor;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[bladeGeometry, material, activeCount]}
      frustumCulled={false}
      receiveShadow
    />
  );
}
