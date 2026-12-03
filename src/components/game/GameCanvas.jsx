// ─────────────────────────────────────────────
// 3D GAME CANVAS & RAPIER PHYSICS INTEGRATION
// Soft shadows (PCFSoftShadowMap), selective UnrealBloom post-processing (High preset),
// dynamic FPS auto-scaler, and Rapier physics world.
// ─────────────────────────────────────────────

import React, { Suspense, useRef, useMemo, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Physics } from '@react-three/rapier';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { WorldEnvironment } from './WorldEnvironment';
import { Player } from './Player';
import { LivingWorldController } from './LivingWorldController';
import { WeatherEffects } from './WeatherEffects';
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

export function GameCanvas() {
  const graphicsQuality = useGameStore((state) => state.graphicsQuality);
  const isHigh = graphicsQuality === 'high';

  return (
    <div className="absolute inset-0 w-full h-full bg-[#090D1F] overflow-hidden select-none cursor-grab active:cursor-grabbing">
      <Canvas
        shadows={isHigh ? 'soft' : false}
        dpr={isHigh ? [1, 2] : [1, 1]}
        camera={{ position: [0, 8, 12], fov: 50, near: 0.1, far: 420 }}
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
          <LivingWorldController />
          <Physics gravity={[0, -25, 0]} timeStep="vary">
            <WorldEnvironment />
            <Player />
          </Physics>
          <WeatherEffects />
          {isHigh && <BloomEffect />}
        </Suspense>
      </Canvas>
    </div>
  );
}
