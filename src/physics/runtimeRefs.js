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
