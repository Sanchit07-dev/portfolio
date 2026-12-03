// ─────────────────────────────────────────────
// WEATHER PARTICLE EFFECTS (RAIN, SPLASH RINGS, SNOW, AUTUMN LEAVES)
// Uses GPU InstancedMesh with pre-allocated typed arrays and zero
// per-frame heap allocations. Gracefully scales down on Low quality preset.
// ─────────────────────────────────────────────

import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../store/gameStore';
import { sharedPlayerPos, livingWorldState } from '../../physics/runtimeRefs';
import { createRNG } from '../../data/worldConfig';

const _dummy = new THREE.Object3D();
const _zeroMatrix = new THREE.Matrix4().makeScale(0, 0, 0);

const RAIN_MAX = 850;
const SPLASH_MAX = 48;
const SNOW_MAX = 650;
const LEAF_MAX = 240;

export function WeatherEffects() {
  const graphicsQuality = useGameStore((state) => state.graphicsQuality);
  const isHigh = graphicsQuality === 'high';

  const rainCount = isHigh ? RAIN_MAX : 220;
  const splashCount = isHigh ? SPLASH_MAX : 0; // Disabled on Low preset for performance
  const snowCount = isHigh ? SNOW_MAX : 180;
  const leafCount = isHigh ? LEAF_MAX : 70;

  const rainRef = useRef();
  const splashRef = useRef();
  const snowRef = useRef();
  const leafRef = useRef();

  // Pre-allocated particle state arrays
  const particles = useMemo(() => {
    const rng = createRNG(424242);

    const rainData = new Float32Array(RAIN_MAX * 4); // x, y, z, speed
    for (let i = 0; i < RAIN_MAX; i++) {
      rainData[i * 4 + 0] = (rng() - 0.5) * 46;
      rainData[i * 4 + 1] = rng() * 24;
      rainData[i * 4 + 2] = (rng() - 0.5) * 46;
      rainData[i * 4 + 3] = 24 + rng() * 10;
    }

    const splashData = new Float32Array(SPLASH_MAX * 3); // x, z, phase
    for (let i = 0; i < SPLASH_MAX; i++) {
      const r = Math.sqrt(rng()) * 20;
      const a = rng() * Math.PI * 2;
      splashData[i * 3 + 0] = -50 + Math.cos(a) * r; // Azure Lake center [-50, 40]
      splashData[i * 3 + 1] = 40 + Math.sin(a) * r;
      splashData[i * 3 + 2] = rng();
    }

    const snowData = new Float32Array(SNOW_MAX * 4); // x, y, z, phase
    for (let i = 0; i < SNOW_MAX; i++) {
      snowData[i * 4 + 0] = (rng() - 0.5) * 46;
      snowData[i * 4 + 1] = rng() * 20;
      snowData[i * 4 + 2] = (rng() - 0.5) * 46;
      snowData[i * 4 + 3] = rng() * Math.PI * 2;
    }

    const leafData = new Float32Array(LEAF_MAX * 4); // x, y, z, phase
    for (let i = 0; i < LEAF_MAX; i++) {
      leafData[i * 4 + 0] = (rng() - 0.5) * 52;
      leafData[i * 4 + 1] = 1 + rng() * 14;
      leafData[i * 4 + 2] = (rng() - 0.5) * 52;
      leafData[i * 4 + 3] = rng() * Math.PI * 2;
    }

    return { rainData, splashData, snowData, leafData };
  }, []);

  // Shared geometries & materials (disposed on unmount)
  const resources = useMemo(() => {
    const rainGeo = new THREE.BoxGeometry(0.03, 0.85, 0.03);
    const rainMat = new THREE.MeshBasicMaterial({
      color: '#BAE6FD',
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });

    const splashGeo = new THREE.RingGeometry(0.18, 0.26, 16);
    splashGeo.rotateX(-Math.PI / 2);
    const splashMat = new THREE.MeshBasicMaterial({
      color: '#E0F2FE',
      transparent: true,
      opacity: 0.6,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    const snowGeo = new THREE.OctahedronGeometry(0.08, 0);
    const snowMat = new THREE.MeshBasicMaterial({
      color: '#F8FAFC',
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });

    const leafGeo = new THREE.PlaneGeometry(0.22, 0.16);
    const leafMat = new THREE.MeshBasicMaterial({
      color: '#F97316',
      side: THREE.DoubleSide,
    });

    return { rainGeo, rainMat, splashGeo, splashMat, snowGeo, snowMat, leafGeo, leafMat };
  }, []);

  // Tint autumn leaves per instance
  useEffect(() => {
    if (!leafRef.current) return;
    const rng = createRNG(777);
    const palette = [
      new THREE.Color('#F97316'),
      new THREE.Color('#EAB308'),
      new THREE.Color('#DC2626'),
      new THREE.Color('#D97706'),
    ];
    for (let i = 0; i < LEAF_MAX; i++) {
      leafRef.current.setColorAt(i, palette[Math.floor(rng() * palette.length)]);
    }
    if (leafRef.current.instanceColor) {
      leafRef.current.instanceColor.needsUpdate = true;
    }
  }, [leafCount]);

  useEffect(() => {
    return () => {
      resources.rainGeo.dispose();
      resources.rainMat.dispose();
      resources.splashGeo.dispose();
      resources.splashMat.dispose();
      resources.snowGeo.dispose();
      resources.snowMat.dispose();
      resources.leafGeo.dispose();
      resources.leafMat.dispose();
    };
  }, [resources]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const px = sharedPlayerPos.x;
    const pz = sharedPlayerPos.z;
    const wind = livingWorldState.windStrength;

    // 1. Rain Streaks
    if (rainRef.current) {
      const rainAlpha = livingWorldState.rainIntensity;
      rainRef.current.visible = rainAlpha > 0.04;
      if (rainRef.current.visible) {
        resources.rainMat.opacity = 0.55 * rainAlpha;
        const arr = particles.rainData;
        for (let i = 0; i < rainCount; i++) {
          const idx = i * 4;
          arr[idx + 1] -= arr[idx + 3] * dt;
          arr[idx + 0] += wind * 1.8 * dt;
          if (arr[idx + 1] < 0) {
            arr[idx + 1] = 22 + (i % 5);
            arr[idx + 0] = ((i * 73) % 46) - 23;
          }
          const wx = px + (((arr[idx + 0] % 46) + 69) % 46 - 23);
          const wz = pz + (((arr[idx + 2] % 46) + 69) % 46 - 23);
          _dummy.position.set(wx, arr[idx + 1], wz);
          _dummy.rotation.set(0, 0, -0.1 * wind);
          _dummy.scale.set(1, 1, 1);
          _dummy.updateMatrix();
          rainRef.current.setMatrixAt(i, _dummy.matrix);
        }
        rainRef.current.instanceMatrix.needsUpdate = true;
      }
    }

    // 2. Water Splash Rings on Azure Lake during Rain (High quality preset)
    if (splashRef.current && splashCount > 0) {
      const showSplashes = livingWorldState.rainIntensity > 0.1 && livingWorldState.freezeFactor < 0.6;
      splashRef.current.visible = showSplashes;
      if (showSplashes) {
        const arr = particles.splashData;
        for (let i = 0; i < splashCount; i++) {
          const idx = i * 3;
          arr[idx + 2] = (arr[idx + 2] + dt * 1.65) % 1.0;
          const phase = arr[idx + 2];
          const s = 0.3 + phase * 2.2;
          _dummy.position.set(arr[idx + 0], 0.08, arr[idx + 1]);
          _dummy.rotation.set(0, 0, 0);
          _dummy.scale.set(s, 1, s);
          _dummy.updateMatrix();
          splashRef.current.setMatrixAt(i, _dummy.matrix);
        }
        splashRef.current.instanceMatrix.needsUpdate = true;
      }
    }

    // 3. Snowflakes
    if (snowRef.current) {
      const snowAlpha = livingWorldState.snowIntensity;
      snowRef.current.visible = snowAlpha > 0.04;
      if (snowRef.current.visible) {
        resources.snowMat.opacity = 0.85 * snowAlpha;
        const arr = particles.snowData;
        for (let i = 0; i < snowCount; i++) {
          const idx = i * 4;
          const phase = arr[idx + 3];
          arr[idx + 1] -= (2.2 + (i % 3) * 0.5) * dt;
          arr[idx + 0] += (Math.sin(t * 1.4 + phase) * 0.7 + wind * 0.8) * dt;
          if (arr[idx + 1] < 0) arr[idx + 1] = 20;

          const wx = px + (((arr[idx + 0] % 46) + 69) % 46 - 23);
          const wz = pz + (((arr[idx + 2] % 46) + 69) % 46 - 23);
          _dummy.position.set(wx, arr[idx + 1], wz);
          _dummy.rotation.set(t + phase, t * 0.5, 0);
          _dummy.scale.set(1, 1, 1);
          _dummy.updateMatrix();
          snowRef.current.setMatrixAt(i, _dummy.matrix);
        }
        snowRef.current.instanceMatrix.needsUpdate = true;
      }
    }

    // 4. Autumn Falling Leaves
    if (leafRef.current) {
      const leafAlpha = livingWorldState.leafIntensity;
      leafRef.current.visible = leafAlpha > 0.05;
      if (leafRef.current.visible) {
        const arr = particles.leafData;
        for (let i = 0; i < leafCount; i++) {
          const idx = i * 4;
          const phase = arr[idx + 3];
          arr[idx + 1] -= (1.5 + (i % 4) * 0.35) * dt;
          arr[idx + 0] += (Math.sin(t * 1.8 + phase) * 1.2 + wind * 1.2) * dt;
          arr[idx + 2] += Math.cos(t * 1.5 + phase) * 0.8 * dt;
          if (arr[idx + 1] < 0.05) arr[idx + 1] = 14 + (i % 4);

          const wx = px + (((arr[idx + 0] % 52) + 78) % 52 - 26);
          const wz = pz + (((arr[idx + 2] % 52) + 78) % 52 - 26);
          _dummy.position.set(wx, arr[idx + 1], wz);
          _dummy.rotation.set(t * 1.8 + phase, t * 1.2 + phase, Math.sin(t + phase));
          const activeScale = (i / leafCount) <= leafAlpha ? 1 : 0;
          if (activeScale === 0) {
            leafRef.current.setMatrixAt(i, _zeroMatrix);
          } else {
            _dummy.scale.set(1, 1, 1);
            _dummy.updateMatrix();
            leafRef.current.setMatrixAt(i, _dummy.matrix);
          }
        }
        leafRef.current.instanceMatrix.needsUpdate = true;
      }
    }
  });

  return (
    <group>
      <instancedMesh ref={rainRef} args={[resources.rainGeo, resources.rainMat, rainCount]} frustumCulled={false} visible={false} />
      {splashCount > 0 && (
        <instancedMesh ref={splashRef} args={[resources.splashGeo, resources.splashMat, splashCount]} frustumCulled={false} visible={false} />
      )}
      <instancedMesh ref={snowRef} args={[resources.snowGeo, resources.snowMat, snowCount]} frustumCulled={false} visible={false} />
      <instancedMesh ref={leafRef} args={[resources.leafGeo, resources.leafMat, leafCount]} frustumCulled={false} visible={false} />
    </group>
  );
}
