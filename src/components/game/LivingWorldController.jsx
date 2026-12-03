// ─────────────────────────────────────────────
// LIVING WORLD CONTROLLER (DAY-NIGHT SKY, LIGHTS, FOG, SEASONS & STORMS)
// Single state machine driving shader uniforms, directional sun/moon,
// sky dome gradient, stars, fog, and lightning flashes from deterministic UTC clock.
// Zero per-frame allocations or React re-renders.
// ─────────────────────────────────────────────

import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../store/gameStore';
import { livingWorldState } from '../../physics/runtimeRefs';
import {
  getUTCTimeOfDay,
  getUTCSeason,
  getUTCWeather,
  formatTimeOfDay,
  computeSkyAndLightColors,
} from '../../utils/livingWorld';

const skyVertexShader = `
  varying vec3 vWorldDir;
  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const skyFragmentShader = `
  uniform vec3 uTopColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uSunDir;
  uniform float uDayFactor;
  uniform float uTime;
  uniform float uLightning;

  varying vec3 vWorldDir;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float h = clamp(dir.y, 0.0, 1.0);

    // Smooth atmospheric sky gradient
    vec3 col = mix(uHorizonColor, uTopColor, pow(h, 0.55));

    // Sun or Moon disc + atmospheric halo
    float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
    vec3 discColor = mix(vec3(0.85, 0.92, 1.0), vec3(1.0, 0.94, 0.78), uDayFactor);
    float halo = pow(sunDot, 10.0) * (0.22 + 0.15 * uDayFactor);
    float disc = smoothstep(0.9965, 0.9988, sunDot);
    col += discColor * (halo + disc * 1.35);

    // Twinkling night stars when dayFactor is low
    if (uDayFactor < 0.55 && dir.y > 0.04) {
      vec3 starCell = floor(dir * 190.0);
      float starRand = hash(starCell);
      if (starRand > 0.992) {
        float twinkle = 0.65 + 0.35 * sin(uTime * 2.8 + starRand * 80.0);
        float starMask = (1.0 - smoothstep(0.0, 0.55, uDayFactor)) * smoothstep(0.04, 0.25, dir.y);
        col += vec3(0.95, 0.97, 1.0) * twinkle * starMask * 0.9;
      }
    }

    // Storm lightning illumination
    col += vec3(0.85, 0.9, 1.0) * uLightning * 0.45;

    gl_FragColor = vec4(col, 1.0);
  }
