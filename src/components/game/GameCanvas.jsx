// ─────────────────────────────────────────────
// 3D GAME CANVAS & RAPIER PHYSICS INTEGRATION
// Soft shadows (PCFSoftShadowMap), selective UnrealBloom post-processing (High preset),
// dynamic FPS auto-scaler, and Rapier physics world.
// ─────────────────────────────────────────────

import React, { Suspense, useRef, useMemo, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Sky } from '@react-three/drei';
import { Physics } from '@react-three/rapier';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { WorldEnvironment } from './WorldEnvironment';
import { Player } from './Player';
import { useGameStore } from '../../store/gameStore';

function FPSMonitor() {
  const frameCount = useRef(0);
  const lastTime = useRef(performance.now());
  const recordFPS = useGameStore((state) => state.recordFPS);

  useFrame(() => {
    frameCount.current += 1;
    const now = performance.now();
    const elapsed = now - lastTime.current;

    // Evaluate average FPS every 1 second
    if (elapsed >= 1000) {
      const currentFPS = Math.round((frameCount.current * 1000) / elapsed);
      recordFPS(currentFPS);
      frameCount.current = 0;
      lastTime.current = now;
    }
  });

  return null;
}

// Lightweight Bloom post-processing pass (only mounted on High quality preset)
function BloomEffect() {
  const { gl, scene, camera, size } = useThree();

  const composer = useMemo(() => {
    const comp = new EffectComposer(gl);
    const renderPass = new RenderPass(scene, camera);
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(size.width, size.height),
      0.28, // Subtle bloom strength for lanterns, relics, and sun glints
      0.55, // Radius
      0.88  // High luminance threshold so regular grass/buildings stay crisp
    );
    const outputPass = new OutputPass();

    comp.addPass(renderPass);
    comp.addPass(bloomPass);
    comp.addPass(outputPass);
    return comp;
  }, [gl, scene, camera, size.width, size.height]);

  useEffect(() => {
    composer.setPixelRatio(gl.getPixelRatio());
    composer.setSize(size.width, size.height);
    return () => {
      composer.dispose();
    };
  }, [composer, gl, size.width, size.height]);

  useFrame(() => {
    composer.render();
  }, 1);

  return null;
}

function WorldLighting() {
  const graphicsQuality = useGameStore((state) => state.graphicsQuality);
  const isHigh = graphicsQuality === 'high';

  return (
    <>
      {/* Warm Ambient Fill */}
      <ambientLight intensity={isHigh ? 0.72 : 0.85} color="#FFFDF5" />

      {/* Directional Sun with Soft Shadow Map */}
      <directionalLight
        position={[65, 85, 45]}
        intensity={isHigh ? 1.4 : 1.2}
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

      {/* Sky Blue & Grass Green Hemisphere Bounce */}
      <hemisphereLight skyColor="#87CEEB" groundColor="#4F7942" intensity={0.45} />

      {/* Natural Atmospheric Distance Fog */}
      <fog attach="fog" args={['#96BFD6', isHigh ? 50 : 35, isHigh ? 250 : 180]} />

      {/* Dynamic Sky Dome */}
      <Sky
        distance={450000}
        sunPosition={[65, 85, 45]}
        inclination={0.52}
        azimuth={0.22}
        turbidity={4}
        rayleigh={0.5}
      />
    </>
  );
}

export function GameCanvas() {
  const graphicsQuality = useGameStore((state) => state.graphicsQuality);
  const isHigh = graphicsQuality === 'high';

  return (
    <div className="absolute inset-0 w-full h-full bg-[#96BFD6] overflow-hidden select-none cursor-grab active:cursor-grabbing">
      <Canvas
        shadows={isHigh ? 'soft' : false}
        dpr={isHigh ? [1, 2] : [1, 1]}
        camera={{ position: [0, 8, 12], fov: 50, near: 0.1, far: 380 }}
        gl={{
          antialias: isHigh,
          alpha: false,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.0,
        }}
      >
        <Suspense fallback={null}>
          <FPSMonitor />
          <WorldLighting />
          <Physics gravity={[0, -25, 0]} timeStep="vary">
            <WorldEnvironment />
            <Player />
          </Physics>
          {isHigh && <BloomEffect />}
        </Suspense>
      </Canvas>
    </div>
  );
}
