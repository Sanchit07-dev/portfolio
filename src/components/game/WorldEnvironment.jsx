// ─────────────────────────────────────────────
// WORLD ENVIRONMENT & DATA-DRIVEN REALM ARCHITECTURE
// Merged static terrain + road network using palette texture (1 draw call),
// auto-registered areas/respawns/triggers/colliders via naming convention,
// single-triangle instanced wind grass, 3 camera-facing SDF tree variants,
// instanced rocks/lanterns/fences/crates, and shoreline-rippled water.
// ─────────────────────────────────────────────

import React, { useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RigidBody, CylinderCollider, CuboidCollider } from '@react-three/rapier';
import {
  DeveloperHouse,
  TownHall,
  SkillGrounds,
  ProjectCastle,
  CommunicationTower,
  Windmill,
  VillageWell,
  MarketStall,
  Campfire,
  LakePier,
  AchievementTemple,
} from './Buildings';
import { FloatingBadgeItem, WorldBeacon, FloatingInteractIndicator } from './WorldAssets';
import { ProjectExhibits } from './ProjectExhibits';
import { InstancedGrass } from './InstancedGrass';
import { InstancedNature } from './InstancedNature';
import { StylizedWater } from './StylizedWater';
import { WorldAutoRegistry } from './WorldAutoRegistry';
import { NPC } from './NPC';
import { WORLD_LOCATIONS } from '../../data/gameData';
import { WORLD_BOUNDS, WORLD_NPCS, STATIC_COLLIDERS, generateVegetationAndRocks } from '../../data/worldConfig';
import { RESPAWN_REGISTRY, PORTFOLIO_AREAS } from '../../data/worldRegistry';
import { getWorldPaletteTexture, buildMergedPaletteGeometry } from '../../utils/geometryMerger';
import { livingWorldState } from '../../physics/runtimeRefs';
import { useGameStore } from '../../store/gameStore';

const _terrainBase = new THREE.Color('#FFFFFF');
const _terrainSnow = new THREE.Color('#F1F5F9');
const _terrainAutumn = new THREE.Color('#FDE68A');

