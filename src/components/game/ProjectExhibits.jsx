// ─────────────────────────────────────────────
// IN-WORLD PROJECT MUSEUM EXHIBITS (3D INTERACTIVE CHESTS & DISPLAY BOARDS)
// Places each project from src/data/projects.js as a physical 3D chest + plaque
// in the Project Museum courtyard with lid-open animation and proximity highlight.
// ─────────────────────────────────────────────

import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { existingProjects } from '../../data/gameData';
import { PROJECT_EXHIBIT_POSITIONS } from '../../data/worldRegistry';
import { useGameStore } from '../../store/gameStore';

function ExhibitChest({ project, position, isInspected, isNearby }) {
  const lidRef = useRef();
  const crystalRef = useRef();
  const ringRef = useRef();

  useFrame((state, delta) => {
    if (lidRef.current) {
      const targetAngle = isInspected ? -Math.PI * 0.52 : 0;
      lidRef.current.rotation.x = THREE.MathUtils.lerp(lidRef.current.rotation.x, targetAngle, delta * 8);
    }
    if (crystalRef.current) {
      crystalRef.current.rotation.y += delta * 1.4;
      crystalRef.current.position.y = 0.85 + Math.sin(state.clock.elapsedTime * 2.5 + position[0]) * 0.08;
    }
    if (ringRef.current) {
      const s = isNearby ? 1.15 + Math.sin(state.clock.elapsedTime * 5) * 0.08 : 1.0;
      ringRef.current.scale.set(s, s, 1);
    }
  });

  return (
    <group position={position} rotation={[0, -0.35, 0]}>
      {/* Stone Display Pedestal */}
      <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.2, 0.4, 1.8]} />
        <meshStandardMaterial color="#57534E" roughness={0.85} flatShading />
      </mesh>

      {/* Chest Base */}
      <mesh position={[0, 0.65, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.4, 0.55, 0.95]} />
        <meshStandardMaterial color="#78350F" roughness={0.7} flatShading />
      </mesh>

      {/* Gold Trim Band */}
      <mesh position={[0, 0.65, 0.48]}>
        <boxGeometry args={[0.25, 0.35, 0.05]} />
        <meshStandardMaterial color="#F59E0B" metalness={0.6} roughness={0.3} />
      </mesh>

      {/* Hinged Lid */}
      <group ref={lidRef} position={[0, 0.92, -0.46]}>
        <mesh position={[0, 0.14, 0.46]} castShadow>
          <boxGeometry args={[1.44, 0.28, 0.98]} />
          <meshStandardMaterial color="#92400E" roughness={0.65} flatShading />
        </mesh>
      </group>

      {/* Glowing Project Crystal inside */}
      <mesh ref={crystalRef} position={[0, 0.85, 0]}>
        <octahedronGeometry args={[0.24, 0]} />
        <meshStandardMaterial
          color={isInspected ? '#10B981' : '#F97316'}
          emissive={isInspected ? '#059669' : '#EA580C'}
          emissiveIntensity={1.6}
        />
      </mesh>

      {/* 3D Project Title Plaque */}
      <mesh position={[0, 1.75, -0.55]} castShadow>
        <boxGeometry args={[2.3, 0.72, 0.1]} />
        <meshStandardMaterial color="#1C1917" roughness={0.6} />
      </mesh>
      <Text
        position={[0, 1.82, -0.49]}
        fontSize={0.16}
        maxWidth={2.05}
        textAlign="center"
        color="#FDE68A"
        anchorX="center"
        anchorY="middle"
      >
        {project.title}
      </Text>
      <Text
        position={[0, 1.56, -0.49]}
        fontSize={0.11}
        color={isInspected ? '#34D399' : '#FB923C'}
        anchorX="center"
        anchorY="middle"
      >
        {isInspected ? '✓ INSPECTED' : '[E] INSPECT EXHIBIT'}
      </Text>

      {/* Proximity Floor Ring */}
      <mesh ref={ringRef} position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.45, 1.65, 24]} />
        <meshBasicMaterial
          color={isNearby ? '#FBBF24' : isInspected ? '#10B981' : '#F97316'}
          transparent
          opacity={isNearby ? 0.9 : 0.45}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

export function ProjectExhibits() {
  const inspectedProjects = useGameStore((state) => state.inspectedProjects);
  const nearbyInteractable = useGameStore((state) => state.nearbyInteractable);

  return (
    <group name="area_project_exhibits">
      {existingProjects.slice(0, PROJECT_EXHIBIT_POSITIONS.length).map((project, idx) => (
        <ExhibitChest
          key={project.id}
          project={project}
          position={PROJECT_EXHIBIT_POSITIONS[idx]}
          isInspected={inspectedProjects.includes(project.id)}
          isNearby={nearbyInteractable?.id === `exhibit-${project.id}`}
        />
      ))}
    </group>
  );
}