`;

export function LivingWorldController() {
  const { scene } = useThree();
  const graphicsQuality = useGameStore((state) => state.graphicsQuality);
  const isHigh = graphicsQuality === 'high';

  const dirLightRef = useRef();
  const ambLightRef = useRef();
  const hemiLightRef = useRef();
  const fogRef = useRef();
  const lastMetaSyncRef = useRef(0);
  const nextLightningTimeRef = useRef(6);
  const lastLightningNonceRef = useRef(0);

  const skyMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: skyVertexShader,
      fragmentShader: skyFragmentShader,
      uniforms: {
        uTopColor: { value: new THREE.Color('#2563EB') },
        uHorizonColor: { value: new THREE.Color('#93C5FD') },
        uSunDir: { value: new THREE.Vector3(0.5, 0.8, 0.3).normalize() },
        uDayFactor: { value: 1.0 },
        uTime: { value: 0.0 },
        uLightning: { value: 0.0 },
      },
      side: THREE.BackSide,
      depthWrite: false,
    });
  }, []);

  useEffect(() => {
    return () => {
      skyMaterial.dispose();
    };
  }, [skyMaterial]);

  useFrame((state, delta) => {
    const storeState = useGameStore.getState();
    const override = storeState.livingWorldOverride;
    const nowMs = Date.now();

    // 1. Resolve deterministic UTC time/season/weather or dev override
    const timeOfDay = override.enabled ? override.timeOfDay : getUTCTimeOfDay(nowMs);
    const season = override.enabled ? override.season : getUTCSeason(nowMs);
    const weather = override.enabled ? override.weather : getUTCWeather(nowMs, season);

    livingWorldState.timeOfDay = timeOfDay;
    livingWorldState.season = season;
    livingWorldState.weather = weather;

    // 2. Manual or periodic storm lightning flash
    if (storeState.lightningNonce !== lastLightningNonceRef.current) {
      lastLightningNonceRef.current = storeState.lightningNonce;
      livingWorldState.lightningFlash = 1.0;
    } else if (weather === 'storm') {
      nextLightningTimeRef.current -= delta;
      if (nextLightningTimeRef.current <= 0) {
        livingWorldState.lightningFlash = 1.0;
        nextLightningTimeRef.current = 4.5 + Math.random() * 8.5;
      }
    }
    livingWorldState.lightningFlash = Math.max(0, livingWorldState.lightningFlash - delta * 3.4);

    // 3. Smoothly lerp weather-driven shader parameters
    const lerpRate = Math.min(1, delta * 1.8);
    const targetWind = weather === 'storm' ? 2.4 : weather === 'windy' ? 2.1 : weather === 'rain' ? 1.35 : 0.85;
    const targetRain = weather === 'storm' ? 1.0 : weather === 'rain' ? 0.8 : 0.0;
    const targetSnow = weather === 'snow' ? 1.0 : 0.0;
    const targetAccum = weather === 'snow' ? 1.0 : season === 'winter' ? 0.45 : 0.0;
    const targetFreeze = weather === 'snow' ? 1.0 : season === 'winter' ? 0.65 : 0.0;
    const targetAutumn = season === 'autumn' ? 1.0 : 0.0;
    const targetLeaves = season === 'autumn' ? (weather === 'windy' || weather === 'storm' ? 1.0 : 0.6) : 0.0;

    livingWorldState.windStrength += (targetWind - livingWorldState.windStrength) * lerpRate;
    livingWorldState.rainIntensity += (targetRain - livingWorldState.rainIntensity) * lerpRate;
    livingWorldState.snowIntensity += (targetSnow - livingWorldState.snowIntensity) * lerpRate;
    livingWorldState.snowAccumulation += (targetAccum - livingWorldState.snowAccumulation) * Math.min(1, delta * 0.45);
    livingWorldState.freezeFactor += (targetFreeze - livingWorldState.freezeFactor) * Math.min(1, delta * 0.45);
    livingWorldState.autumnFactor += (targetAutumn - livingWorldState.autumnFactor) * Math.min(1, delta * 0.6);
    livingWorldState.leafIntensity += (targetLeaves - livingWorldState.leafIntensity) * lerpRate;

    // 4. Compute sky, sun/moon, and fog palette
    computeSkyAndLightColors(timeOfDay, weather, livingWorldState.lightningFlash, livingWorldState);

    // 5. Push uniforms to sky dome
    skyMaterial.uniforms.uTopColor.value.copy(livingWorldState.skyTopColor);
    skyMaterial.uniforms.uHorizonColor.value.copy(livingWorldState.skyHorizonColor);
    skyMaterial.uniforms.uSunDir.value.copy(livingWorldState.sunDir);
    skyMaterial.uniforms.uDayFactor.value = livingWorldState.dayFactor;
    skyMaterial.uniforms.uTime.value = state.clock.elapsedTime;
    skyMaterial.uniforms.uLightning.value = livingWorldState.lightningFlash;

    // 6. Imperatively update lights & fog (0 React re-renders)
    if (dirLightRef.current) {
      dirLightRef.current.position.copy(livingWorldState.sunDir).multiplyScalar(110);
      dirLightRef.current.color.copy(livingWorldState.sunColor);
      dirLightRef.current.intensity = livingWorldState.sunIntensity;
    }
    if (ambLightRef.current) {
      ambLightRef.current.color.copy(livingWorldState.ambientColor);
      ambLightRef.current.intensity = livingWorldState.ambientIntensity;
    }
    if (hemiLightRef.current) {
      hemiLightRef.current.color.copy(livingWorldState.skyHorizonColor);
      hemiLightRef.current.intensity = 0.28 + livingWorldState.dayFactor * 0.25;
    }
    if (fogRef.current) {
      fogRef.current.color.copy(livingWorldState.fogColor);
    }
    if (scene.background && scene.background.isColor) {
      scene.background.copy(livingWorldState.fogColor);
    }

    // 7. Throttled HUD label sync (only every ~1 second or on weather/season change)
    if (state.clock.elapsedTime - lastMetaSyncRef.current > 1.0) {
      lastMetaSyncRef.current = state.clock.elapsedTime;
      const timeLabel = formatTimeOfDay(timeOfDay);
      const prevMeta = storeState.livingWorldMeta;
      if (
        prevMeta.timeLabel !== timeLabel ||
        prevMeta.season !== season ||
        prevMeta.weather !== weather ||
        prevMeta.isUTC !== !override.enabled
      ) {
        storeState.setLivingWorldMeta({
          timeLabel,
          season,
          weather,
          isUTC: !override.enabled,
        });
      }
    }
  });

  return (
    <>
      <ambientLight ref={ambLightRef} intensity={0.72} color="#FFFDF5" />

      <directionalLight
        ref={dirLightRef}
        position={[65, 85, 45]}
        intensity={1.4}
        color="#FFF6E0"
        castShadow={isHigh}
        shadow-mapSize-width={isHigh ? 2048 : 512}
        shadow-mapSize-height={isHigh ? 2048 : 512}
        shadow-camera-near={1.0}
        shadow-camera-far={260}
        shadow-camera-left={-120}
        shadow-camera-right={120}
        shadow-camera-top={120}
        shadow-camera-bottom={-120}
        shadow-bias={-0.0004}
        shadow-radius={3}
      />

      <hemisphereLight ref={hemiLightRef} skyColor="#87CEEB" groundColor="#4F7942" intensity={0.45} />

      <fog ref={fogRef} attach="fog" args={['#96BFD6', isHigh ? 50 : 35, isHigh ? 240 : 165]} />

      {/* Custom Atmospheric Sky Dome (Sun, Moon, Stars & Weather Tinting) */}
      <mesh material={skyMaterial} frustumCulled={false}>
        <sphereGeometry args={[320, 24, 16]} />
      </mesh>
    </>
  );
}
