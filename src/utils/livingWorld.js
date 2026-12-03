// ─────────────────────────────────────────────
// LIVING WORLD DETERMINISTIC UTC ENGINE
// Computes synchronized time-of-day, season, and weather deterministically
// from the UTC clock so every visitor sees identical conditions without a server.
// ─────────────────────────────────────────────

import * as THREE from 'three';

export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
export const WEATHERS = ['clear', 'windy', 'rain', 'storm', 'snow'];

// 24-minute deterministic cycle mapped to UTC milliseconds (1 real min = 1 in-world hour)
const DAY_CYCLE_MS = 24 * 60 * 1000;
// 10-minute deterministic weather bucket
const WEATHER_BUCKET_MS = 10 * 60 * 1000;

export function getUTCSeason(nowMs = Date.now()) {
  const month = new Date(nowMs).getUTCMonth(); // 0..11
  if (month >= 2 && month <= 4) return 'spring';
  if (month >= 5 && month <= 7) return 'summer';
  if (month >= 8 && month <= 10) return 'autumn';
  return 'winter';
}

export function getUTCTimeOfDay(nowMs = Date.now()) {
  return (nowMs % DAY_CYCLE_MS) / DAY_CYCLE_MS;
}

export function getUTCWeather(nowMs = Date.now(), season = getUTCSeason(nowMs)) {
  const bucket = Math.floor(nowMs / WEATHER_BUCKET_MS);
  // Deterministic integer hash
  let h = (bucket ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  const roll = ((h ^ (h >>> 16)) >>> 0) / 4294967295;

  if (season === 'winter') {
    if (roll < 0.40) return 'clear';
    if (roll < 0.60) return 'windy';
    if (roll < 0.90) return 'snow';
    return 'storm';
  }
  if (season === 'autumn') {
    if (roll < 0.42) return 'clear';
    if (roll < 0.72) return 'windy';
    if (roll < 0.90) return 'rain';
    return 'storm';
  }
  // spring & summer
  if (roll < 0.54) return 'clear';
  if (roll < 0.72) return 'windy';
  if (roll < 0.90) return 'rain';
  return 'storm';
}

export function formatTimeOfDay(t) {
  const totalMinutes = Math.floor(((t % 1) + 1) % 1 * 24 * 60);
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

// Pre-allocated palette colors for smooth zero-allocation interpolation
const COL_NIGHT_TOP = new THREE.Color('#090D1F');
const COL_NIGHT_HOR = new THREE.Color('#1E293B');
const COL_DAWN_TOP = new THREE.Color('#3B4CCA');
const COL_DAWN_HOR = new THREE.Color('#FB923C');
const COL_DAY_TOP = new THREE.Color('#2563EB');
const COL_DAY_HOR = new THREE.Color('#93C5FD');
const COL_DUSK_TOP = new THREE.Color('#4C1D95');
const COL_DUSK_HOR = new THREE.Color('#F97316');

const COL_STORM_FOG = new THREE.Color('#334155');
const COL_SNOW_FOG = new THREE.Color('#CBD5E1');
const COL_SUN_DAY = new THREE.Color('#FFF6E0');
const COL_SUN_DAWN = new THREE.Color('#FDBA74');
const COL_MOON = new THREE.Color('#93C5FD');

const COL_AMB_DAY = new THREE.Color('#FFFDF5');
const COL_AMB_NIGHT = new THREE.Color('#334155');

export function computeSkyAndLightColors(timeOfDay, weather, lightningFlash, out) {
  // Angle: 0.25 = sunrise (0 rad), 0.5 = noon (PI/2), 0.75 = sunset (PI), 0/1 = midnight
  const sunAngle = (timeOfDay - 0.25) * Math.PI * 2;
  const sunHeight = Math.sin(sunAngle); // -1 at midnight, +1 at noon
  const dayFactor = THREE.MathUtils.clamp(sunHeight * 1.8 + 0.35, 0, 1);

  out.dayFactor = dayFactor;

  // Sun / Moon direction (moon opposite sun at night)
  const activeHeight = sunHeight >= -0.05 ? sunHeight : -sunHeight;
  const activeCos = sunHeight >= -0.05 ? Math.cos(sunAngle) : -Math.cos(sunAngle);
  out.sunDir.set(activeCos * 0.85, Math.max(0.15, activeHeight), 0.42).normalize();

  // Base sky colors by time of day
  if (sunHeight < -0.15) {
    // Deep night
    out.skyTopColor.copy(COL_NIGHT_TOP);
    out.skyHorizonColor.copy(COL_NIGHT_HOR);
  } else if (sunHeight < 0.22) {
    // Dawn or Dusk transition
    const isMorning = timeOfDay < 0.5;
    const t = THREE.MathUtils.smoothstep(sunHeight, -0.15, 0.22);
    if (isMorning) {
      out.skyTopColor.copy(COL_NIGHT_TOP).lerp(COL_DAWN_TOP, t);
      out.skyHorizonColor.copy(COL_NIGHT_HOR).lerp(COL_DAWN_HOR, t);
    } else {
      out.skyTopColor.copy(COL_NIGHT_TOP).lerp(COL_DUSK_TOP, t);
      out.skyHorizonColor.copy(COL_NIGHT_HOR).lerp(COL_DUSK_HOR, t);
    }
  } else {
    // Day
    const t = THREE.MathUtils.smoothstep(sunHeight, 0.22, 0.55);
    const isMorning = timeOfDay < 0.5;
    out.skyTopColor.copy(isMorning ? COL_DAWN_TOP : COL_DUSK_TOP).lerp(COL_DAY_TOP, t);
    out.skyHorizonColor.copy(isMorning ? COL_DAWN_HOR : COL_DUSK_HOR).lerp(COL_DAY_HOR, t);
  }

  // Weather atmospheric tinting
  if (weather === 'rain' || weather === 'storm') {
    const overcast = weather === 'storm' ? 0.65 : 0.4;
    out.skyTopColor.lerp(COL_STORM_FOG, overcast);
    out.skyHorizonColor.lerp(COL_STORM_FOG, overcast * 0.85);
  } else if (weather === 'snow') {
    out.skyTopColor.lerp(COL_SNOW_FOG, 0.45);
    out.skyHorizonColor.lerp(COL_SNOW_FOG, 0.55);
  }

  // Lightning flash illuminates sky & fog
  if (lightningFlash > 0.01) {
    out.skyTopColor.lerp(COL_SUN_DAY, lightningFlash * 0.7);
    out.skyHorizonColor.lerp(COL_SUN_DAY, lightningFlash * 0.8);
  }

  out.fogColor.copy(out.skyHorizonColor);

  // Sun / Moon light color & intensity
  if (sunHeight >= -0.05) {
    const warmFactor = 1.0 - THREE.MathUtils.smoothstep(sunHeight, 0.0, 0.45);
    out.sunColor.copy(COL_SUN_DAY).lerp(COL_SUN_DAWN, warmFactor * 0.75);
    out.sunIntensity = (0.45 + dayFactor * 1.05) * (weather === 'storm' ? 0.55 : 1.0);
  } else {
    out.sunColor.copy(COL_MOON);
    out.sunIntensity = 0.42;
  }

  out.sunIntensity += lightningFlash * 2.5;
  out.ambientColor.copy(COL_AMB_NIGHT).lerp(COL_AMB_DAY, dayFactor);
  out.ambientIntensity = 0.35 + dayFactor * 0.42 + lightningFlash * 0.4;
}
