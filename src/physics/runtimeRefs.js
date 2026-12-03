// Shared high-frequency mutable refs for 60 FPS shader/physics reads
// without triggering React state re-renders on every animation frame.
import * as THREE from 'three';

export const sharedPlayerPos = new THREE.Vector3(0, 0.6, 2.5);

// Runtime world registry populated by WorldAutoRegistry (and static defaults)
export const runtimeWorldRegistry = {
  colliders: [],
  respawns: [],
  areas: [],
  triggers: [],
};

// Shared Living World shader/lighting state updated at 60 FPS without React re-renders
export const livingWorldState = {
  timeOfDay: 0.5,       // 0..1 (0 = midnight, 0.25 = sunrise, 0.5 = noon, 0.75 = sunset)
  season: 'summer',     // 'spring' | 'summer' | 'autumn' | 'winter'
  weather: 'clear',     // 'clear' | 'windy' | 'rain' | 'storm' | 'snow'
  windStrength: 1.0,
  rainIntensity: 0.0,
  snowIntensity: 0.0,
  snowAccumulation: 0.0,
  freezeFactor: 0.0,
  autumnFactor: 0.0,
  leafIntensity: 0.0,
  lightningFlash: 0.0,
  dayFactor: 1.0,       // 0 = night, 1 = day
  sunDir: new THREE.Vector3(0.5, 0.8, 0.3).normalize(),
  skyTopColor: new THREE.Color('#2563EB'),
  skyHorizonColor: new THREE.Color('#93C5FD'),
  fogColor: new THREE.Color('#96BFD6'),
  sunColor: new THREE.Color('#FFF6E0'),
  ambientColor: new THREE.Color('#FFFDF5'),
  sunIntensity: 1.4,
  ambientIntensity: 0.72,
};
