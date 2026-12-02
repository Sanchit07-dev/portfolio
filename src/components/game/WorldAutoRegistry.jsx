// ─────────────────────────────────────────────
// DATA-DRIVEN WORLD AUTO-REGISTRY COMPONENT
// Scans children on mount for semantic prefixes:
// - "phys_fixed_*" -> Auto-registers a static Rapier CuboidCollider from world bounding box
// - "respawn_*"    -> Auto-registers spawn point into runtimeWorldRegistry.respawns
// - "area_*"       -> Auto-registers area zone into runtimeWorldRegistry.areas
// - "trigger_*"    -> Auto-registers interactive trigger into runtimeWorldRegistry.triggers
// ─────────────────────────────────────────────

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RigidBody, CuboidCollider } from '@react-three/rapier';
import {
  parseObjectRole,
  WORLD_OBJECT_ROLES,
  PORTFOLIO_AREAS,
  RESPAWN_REGISTRY,
  TRIGGER_REGISTRY,
} from '../../data/worldRegistry';
import { runtimeWorldRegistry } from '../../physics/runtimeRefs';

export function WorldAutoRegistry({ children }) {
  const rootRef = useRef();
  const [autoColliders, setAutoColliders] = useState([]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const discoveredColliders = [];
    const discoveredRespawns = [...RESPAWN_REGISTRY];
    const discoveredAreas = [...PORTFOLIO_AREAS];
    const discoveredTriggers = [...TRIGGER_REGISTRY];

    const box = new THREE.Box3();
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    const worldPos = new THREE.Vector3();

    root.updateMatrixWorld(true);
    root.traverse((obj) => {
      const parsed = parseObjectRole(obj.name);
      if (!parsed) return;

      if (parsed.role === WORLD_OBJECT_ROLES.PHYS_FIXED) {
        box.setFromObject(obj);
        if (!box.isEmpty()) {
          box.getSize(size);
          box.getCenter(center);
          discoveredColliders.push({
            id: parsed.id,
            center: [center.x, center.y, center.z],
            halfExtents: [Math.max(0.15, size.x * 0.5), Math.max(0.15, size.y * 0.5), Math.max(0.15, size.z * 0.5)],
          });
        }
      } else if (parsed.role === WORLD_OBJECT_ROLES.RESPAWN) {
        obj.getWorldPosition(worldPos);
        if (!discoveredRespawns.some((r) => r.id === parsed.id)) {
          discoveredRespawns.push({
            id: parsed.id,
            name: obj.userData?.label || parsed.id.replace('respawn_', '').replace(/_/g, ' '),
            pos: [worldPos.x, Math.max(0.6, worldPos.y), worldPos.z],
          });
        }
      } else if (parsed.role === WORLD_OBJECT_ROLES.AREA) {
        obj.getWorldPosition(worldPos);
        if (!discoveredAreas.some((a) => a.id === parsed.id)) {
          discoveredAreas.push({
            id: parsed.id,
            name: obj.userData?.label || parsed.id.replace('area_', '').replace(/_/g, ' '),
            center: [worldPos.x, worldPos.y, worldPos.z],
            radius: obj.userData?.radius || 18,
          });
        }
      } else if (parsed.role === WORLD_OBJECT_ROLES.TRIGGER) {
        obj.getWorldPosition(worldPos);
        if (!discoveredTriggers.some((t) => t.id === parsed.id)) {
          discoveredTriggers.push({
            id: parsed.id,
            locationId: obj.userData?.locationId || 'house',
            name: obj.userData?.label || parsed.id.replace('trigger_', '').replace(/_/g, ' '),
            actionText: obj.userData?.actionText || 'Interact',
            pos: [worldPos.x, worldPos.y, worldPos.z],
            radius: obj.userData?.radius || 4.0,
            type: obj.userData?.type || 'location',
          });
        }
      }
    });

    runtimeWorldRegistry.colliders = discoveredColliders;
    runtimeWorldRegistry.respawns = discoveredRespawns;
    runtimeWorldRegistry.areas = discoveredAreas;
    runtimeWorldRegistry.triggers = discoveredTriggers;

    setAutoColliders(discoveredColliders);
  }, []);

  return (
    <group ref={rootRef}>
      {children}

      {/* Auto-generated Rapier static colliders for any mesh/group named "phys_fixed_*" */}
      {autoColliders.map((col) => (
        <RigidBody key={col.id} type="fixed" colliders={false} position={col.center}>
          <CuboidCollider args={col.halfExtents} />
        </RigidBody>
      ))}
    </group>
  );
}
