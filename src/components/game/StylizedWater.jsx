// ─────────────────────────────────────────────
// STYLIZED WATER WITH WORLD-SPACE SHORELINE RIPPLES & FOAM
// Animated concentric shoreline foam waves around the Azure Lake perimeter,
// main island coastline, and subtle specular glints.
// Reference: Bruno Simon folio stylized water
// ─────────────────────────────────────────────

import React, { useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { WORLD_BOUNDS } from '../../data/worldConfig';

const waterVertexShader = `
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vWorldPos;

  void main() {
    vUv = uv;
    vec3 pos = position;

    // Gentle surface wave displacement
    float wave = sin(uTime * 1.6 + pos.x * 0.14 + pos.y * 0.14) * 0.06;
    pos.z += wave;

    vec4 worldPosition = modelMatrix * vec4(pos, 1.0);
    vWorldPos = worldPosition.xyz;

    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const waterFragmentShader = `
  uniform float uTime;
  uniform vec3 uDeepColor;
  uniform vec3 uShallowColor;
  uniform vec3 uFoamColor;
  uniform float uIslandRadius;
  uniform float uIsOcean;

  varying vec2 vUv;
  varying vec3 vWorldPos;

  void main() {
    float foamStrength = 0.0;
    float depthFactor = 0.5;

    if (uIsOcean > 0.5) {
      // World-space shoreline distance outside main island coast
      float coastDist = max(0.0, length(vWorldPos.xz) - uIslandRadius);
      depthFactor = clamp(coastDist / 45.0, 0.0, 1.0);

      // Animated ripples lapping outward from island shore
      float rippleBand = 1.0 - smoothstep(0.0, 14.0, coastDist);
      float rippleWave = sin(coastDist * 1.8 - uTime * 2.4);
      foamStrength = smoothstep(0.55, 0.96, rippleWave) * rippleBand;
      // Direct shoreline foam line
      foamStrength = max(foamStrength, 1.0 - smoothstep(0.0, 2.2, coastDist));
    } else {
      // Lake edge shoreline foam
      float dist = length(vUv - 0.5) * 2.0;
      depthFactor = clamp(1.0 - smoothstep(0.0, 0.9, dist), 0.0, 1.0);

      float rippleWave = sin(dist * 26.0 - uTime * 2.5);
      foamStrength = smoothstep(0.68, 0.97, rippleWave) * smoothstep(0.45, 0.96, dist);
      foamStrength = max(foamStrength, smoothstep(0.93, 1.0, dist) * 0.85);
    }

    vec3 waterColor = mix(uShallowColor, uDeepColor, depthFactor);
    vec3 finalColor = mix(waterColor, uFoamColor, foamStrength * 0.78);

    // Sun specular sparkle on ripples
    float glint = pow(max(0.0, sin(vWorldPos.x * 0.75 + uTime * 1.1) * cos(vWorldPos.z * 0.75 + uTime * 0.9)), 14.0) * 0.22;
    finalColor += vec3(glint);

    gl_FragColor = vec4(finalColor, 0.9);
  }
`;

export function StylizedWater() {
  const lakeMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: waterVertexShader,
      fragmentShader: waterFragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uDeepColor: { value: new THREE.Color('#0E7490') },
        uShallowColor: { value: new THREE.Color('#38BDF8') },
        uFoamColor: { value: new THREE.Color('#E0F2FE') },
        uIslandRadius: { value: WORLD_BOUNDS.radius },
        uIsOcean: { value: 0.0 },
      },
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
  }, []);

  const oceanMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: waterVertexShader,
      fragmentShader: waterFragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uDeepColor: { value: new THREE.Color('#0F172A') },
        uShallowColor: { value: new THREE.Color('#0284C7') },
        uFoamColor: { value: new THREE.Color('#BAE6FD') },
        uIslandRadius: { value: WORLD_BOUNDS.radius + 14.5 },
        uIsOcean: { value: 1.0 },
      },
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
  }, []);

  useEffect(() => {
    return () => {
      lakeMaterial.dispose();
      oceanMaterial.dispose();
    };
  }, [lakeMaterial, oceanMaterial]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    lakeMaterial.uniforms.uTime.value = t;
    oceanMaterial.uniforms.uTime.value = t;
  });

  return (
    <group>
      {/* ── 1. AZURE LAKE IN WEST BIOME WITH SHORELINE FOAM ── */}
      <mesh
        position={[-50, 0.05, 40]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={lakeMaterial}
        receiveShadow
      >
        <circleGeometry args={[23.5, 48]} />
      </mesh>

      {/* ── 2. VAST SURROUNDING OCEAN WITH ISLAND SHORELINE RIPPLES ── */}
      <mesh
        position={[0, -1.15, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={oceanMaterial}
        receiveShadow
      >
        <circleGeometry args={[WORLD_BOUNDS.waterRadius, 72]} />
      </mesh>
    </group>
  );
}