export function WorldEnvironment() {
  const collectibles = useGameStore((state) => state.collectibles);
  const collectItem = useGameStore((state) => state.collectItem);

  // Dynamic colliders for 220 procedurally placed trees & rocks
  const { dynamicColliders } = useMemo(() => {
    return generateVegetationAndRocks(220, 108);
  }, []);

  // Merge all static island terrain discs & cobblestone road planes into 1 geometry using palette UVs
  const { mergedTerrainGeo, paletteMaterial } = useMemo(() => {
    const map = getWorldPaletteTexture();
    const mat = new THREE.MeshStandardMaterial({
      map,
      roughness: 0.9,
      flatShading: true,
    });

    const meadowCyl = new THREE.CylinderGeometry(WORLD_BOUNDS.radius, WORLD_BOUNDS.radius + 6, 1.4, 48);
    const soilCyl = new THREE.CylinderGeometry(WORLD_BOUNDS.radius + 6, WORLD_BOUNDS.radius + 12, 1.2, 48);
    const sandCyl = new THREE.CylinderGeometry(WORLD_BOUNDS.radius + 12, WORLD_BOUNDS.radius + 18, 1.0, 48);
    const plazaDisc = new THREE.CylinderGeometry(14, 14, 0.04, 24);
    const ringDisc = new THREE.RingGeometry(6, 7.5, 24);
    const roadPlane = new THREE.PlaneGeometry(1, 1);

    const geo = buildMergedPaletteGeometry([
      // Terrain layers (meadow, dirt sub-layer, sandy beach)
      { geometry: meadowCyl, position: [0, -0.2, 0], swatch: 0 },
      { geometry: soilCyl, position: [0, -0.7, 0], swatch: 1 },
      { geometry: sandCyl, position: [0, -1.2, 0], swatch: 2 },
      // Central village plaza & trim ring
      { geometry: plazaDisc, position: [0, 0.01, 0], swatch: 3 },
      { geometry: ringDisc, position: [0, 0.035, 0], rotation: [-Math.PI / 2, 0, 0], swatch: 4 },
      // Radial road network
      { geometry: roadPlane, position: [-18, 0.025, -11], rotation: [-Math.PI / 2, 0, 0.56], scale: [4.2, 42, 1], swatch: 2 },
      { geometry: roadPlane, position: [-28, 0.025, 12], rotation: [-Math.PI / 2, 0, -0.42], scale: [4.2, 62, 1], swatch: 2 },
      { geometry: roadPlane, position: [28, 0.025, -26], rotation: [-Math.PI / 2, 0, -0.76], scale: [4.4, 75, 1], swatch: 2 },
      { geometry: roadPlane, position: [32, 0.025, 24], rotation: [-Math.PI / 2, 0, 0.64], scale: [4.4, 80, 1], swatch: 2 },
      { geometry: roadPlane, position: [0, 0.025, -42], rotation: [-Math.PI / 2, 0, 0], scale: [4.6, 85, 1], swatch: 2 },
    ]);

    meadowCyl.dispose();
    soilCyl.dispose();
    sandCyl.dispose();
    plazaDisc.dispose();
    ringDisc.dispose();
    roadPlane.dispose();

    return { mergedTerrainGeo: geo, paletteMaterial: mat };
  }, []);

  useEffect(() => {
    return () => {
      mergedTerrainGeo.dispose();
      paletteMaterial.dispose();
    };
  }, [mergedTerrainGeo, paletteMaterial]);

  // Smooth seasonal terrain tint (autumn warmth & winter snow cover)
  useFrame(() => {
    paletteMaterial.color
      .copy(_terrainBase)
      .lerp(_terrainAutumn, livingWorldState.autumnFactor * 0.25)
      .lerp(_terrainSnow, livingWorldState.snowAccumulation * 0.82);
  });

  return (
    <WorldAutoRegistry>
      <group>
        {/* ── 1. MERGED STATIC TERRAIN & ROAD NETWORK (1 DRAW CALL, PALETTE TEXTURED) ── */}
        <mesh geometry={mergedTerrainGeo} material={paletteMaterial} receiveShadow />

        {/* ── 2. STYLIZED WATER WITH SHORELINE RIPPLES & FOAM ── */}
        <StylizedWater />

        {/* ── 3. STYLIZED INSTANCED WIND GRASS (SINGLE-TRIANGLE BLADES) ── */}
        <InstancedGrass count={7500} radius={48} />

        {/* ── 4. INSTANCED NATURE: 3 CAMERA-FACING TREE VARIANTS, ROCKS, LANTERNS, FENCES, CRATES ── */}
        <InstancedNature />

        {/* ── 5. DATA-DRIVEN RESPAWN ANCHORS & AREA MARKERS ("respawn_*", "area_*") ── */}
        {RESPAWN_REGISTRY.map((r) => (
          <group key={r.id} name={r.id} position={r.pos} userData={{ label: r.name }} />
        ))}
        {PORTFOLIO_AREAS.map((area) => (
          <group
            key={area.id}
            name={area.id}
            position={area.center}
            userData={{ label: area.name, radius: area.radius }}
          />
        ))}

        {/* ── 6. MAJOR STRUCTURES ── */}
        <DeveloperHouse position={[-35, 0, -22]} />
        <TownHall position={[0, 0, 16]} />
        <SkillGrounds position={[-55, 0, 24]} />
        <ProjectCastle position={[55, 0, -52]} />
        <CommunicationTower position={[0, 0, -85]} />
        <Windmill position={[68, 0, 42]} />
        <AchievementTemple position={[62, 0, 48]} />
        <ProjectExhibits />
        <VillageWell position={[0, 0, -6]} />
        <MarketStall position={[-10, 0, -7]} rotation={Math.PI / 4} stripeColor="#F97316" />
        <MarketStall position={[10, 0, -7]} rotation={-Math.PI / 4} stripeColor="#0284C7" />
        <Campfire position={[-45, 0, -50]} />
        <LakePier position={[-50, 0, 40]} rotation={0.2} />

        {/* Example named scene triggers & fixed colliders auto-discovered by WorldAutoRegistry */}
        <group
          name="trigger_lake_lab"
          position={[-50, 0, 40]}
          userData={{
            locationId: 'skills',
            label: 'Azure Lake Pier',
            actionText: 'Inspect Coastal Lab Pier',
            radius: 4.5,
            type: 'location',
          }}
        />
        <mesh name="phys_fixed_village_sign" position={[7.5, 1.1, 3.2]} castShadow receiveShadow>
          <boxGeometry args={[0.9, 2.2, 0.35]} />
          <meshStandardMaterial color="#78350F" roughness={0.85} flatShading />
        </mesh>

        {/* ── 7. ALL INTERACTIVE NPCS ACROSS REALM ── */}
        {WORLD_NPCS.map((npc) => (
          <NPC
            key={npc.id}
            position={npc.position}
            name={npc.name}
            title={npc.title}
            roleColor={npc.roleColor}
          />
        ))}

        {/* ── 8. LOCATION BEACONS & FLOATING INTERACTION PROMPT ── */}
        {WORLD_LOCATIONS.filter((loc) => loc.showBeacon).map((loc) => (
          <WorldBeacon
            key={`beacon-${loc.id}`}
            position={loc.coordinates}
            color={loc.color}
            label={loc.name}
            category={loc.category}
          />
        ))}
        <FloatingInteractIndicator />

        {/* ── 9. COLLECTIBLE TECH RELICS ── */}
        {collectibles.map((item) => (
          <FloatingBadgeItem
            key={item.id}
            item={item}
            onCollect={() => collectItem(item.id)}
          />
        ))}

        {/* ── 10. RAPIER PHYSICS GROUND & SCENERY COLLIDERS ── */}
        <RigidBody type="fixed" colliders={false} position={[0, -0.5, 0]}>
          <CuboidCollider args={[WORLD_BOUNDS.radius + 10, 0.5, WORLD_BOUNDS.radius + 10]} />
        </RigidBody>

        {STATIC_COLLIDERS.map((col, idx) => (
          <RigidBody key={`sc-col-${idx}`} type="fixed" colliders={false} position={[col.x, 1.8, col.z]}>
            {col.type === 'circle' ? (
              <CylinderCollider args={[2.5, col.r]} />
            ) : (
              <CuboidCollider args={[col.hw, 2.5, col.hd]} />
            )}
          </RigidBody>
        ))}

        {dynamicColliders.map((col, idx) => (
          <RigidBody key={`dyn-col-${idx}`} type="fixed" colliders={false} position={[col.x, 1.8, col.z]}>
            <CylinderCollider args={[2.5, col.r]} />
          </RigidBody>
        ))}
      </group>
    </WorldAutoRegistry>
  );
}
